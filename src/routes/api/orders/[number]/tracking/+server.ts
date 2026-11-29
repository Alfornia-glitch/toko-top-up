import type { RequestHandler } from './$types';
import { unwrap } from '#shared';
import { customerErrorResponse, requireUser } from '#lib/server/http/customer-response.ts';

/** Owner-only tracking: live courier status when a provider shipment is active, otherwise the stored shipments. */
export const GET: RequestHandler = async ({ locals, params }) => {
	const denied = requireUser(locals.user);
	if (denied) return denied;

	try {
		const tracking = unwrap(
			await locals.services.orders.orders.getMyTracking(params.number, locals.actor)
		);
		return Response.json({ data: tracking });
	} catch (error) {
		return customerErrorResponse(error, 'get order tracking');
	}
};
