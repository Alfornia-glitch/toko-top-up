import type { RequestHandler } from './$types';
import { unwrap } from '#shared';
import {
	isBearerAuthorized,
	kiriminAjaApiKey,
	parseKiriminAjaWebhook
} from '#lib/server/platform/shipping/index.ts';
import { apiErrorResponse } from '#lib/server/http/api-error.ts';

/**
 * Courier status callbacks. Authenticated with the KiriminAja API key as a bearer token.
 * Repeats are harmless: the orders service ignores updates that change nothing.
 */
export const POST: RequestHandler = async ({ locals, request }) => {
	if (!isBearerAuthorized(request.headers.get('authorization'), kiriminAjaApiKey())) {
		return Response.json({ error: 'Unauthorized', code: 'UNAUTHORIZED' }, { status: 401 });
	}

	let body: unknown;
	try {
		body = await request.json();
	} catch {
		return Response.json(
			{ error: 'Expected a JSON body', code: 'invalid_json_body' },
			{ status: 400 }
		);
	}

	const parsed = parseKiriminAjaWebhook(body);
	if (!parsed) {
		return Response.json(
			{ error: 'Unrecognised webhook payload', code: 'VALIDATION_ERROR' },
			{ status: 400 }
		);
	}

	try {
		let applied = 0;
		for (const update of parsed.updates) {
			const result = unwrap(
				await locals.services.orders.orders.applyShipmentUpdate({
					externalId: update.orderNumber,
					awb: update.awb,
					status: update.status,
					at: update.at,
					note: update.reason
				})
			);
			if (result.applied) applied += 1;
		}

		return Response.json({
			data: { method: parsed.method, received: parsed.updates.length, applied }
		});
	} catch (error) {
		return apiErrorResponse(error, 'kiriminaja webhook');
	}
};
