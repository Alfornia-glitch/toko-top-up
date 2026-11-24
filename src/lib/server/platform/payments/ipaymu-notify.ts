import { PAYMENT_WEBHOOK_ACTOR, isAppError } from '#shared';
import type { OrdersService } from '#modules/orders/server.ts';
import { verifyCallbackSignature } from './ipaymu.ts';

/** iPaymu `status_code` values in a callback. */
const STATUS_PAID = 1;
const STATUS_PENDING = 0;
const STATUS_EXPIRED = -2;

export interface IpaymuNotifyDeps {
	/** Virtual account number. Undefined when iPaymu is not configured: every callback is refused. */
	va: string | undefined;
	orders: Pick<OrdersService, 'getPaymentById' | 'settlePayment' | 'failPayment'>;
}

function json(body: Record<string, unknown>, status: number): Response {
	return Response.json(body, { status });
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Reads the callback body. JSON is the supported format (see the route for why). Form bodies
 * are parsed too, for completeness, but they never reach this point in production.
 */
function parseBody(raw: string, contentType: string | null): Record<string, unknown> | null {
	if (contentType?.includes('application/x-www-form-urlencoded')) {
		return Object.fromEntries(new URLSearchParams(raw));
	}

	try {
		const parsed: unknown = JSON.parse(raw);
		return isPlainObject(parsed) ? parsed : null;
	} catch {
		return null;
	}
}

/**
 * iPaymu sends `paid_at` as `YYYY-MM-DD HH:mm:ss` in Asia/Jakarta time. Returns undefined
 * (the settle call then uses the current time) when the value has another shape.
 */
function parsePaidAt(value: unknown): Date | undefined {
	if (typeof value !== 'string') return undefined;
	const match = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})$/.exec(value.trim());
	if (!match) return undefined;

	const parts = match.slice(1).map(Number);
	const [year = NaN, month = NaN, day = NaN, hour = NaN, minute = NaN, second = NaN] = parts;
	const utc = Date.UTC(year, month - 1, day, hour - 7, minute, second);
	return Number.isNaN(utc) ? undefined : new Date(utc);
}

function log(event: string, details: Record<string, unknown>): void {
	console.info(JSON.stringify({ event, ...details }));
}

/**
 * Handles an iPaymu payment callback. Returns the HTTP response to send:
 * - 401 when the signature is missing or wrong, or iPaymu is not configured
 * - 400 for a malformed body, an unknown provider or an amount that does not match the payment
 * - 500 for infrastructure failures, so iPaymu retries
 * - 200 for every handled callback, including duplicates and ones that do not apply
 *   (unknown payment, already settled, paid after expiry). Those are logged, not retried.
 *
 * Settling and failing are idempotent in the orders service, so a redelivered callback is harmless.
 */
export async function handleIpaymuNotify(
	deps: IpaymuNotifyDeps,
	rawBody: string,
	headers: Headers
): Promise<Response> {
	if (!deps.va) {
		return json({ error: 'iPaymu is not configured' }, 401);
	}

	const payload = parseBody(rawBody, headers.get('content-type'));
	if (!payload) {
		return json({ error: 'Expected a JSON object' }, 400);
	}

	if (!verifyCallbackSignature(payload, headers.get('x-signature'), deps.va)) {
		log('ipaymu.notify.rejected', { reason: 'signature' });
		return json({ error: 'Invalid signature' }, 401);
	}

	const referenceId = payload.reference_id == null ? '' : String(payload.reference_id);
	if (!referenceId) {
		return json({ error: 'Missing reference_id' }, 400);
	}

	const found = await deps.orders.getPaymentById(referenceId, PAYMENT_WEBHOOK_ACTOR);
	if (!found.ok) {
		if (found.error.status === 404) {
			log('ipaymu.notify.ignored', { reason: 'unknown_payment', referenceId });
			return json({ ok: true, ignored: true, reason: 'unknown payment' }, 200);
		}
		console.error('[payments] ipaymu notify could not load the payment', found.error);
		return json({ error: 'Could not load the payment' }, 500);
	}

	const payment = found.value;
	if (payment.provider !== 'ipaymu') {
		log('ipaymu.notify.rejected', { reason: 'provider_mismatch', paymentId: payment.id });
		return json({ error: 'Payment was not created by iPaymu' }, 400);
	}

	// The callback carries the amount in whole rupiah; the payment stores cents.
	const expectedIdr = Math.round(payment.amountCents / 100);
	// `total` can include a buyer-side fee, so any of the documented amount fields may match.
	const amountFields = [payload.sub_total, payload.amount, payload.total];
	if (!amountFields.some((value) => value != null && Number(value) === expectedIdr)) {
		log('ipaymu.notify.rejected', {
			reason: 'amount_mismatch',
			paymentId: payment.id,
			expectedIdr,
			receivedIdr: amountFields
		});
		return json({ error: 'Amount does not match the payment' }, 400);
	}

	const statusCode = Number(payload.status_code);
	const actor = PAYMENT_WEBHOOK_ACTOR;

	if (statusCode === STATUS_PAID) {
		const method = payload.via ?? payload.channel;
		const settled = await deps.orders.settlePayment(payment.id, {
			providerRef: payload.trx_id == null ? null : String(payload.trx_id),
			method: method == null || method === '' ? null : String(method),
			paidAt: parsePaidAt(payload.paid_at),
			actor
		});

		if (!settled.ok) {
			// A payment that expired (or was cancelled) and is paid later needs a person to look at it.
			if (isAppError(settled.error) && settled.error.status === 422) {
				console.error('[payments] ipaymu paid callback could not be applied', {
					paymentId: payment.id,
					reason: settled.error.message
				});
				return json({ ok: true, ignored: true, reason: settled.error.message }, 200);
			}
			console.error('[payments] ipaymu settle failed', settled.error);
			return json({ error: 'Could not settle the payment' }, 500);
		}

		log('ipaymu.notify.settled', { paymentId: payment.id });
		return json({ ok: true }, 200);
	}

	if (statusCode === STATUS_PENDING) {
		return json({ ok: true, pending: true }, 200);
	}

	if (statusCode === STATUS_EXPIRED) {
		const failed = await deps.orders.failPayment(payment.id, {
			reason: 'Payment expired at iPaymu',
			actor
		});

		if (!failed.ok) {
			if (isAppError(failed.error) && failed.error.status === 422) {
				return json({ ok: true, ignored: true, reason: failed.error.message }, 200);
			}
			console.error('[payments] ipaymu fail failed', failed.error);
			return json({ error: 'Could not fail the payment' }, 500);
		}

		log('ipaymu.notify.failed', { paymentId: payment.id });
		return json({ ok: true }, 200);
	}

	log('ipaymu.notify.ignored', { reason: 'status_code', paymentId: payment.id, statusCode });
	return json({ ok: true, ignored: true, reason: 'unhandled status_code' }, 200);
}
