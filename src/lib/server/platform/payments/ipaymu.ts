import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

/** iPaymu API base URLs (v2). The sandbox and production accounts use different hosts. */
export const IPAYMU_SANDBOX_BASE_URL = 'https://sandbox.ipaymu.com/api/v2';
export const IPAYMU_PRODUCTION_BASE_URL = 'https://my.ipaymu.com/api/v2';

/** Indonesian Western Time (WIB) has no daylight saving, so a fixed offset is exact. */
const JAKARTA_OFFSET_MS = 7 * 60 * 60 * 1000;

/** Hours before an unpaid iPaymu payment session expires. */
const PAYMENT_EXPIRY_HOURS = 24;

/**
 * Request signature: `HMAC-SHA256(apiKey, "POST:{va}:{sha256(body)}:{apiKey}")`, hex.
 * `body` must be the exact string sent on the wire.
 */
export function signRequest(body: string, va: string, apiKey: string): string {
	const bodyHash = createHash('sha256').update(body).digest('hex');
	return createHmac('sha256', apiKey).update(`POST:${va}:${bodyHash}:${apiKey}`).digest('hex');
}

/** `YYYYMMDDHHmmss` in Asia/Jakarta time, the format iPaymu expects in the `timestamp` header. */
export function formatTimestamp(date: Date): string {
	const local = new Date(date.getTime() + JAKARTA_OFFSET_MS);
	const pad = (value: number) => String(value).padStart(2, '0');
	return [
		local.getUTCFullYear(),
		pad(local.getUTCMonth() + 1),
		pad(local.getUTCDate()),
		pad(local.getUTCHours()),
		pad(local.getUTCMinutes()),
		pad(local.getUTCSeconds())
	].join('');
}

/** Integer cast in the style of PHP's `(int)`, which iPaymu's own sample code relies on. */
function toInt(value: unknown): unknown {
	if (typeof value === 'number') return Math.trunc(value);
	const parsed = Number.parseInt(String(value), 10);
	return Number.isNaN(parsed) ? 0 : parsed;
}

/** Truthiness in the style of PHP's `(bool)`: `"0"`, `0`, `""`, `false`, `null` and `[]` are false. */
function toBool(value: unknown): boolean {
	if (Array.isArray(value)) return value.length > 0;
	return !(value === false || value === 0 || value === '0' || value === '' || value == null);
}

const INT_FIELDS = ['trx_id', 'status_code', 'transaction_status_code', 'paid_off'] as const;
const BOOL_FIELDS = ['is_escrow'] as const;

/** Normalises a callback payload the way iPaymu's verification algorithm does, without `signature`. */
function normalizeCallback(payload: Record<string, unknown>): Record<string, unknown> {
	const normalized: Record<string, unknown> = {};
	for (const [key, value] of Object.entries(payload)) {
		if (key !== 'signature') normalized[key] = value;
	}

	for (const key of INT_FIELDS) {
		if (key in normalized) normalized[key] = toInt(normalized[key]);
	}
	for (const key of BOOL_FIELDS) {
		if (key in normalized) normalized[key] = toBool(normalized[key]);
	}

	const info = normalized.additional_info;
	if (info === undefined || info === null || info === '') normalized.additional_info = [];

	return normalized;
}

/**
 * The string iPaymu signs for a callback: normalised fields, keys sorted (top level),
 * JSON-encoded with `/` escaped as `\/` (as PHP's json_encode does by default).
 */
function canonicalCallbackJson(payload: Record<string, unknown>): string {
	const normalized = normalizeCallback(payload);
	const ordered: Record<string, unknown> = {};
	for (const key of Object.keys(normalized).sort()) ordered[key] = normalized[key];
	return JSON.stringify(ordered).replace(/\//g, '\\/');
}

/**
 * Checks the `X-Signature` header of an iPaymu callback. The HMAC key is the virtual account
 * number. The comparison is constant-time.
 */
export function verifyCallbackSignature(
	payload: Record<string, unknown>,
	signatureHeader: string | null | undefined,
	va: string
): boolean {
	if (!signatureHeader || !va) return false;

	const expected = createHmac('sha256', va).update(canonicalCallbackJson(payload)).digest('hex');
	const received = Buffer.from(signatureHeader.trim().toLowerCase());
	const wanted = Buffer.from(expected);

	return received.length === wanted.length && timingSafeEqual(received, wanted);
}

export interface IpaymuConfig {
	va: string;
	apiKey: string;
	sandbox: boolean;
	/** Overridable for tests. */
	fetch?: typeof fetch;
	/** Overridable for tests. */
	now?: () => Date;
}

export interface IpaymuRedirectRequest {
	/** Our payment id; iPaymu echoes it back as `reference_id` in the callback. */
	referenceId: string;
	orderNumber: string;
	/** Whole rupiah. */
	amountIdr: number;
	buyer: { name: string; email: string; phone?: string | undefined };
	returnUrl: string;
	cancelUrl: string;
	notifyUrl: string;
}

export interface IpaymuRedirectSession {
	sessionId: string;
	url: string;
}

export interface IpaymuClient {
	readonly baseUrl: string;
	/** Opens a hosted payment page. Throws when iPaymu refuses the request or cannot be reached. */
	createRedirect(request: IpaymuRedirectRequest): Promise<IpaymuRedirectSession>;
}

interface IpaymuPaymentResponse {
	Status?: unknown;
	Message?: unknown;
	Data?: { SessionID?: unknown; Url?: unknown } | null;
}

export function createIpaymuClient(config: IpaymuConfig): IpaymuClient {
	const baseUrl = config.sandbox ? IPAYMU_SANDBOX_BASE_URL : IPAYMU_PRODUCTION_BASE_URL;
	const fetchImpl = config.fetch ?? globalThis.fetch;
	const now = config.now ?? (() => new Date());

	return {
		baseUrl,

		async createRedirect(request) {
			const description = `Order ${request.orderNumber}`;
			// Serialised once: the signature covers these exact bytes.
			const body = JSON.stringify({
				product: [description],
				qty: [1],
				price: [request.amountIdr],
				description: [description],
				returnUrl: request.returnUrl,
				cancelUrl: request.cancelUrl,
				notifyUrl: request.notifyUrl,
				referenceId: request.referenceId,
				buyerName: request.buyer.name,
				buyerEmail: request.buyer.email,
				...(request.buyer.phone ? { buyerPhone: request.buyer.phone } : {}),
				expired: PAYMENT_EXPIRY_HOURS
			});

			const response = await fetchImpl(`${baseUrl}/payment`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					va: config.va,
					signature: signRequest(body, config.va, config.apiKey),
					timestamp: formatTimestamp(now())
				},
				body
			});

			let payload: IpaymuPaymentResponse;
			try {
				payload = ((await response.json()) as IpaymuPaymentResponse | null) ?? {};
			} catch {
				throw new Error(`iPaymu returned a non-JSON response (HTTP ${response.status})`);
			}

			const sessionId = payload.Data?.SessionID;
			const url = payload.Data?.Url;
			if (Number(payload.Status) !== 200 || !payload.Data || !sessionId || !url) {
				const message = typeof payload.Message === 'string' ? payload.Message : '';
				throw new Error(
					`iPaymu refused the payment${message ? `: ${message}` : ` (HTTP ${response.status})`}`
				);
			}

			return { sessionId: String(sessionId), url: String(url) };
		}
	};
}
