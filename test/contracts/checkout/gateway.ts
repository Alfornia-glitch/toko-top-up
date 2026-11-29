import type { PaymentGateway, PaymentRedirectInput } from '#modules/checkout/server.ts';

export interface FakePaymentGateway extends PaymentGateway {
	/** Every redirect the gateway was asked to open, in order. */
	readonly requests: PaymentRedirectInput[];
}

/** In-memory gateway for contract tests. `failure` makes the next redirect throw. */
export function createFakePaymentGateway(
	options: { available?: boolean; failure?: Error } = {}
): FakePaymentGateway {
	const requests: PaymentRedirectInput[] = [];
	const available = options.available ?? true;

	return {
		requests,
		isAvailable() {
			return available;
		},
		async createRedirect(input) {
			requests.push(input);
			if (options.failure) throw options.failure;
			return {
				sessionId: `SESSION-${input.paymentId}`,
				url: `https://pay.test/${input.paymentId}`
			};
		}
	};
}
