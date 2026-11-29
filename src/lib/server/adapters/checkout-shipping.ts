import { isRateId, type KiriminAjaClient } from '#lib/server/platform/shipping/index.ts';
import { KIRIMINAJA_PROVIDER } from '#modules/orders/server.ts';
import type {
	ShippingDestination,
	ShippingQuotes,
	ShippingRate
} from '#modules/checkout/server.ts';
import { guardProvider } from './shipping-errors.ts';

/** Quotes courier rates for checkout through the KiriminAja client. */
export function createCheckoutShippingQuotes(client: KiriminAjaClient): ShippingQuotes {
	async function listRates(destination: ShippingDestination): Promise<ShippingRate[]> {
		const rates = await guardProvider(() =>
			client.getRates({
				districtId: destination.districtId,
				subdistrictId: destination.subdistrictId,
				weightGrams: destination.weightGrams,
				itemValue: destination.itemValue
			})
		);

		return rates.map((rate) => ({
			id: rate.id,
			carrier: rate.carrier,
			serviceName: rate.serviceName,
			service: rate.service,
			serviceType: rate.serviceType,
			price: rate.price,
			etd: rate.etd,
			group: rate.group
		}));
	}

	return {
		provider: KIRIMINAJA_PROVIDER,
		owns: isRateId,
		listRates,
		async quote(destination, shippingId) {
			const rates = await listRates(destination);
			return rates.find((rate) => rate.id === shippingId) ?? null;
		}
	};
}
