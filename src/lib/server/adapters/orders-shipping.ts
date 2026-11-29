import type { KiriminAjaClient } from '#lib/server/platform/shipping/index.ts';
import {
	KIRIMINAJA_PROVIDER,
	type PickupScheduleSlot,
	type ShipmentProvider,
	type ShipmentTracking
} from '#modules/orders/server.ts';
import { guardProvider } from './shipping-errors.ts';

/** Books pickups, cancels them and tracks parcels for the orders module through the KiriminAja client. */
export function createKiriminAjaShipmentProvider(client: KiriminAjaClient): ShipmentProvider {
	return {
		name: KIRIMINAJA_PROVIDER,

		async listSchedules(): Promise<PickupScheduleSlot[]> {
			return guardProvider(() => client.getSchedules());
		},

		async requestPickup(request) {
			const { shipping, destination } = request;
			return guardProvider(() =>
				client.requestPickup({
					orderNumber: request.orderNumber,
					schedule: request.schedule,
					service: shipping.service,
					serviceType: shipping.serviceType,
					cost: shipping.cost,
					weightGrams: shipping.weightGrams,
					itemValue: request.itemValue,
					destination: {
						name: destination.name,
						phone: destination.phone,
						address: destination.address,
						districtId: destination.districtId,
						subdistrictId: destination.subdistrictId,
						zipcode: destination.zipcode,
						latitude: null,
						longitude: null
					},
					items: shipping.items.map((item) => ({
						name: item.name,
						price: item.price,
						weightGrams: item.weightGrams,
						quantity: item.quantity
					})),
					note: request.note
				})
			);
		},

		async track(orderNumber): Promise<ShipmentTracking> {
			const tracking = await guardProvider(() => client.track(orderNumber));
			return {
				awb: tracking.awb,
				courier: tracking.courier,
				status: tracking.status,
				statusCode: tracking.statusCode,
				histories: tracking.histories.map((entry) => ({
					at: entry.at,
					status: entry.status,
					code: entry.code
				}))
			};
		},

		async cancel(awb, reason) {
			await guardProvider(() => client.cancel(awb, reason));
		}
	};
}
