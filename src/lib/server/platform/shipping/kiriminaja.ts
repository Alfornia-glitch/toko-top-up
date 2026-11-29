import { parseCost, rateId } from './mapping.ts';
import {
	ShippingProviderError,
	type KiriminAjaConfig,
	type KiriminAjaRate,
	type PickupInput,
	type PickupResult,
	type PickupSchedule,
	type RateQuery,
	type ShippingAddressMatch,
	type TrackingHistory,
	type TrackingResult
} from './types.ts';

export interface KiriminAjaClient {
	searchAddresses(search: string): Promise<ShippingAddressMatch[]>;
	getRates(query: RateQuery): Promise<KiriminAjaRate[]>;
	getSchedules(): Promise<PickupSchedule[]>;
	requestPickup(input: PickupInput): Promise<PickupResult>;
	track(orderNumber: string): Promise<TrackingResult>;
	cancel(awb: string, reason: string): Promise<void>;
}

type Json = Record<string, unknown>;

/** The API does not document parcel dimensions; these stand in until the catalog stores them. */
const DEFAULT_DIMENSION_CM = 10;

function isRecord(value: unknown): value is Json {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asText(value: unknown): string | null {
	if (typeof value === 'string' && value.trim() !== '') return value.trim();
	if (typeof value === 'number' && Number.isFinite(value)) return String(value);
	return null;
}

function asInt(value: unknown): number | null {
	const parsed = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
	return typeof parsed === 'number' && Number.isInteger(parsed) ? parsed : null;
}

function rowsOf(value: unknown): Json[] {
	return Array.isArray(value) ? value.filter(isRecord) : [];
}

/** KiriminAja answers HTTP 200 with `status: false` on business errors, so both are checked. */
function succeeded(body: Json | null, response: Response): boolean {
	if (!response.ok || body === null) return false;
	return body.status !== false && body.status !== 'false';
}

function failureMessage(body: Json | null, status: number): string {
	return asText(body?.text) ?? asText(body?.message) ?? `KiriminAja request failed (${status})`;
}

export function createKiriminAjaClient(
	config: KiriminAjaConfig,
	fetchImpl: typeof fetch = fetch
): KiriminAjaClient {
	async function call(
		path: string,
		method: 'GET' | 'POST',
		body?: unknown,
		query?: URLSearchParams
	): Promise<Json> {
		const url = new URL(path, config.baseUrl);
		if (query) url.search = query.toString();

		let response: Response;
		try {
			response = await fetchImpl(url, {
				method,
				headers: {
					Accept: 'application/json',
					'Content-Type': 'application/json',
					Authorization: `Bearer ${config.apiKey}`
				},
				body: body === undefined ? undefined : JSON.stringify(body)
			});
		} catch {
			throw new ShippingProviderError(502, 'KiriminAja is unreachable');
		}

		const parsed: unknown = await response.json().catch(() => null);
		const json = isRecord(parsed) ? parsed : null;

		if (!succeeded(json, response)) {
			// A 200 that carries `status: false` is still a failed call, so report it as a bad gateway.
			throw new ShippingProviderError(
				response.ok ? 502 : response.status,
				failureMessage(json, response.status)
			);
		}

		return json ?? {};
	}

	const origin = config.origin;

	return {
		async searchAddresses(search) {
			const body = await call(
				'/api/mitra/v6.1/addresses',
				'GET',
				undefined,
				new URLSearchParams({ search })
			);

			return rowsOf(body.data).flatMap((row) => {
				const districtId = asInt(row.district_id);
				if (districtId === null) return [];
				return [
					{
						provinceId: asInt(row.province_id),
						cityId: asInt(row.city_id),
						districtId,
						subdistrictId: asInt(row.subdistrict_id),
						label: asText(row.full_address) ?? '',
						postalCode: asText(row.postal_code ?? row.zipcode)
					}
				];
			});
		},

		async getRates(query) {
			const body = await call('/api/mitra/v6.1/shipping_price', 'POST', {
				origin: origin.districtId,
				subdistrict_origin: origin.subdistrictId ?? undefined,
				destination: query.districtId,
				subdistrict_destination: query.subdistrictId ?? undefined,
				weight: Math.max(1, Math.round(query.weightGrams)),
				length: DEFAULT_DIMENSION_CM,
				width: DEFAULT_DIMENSION_CM,
				height: DEFAULT_DIMENSION_CM,
				item_value: Math.max(0, Math.round(query.itemValue)),
				insurance: 0,
				courier: config.couriers.length ? config.couriers : undefined
			});

			return rowsOf(body.results).flatMap((row) => {
				const service = asText(row.service);
				if (!service) return [];
				const serviceType = asText(row.service_type) ?? '';
				const serviceName = asText(row.service_name) ?? service.toUpperCase();
				return [
					{
						id: rateId(service, serviceType),
						service,
						serviceType,
						serviceName,
						carrier: serviceName,
						price: parseCost(row.cost),
						etd: asText(row.etd),
						cod: row.cod === true || row.cod === 1 || row.cod === '1',
						group: asText(row.group)
					}
				];
			});
		},

		async getSchedules() {
			const body = await call('/api/mitra/v2/schedules', 'POST');
			return rowsOf(body.schedules).flatMap((row) => {
				const clock = asText(row.clock);
				if (!clock) return [];
				return [
					{
						clock,
						until: asText(row.until),
						expired: row.expired === true,
						libur: row.libur === true
					}
				];
			});
		},

		async requestPickup(input) {
			const destination = input.destination;
			const totalQuantity = input.items.reduce((total, line) => total + line.quantity, 0);

			const body = await call('/api/mitra/v6.2/request_pickup', 'POST', {
				address: origin.address ?? '',
				phone: origin.phone ?? '',
				kecamatan_id: origin.districtId,
				kelurahan_id: origin.subdistrictId ?? undefined,
				latitude: origin.latitude ?? 0,
				longitude: origin.longitude ?? 0,
				name: origin.name ?? '',
				zipcode: origin.zipcode ?? '',
				schedule: input.schedule,
				packages: [
					{
						order_id: input.orderNumber,
						destination_name: destination.name,
						destination_phone: destination.phone,
						destination_address: destination.address,
						destination_kecamatan_id: destination.districtId,
						destination_kelurahan_id: destination.subdistrictId ?? undefined,
						destination_zipcode: destination.zipcode ?? '',
						destination_latitude: destination.latitude ?? 0,
						destination_longitude: destination.longitude ?? 0,
						weight: input.weightGrams,
						width: DEFAULT_DIMENSION_CM,
						height: DEFAULT_DIMENSION_CM,
						length: DEFAULT_DIMENSION_CM,
						qty: totalQuantity || 1,
						item_value: input.itemValue,
						shipping_cost: input.cost,
						service: input.service,
						service_type: input.serviceType,
						item_name:
							input.items
								.map((line) => line.name)
								.join(', ')
								.slice(0, 200) || 'Order',
						insurance_amount: 0,
						cod: 0,
						note: input.note ?? undefined,
						items: input.items.map((line) => ({
							name: line.name,
							price: line.price,
							weight: line.weightGrams,
							width: DEFAULT_DIMENSION_CM,
							height: DEFAULT_DIMENSION_CM,
							length: DEFAULT_DIMENSION_CM,
							qty: line.quantity
						}))
					}
				]
			});

			const details = isRecord(body.details) ? body.details : {};
			return { pickupNumber: asText(body.pickup_number) ?? asText(details.pickup_number) };
		},

		async track(orderNumber) {
			const body = await call('/api/mitra/tracking', 'POST', { order_id: orderNumber });
			const details = isRecord(body.details) ? body.details : {};
			const histories: TrackingHistory[] = rowsOf(body.histories).map((row) => ({
				at: asText(row.created_at),
				status: asText(row.status) ?? '',
				code: asText(row.status_code)
			}));
			const latest = histories[histories.length - 1];

			return {
				awb: asText(details.awb),
				courier: asText(details.service_name) ?? asText(details.service),
				status: asText(details.status) ?? latest?.status ?? asText(body.text) ?? 'unknown',
				statusCode: asText(body.status_code),
				histories
			};
		},

		async cancel(awb, reason) {
			await call('/api/mitra/v3/cancel_shipment', 'POST', { awb, reason });
		}
	};
}
