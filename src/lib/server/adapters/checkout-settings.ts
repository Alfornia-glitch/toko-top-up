import { unwrap } from '#shared';
import type { CheckoutSettings } from '#modules/checkout/server.ts';
import type { StorefrontService } from '#modules/storefront/server.ts';

/** Reads shipping methods, currency, the storefront layout and the payment toggles from the storefront settings. */
export function createCheckoutSettings(storefront: StorefrontService): CheckoutSettings {
	return {
		async getShippingMethod(id) {
			const method = unwrap(await storefront.getSiteSettings()).shipping.find(
				(entry) => entry.id === id
			);
			return method ? { id: method.id, price: method.price } : null;
		},

		async getCurrency() {
			return unwrap(await storefront.getSiteSettings()).currency;
		},

		async getStorefrontLayout() {
			return unwrap(await storefront.getSiteSettings()).storefrontLayout;
		},

		async getPaymentMethods() {
			return unwrap(await storefront.getPaymentMethods());
		}
	};
}
