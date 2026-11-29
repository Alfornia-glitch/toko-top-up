import type { RequestHandler } from './$types';
import { unwrap } from '#shared';
import { resolveCartId } from '#lib/server/http/session-cart.ts';
import { customerErrorResponse } from '#lib/server/http/customer-response.ts';

/**
 * Account forms for the products in the visitor's cart, so the account step can render them
 * before checkout. Only public fields leave the server; products without forms are omitted.
 */
export const GET: RequestHandler = async ({ cookies, locals }) => {
	try {
		const cartId = await resolveCartId(cookies, locals.user?.id ?? null);
		const cart = unwrap(await locals.services.cart.cart.getCart(cartId));

		const productIds = [...new Set(cart.items.map((item) => item.productId))];
		const formsByProduct = unwrap(
			await locals.services.catalog.products.getProductForms(productIds)
		);

		const data = cart.items.flatMap((item) => {
			const forms = formsByProduct.get(item.productId);
			if (!forms?.length) return [];
			return [
				{
					productId: item.productId,
					productName: item.productName,
					forms: forms.map((form) => ({
						id: form.id,
						name: form.name,
						description: form.description,
						isDefault: form.isDefault,
						fields: form.fields
					}))
				}
			];
		});

		// One entry per product, even when the cart holds several lines of it.
		const seen = new Set<string>();
		const unique = data.filter((entry) => {
			if (seen.has(entry.productId)) return false;
			seen.add(entry.productId);
			return true;
		});

		return Response.json({ data: unique });
	} catch (error) {
		return customerErrorResponse(error, 'get cart forms');
	}
};
