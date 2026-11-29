import { IPAYMU_VA } from '$app/env/private';
import type { RequestHandler } from './$types';
import { handleIpaymuNotify } from '#lib/server/platform/payments/ipaymu-notify.ts';

/**
 * iPaymu payment callback. Authenticated by the X-Signature header, not the session, so it sits
 * outside actorGuardHandle (which only guards /admin and /api/admin).
 *
 * The iPaymu dashboard callback content type must be `application/json`. SvelteKit's CSRF check
 * rejects cross-site form-encoded POSTs before `handle` runs, so a form body never reaches this route.
 */
export const POST: RequestHandler = async ({ request, locals }) => {
	const rawBody = await request.text();

	return handleIpaymuNotify(
		{ va: IPAYMU_VA, orders: locals.services.orders.orders },
		rawBody,
		request.headers
	);
};
