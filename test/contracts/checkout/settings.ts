import type { CheckoutSettings, CheckoutStorefrontLayout } from '#modules/checkout/server.ts';
import { defaultPaymentMethods, type PaymentMethodsSettings } from '#shared/payment-methods.ts';

const METHODS = new Map([
	['standard', { id: 'standard', price: 500 }],
	['express', { id: 'express', price: 2000 }]
]);

/**
 * In-memory shipping settings for contract tests. Pass `topup` to simulate a
 * top-up store, and `paymentMethods` to simulate the superadmin's toggles (all on by default).
 */
export function createFakeCheckoutSettings(
	layout: CheckoutStorefrontLayout = 'regular',
	paymentMethods: PaymentMethodsSettings = defaultPaymentMethods()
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
		},
		async getPaymentMethods() {
			return paymentMethods;
		}
	};
}
