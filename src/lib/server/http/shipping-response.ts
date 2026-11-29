import { ShippingProviderError } from '#lib/server/platform/shipping/index.ts';
import { customerErrorResponse } from './customer-response.ts';

/** Courier failures become 502 with a stable code; everything else goes through the usual mapping. */
export function shippingErrorResponse(error: unknown, context: string): Response {
	if (error instanceof ShippingProviderError) {
		return Response.json(
			{ error: 'The courier service is unavailable right now', code: 'shipping_provider_failed' },
			{ status: 502 }
		);
	}
	return customerErrorResponse(error, context);
}
