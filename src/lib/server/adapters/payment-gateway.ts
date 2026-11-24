import { InfrastructureError, UnprocessableError } from '#shared';
import type { PaymentGateway } from '#modules/checkout/server.ts';
import { createIpaymuClient, type IpaymuClient } from '#lib/server/platform/payments/ipaymu.ts';

export interface PaymentGatewayConfig {
	/** iPaymu virtual account. The gateway is offered only when both `va` and `apiKey` are set. */
	va?: string | undefined;
	apiKey?: string | undefined;
	sandbox: boolean;
	/** Overridable for tests. */
	fetch?: typeof fetch;
}

/** Only IDR is supported: iPaymu prices are whole rupiah. */
const GATEWAY_CURRENCY = 'IDR';

/**
 * Adapter from the checkout's PaymentGateway port to the iPaymu client. Without credentials it
 * reports unavailable, so checkout never offers iPaymu.
 */
export function createPaymentGateway(config: PaymentGatewayConfig): PaymentGateway {
	const client: IpaymuClient | null =
		config.va && config.apiKey
			? createIpaymuClient({
					va: config.va,
					apiKey: config.apiKey,
					sandbox: config.sandbox,
					fetch: config.fetch
				})
			: null;

	return {
		isAvailable(currency) {
			return client !== null && currency.toUpperCase() === GATEWAY_CURRENCY;
		},

		async createRedirect(input) {
			if (!client || input.currency.toUpperCase() !== GATEWAY_CURRENCY) {
				throw new UnprocessableError('iPaymu is not available for this store');
			}

			try {
				const session = await client.createRedirect({
					referenceId: input.paymentId,
					orderNumber: input.orderNumber,
					amountIdr: Math.round(input.amountCents / 100),
					buyer: input.buyer,
					returnUrl: input.returnUrl,
					cancelUrl: input.cancelUrl,
					notifyUrl: input.notifyUrl
				});
				return { sessionId: session.sessionId, url: session.url };
			} catch (error) {
				// Refusals and network failures both leave the order undone at checkout; report them as a gateway outage.
				const reason = error instanceof Error ? error.message : String(error);
				throw new InfrastructureError(`Payment gateway unavailable: ${reason}`);
			}
		}
	};
}
