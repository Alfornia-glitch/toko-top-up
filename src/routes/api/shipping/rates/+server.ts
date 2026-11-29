import type { RequestHandler } from './$types';
import { unwrap } from '#shared';
import { resolveCartId } from '#lib/server/http/session-cart.ts';
import { customerErrorResponse, requireUser } from '#lib/server/http/customer-response.ts';
import { shippingRatesQuerySchema } from '#lib/server/http/shipping-validation.ts';

/** Live courier rates for the signed-in buyer's cart and one of their addresses. */
export const GET: RequestHandler = async ({ locals, url, cookies }) => {
	const denied = requireUser(locals.user);
	if (denied) return denied;

	const parsed = shippingRatesQuerySchema.safeParse({
		addressId: url.searchParams.get('addressId') ?? ''
	});
	if (!parsed.success) {
		return Response.json(
			{ error: 'Invalid address', code: 'VALIDATION_ERROR', details: parsed.error.flatten() },
			{ status: 422 }
		);
	}

	try {
		const cartId = await resolveCartId(cookies, locals.user!.id);
		const options = unwrap(
			await locals.services.checkout.checkout.listShippingRates(
				cartId,
				parsed.data.addressId,
				locals.actor
			)
		);

		return Response.json({ data: options });
	} catch (error) {
		return customerErrorResponse(error, 'list shipping rates');
	}
};
