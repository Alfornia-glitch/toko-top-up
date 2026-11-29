import { InfrastructureError } from '#shared';
import { ShippingProviderError } from '#lib/server/platform/shipping/index.ts';

/**
 * Turns a failed courier call into a module-level infrastructure error, so checkout and orders
 * report "courier unavailable" (502) instead of an unexpected 500.
 */
export async function guardProvider<T>(run: () => Promise<T>): Promise<T> {
	try {
		return await run();
	} catch (cause) {
		if (cause instanceof ShippingProviderError) {
			throw new InfrastructureError('The courier service is unavailable right now', {
				messageKey: 'shipping_provider_failed',
				cause
			});
		}
		throw cause;
	}
}
