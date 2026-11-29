import type { CheckoutSettings, CheckoutStorefrontLayout } from '#modules/checkout/server.ts';

const METHODS = new Map([
	['standard', { id: 'standard', price: 500 }],
	['express', { id: 'express', price: 2000 }]
]);

/**
 * In-memory shipping settings for contract tests. Pass `topup` to simulate a
 * top-up store.
 */
export function createFakeCheckoutSettings(
	layout: CheckoutStorefrontLayout = 'regular'
): CheckoutSettings {
	return {
		async getShippingMethod(id) {
			return METHODS.get(id) ?? null;
		},
		async getCurrency() {
			return 'USD';
		},
		async getStorefrontLayout() {
			return layout;
		}
	};
}
