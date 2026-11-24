import { UnprocessableError } from '#shared';
import type { PaymentGateway } from '#modules/checkout/server.ts';

/**
 * Gateway adapter used until iPaymu is configured: it reports unavailable, so
 * checkout never offers the gateway and refuses it if asked anyway.
 */
export function createPaymentGateway(): PaymentGateway {
	return {
		isAvailable() {
			return false;
		},

		async createRedirect() {
			throw new UnprocessableError('iPaymu is not configured');
		}
	};
}
