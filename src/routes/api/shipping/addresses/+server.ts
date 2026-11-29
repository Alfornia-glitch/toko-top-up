import type { RequestHandler } from './$types';
import { ConflictError } from '#shared';
import { getKiriminAja } from '#lib/server/platform/shipping/index.ts';
import { customerErrorResponse, requireUser } from '#lib/server/http/customer-response.ts';
import { shippingErrorResponse } from '#lib/server/http/shipping-response.ts';
import { shippingAddressQuerySchema } from '#lib/server/http/shipping-validation.ts';

/** Searches KiriminAja's kecamatan and kelurahan list so the address form can store the ids. */
export const GET: RequestHandler = async ({ locals, url }) => {
	const denied = requireUser(locals.user);
	if (denied) return denied;

	const parsed = shippingAddressQuerySchema.safeParse({
		search: url.searchParams.get('search') ?? ''
	});
	if (!parsed.success) {
		return Response.json(
			{
				error: 'Search needs at least 3 characters',
				code: 'VALIDATION_ERROR',
				details: parsed.error.flatten()
			},
			{ status: 422 }
		);
	}

	const client = getKiriminAja();
	if (!client) {
		return customerErrorResponse(
			new ConflictError('Live shipping is not configured', {
				messageKey: 'shipping_not_configured'
			}),
			'search shipping addresses'
		);
	}

	try {
		const matches = await client.searchAddresses(parsed.data.search);
		return Response.json({
			data: matches.map((match) => ({
				districtId: match.districtId,
				subdistrictId: match.subdistrictId,
				label: match.label,
				postalCode: match.postalCode
			}))
		});
	} catch (error) {
		return shippingErrorResponse(error, 'search shipping addresses');
	}
};
