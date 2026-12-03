import type { RequestHandler } from './$types';
import { requireAdmin } from '#lib/server/http/access.ts';
import { shipmentManualUpdateSchema } from '#lib/server/http/admin-validation.ts';
import { unwrap } from '#shared';
import { apiErrorResponse } from '#lib/server/http/api-error.ts';

/** Admin: moves a manual shipment to its next status (courier shipments are refused). */
export const PATCH: RequestHandler = async ({ locals, params, request }) => {
	const denied = requireAdmin(locals.user);
	if (denied) return denied;

	let body: unknown;

	try {
		body = await request.json();
	} catch {
		return Response.json(
			{ error: 'Expected a JSON body', code: 'invalid_json_body' },
			{ status: 400 }
		);
	}

	const parsed = shipmentManualUpdateSchema.safeParse(body);
	if (!parsed.success) {
		return Response.json(
			{
				error: 'Invalid shipment update',
				code: 'VALIDATION_ERROR',
				details: parsed.error.flatten()
			},
			{ status: 422 }
		);
	}

	const { at, ...rest } = parsed.data;

	try {
		const order = unwrap(
			await locals.services.orders.orders.updateManualShipment(
				params.id,
				params.shipmentId,
				{ ...rest, at: at ? new Date(at) : undefined },
				locals.actor
			)
		);

		return Response.json({ data: order });
	} catch (error) {
		return apiErrorResponse(error, 'update shipment');
	}
};
