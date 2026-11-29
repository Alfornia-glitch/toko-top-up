import type { RequestHandler } from './$types';
import { requireAdmin } from '#lib/server/http/access.ts';
import { apiErrorResponse } from '#lib/server/http/api-error.ts';
import { unwrap } from '#shared';

/** Pickup slots the courier offers, for the booking form. */
export const GET: RequestHandler = async ({ locals }) => {
	const denied = requireAdmin(locals.user);
	if (denied) return denied;

	try {
		const data = unwrap(await locals.services.orders.orders.listShippingSchedules(locals.actor));
		return Response.json({ data });
	} catch (error) {
		return apiErrorResponse(error, 'list kiriminaja schedules');
	}
};
