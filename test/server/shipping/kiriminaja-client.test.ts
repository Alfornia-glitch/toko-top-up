// @vitest-environment node
import { describe, expect, test } from 'vitest';
import { createKiriminAjaClient } from '#lib/server/platform/shipping/kiriminaja.ts';
import {
	ShippingProviderError,
	type KiriminAjaConfig
} from '#lib/server/platform/shipping/types.ts';

const BASE = 'https://tdev.kiriminaja.com';

const config: KiriminAjaConfig = {
	apiKey: 'test-key',
	baseUrl: BASE,
	couriers: [],
	origin: {
		districtId: 1101,
		subdistrictId: 110101,
		name: 'Gudang',
		phone: '0811111111',
		address: 'Jl. Gudang 1',
		zipcode: '12345',
		latitude: -6.2,
		longitude: 106.8
	}
};

interface Recorded {
	url: string;
	method: string;
	headers: Record<string, string>;
	body: unknown;
}

/** Fake fetch that answers with the given JSON body and records each request. */
function fakeFetch(body: unknown, init: { status?: number } = {}) {
	const calls: Recorded[] = [];
	const fetchImpl = (async (input: string | URL | Request, request?: RequestInit) => {
		const headers = new Headers(request?.headers);
		calls.push({
			url: String(input),
			method: request?.method ?? 'GET',
			headers: Object.fromEntries(headers.entries()),
			body: request?.body ? JSON.parse(String(request.body)) : undefined
		});
		return new Response(JSON.stringify(body), {
			status: init.status ?? 200,
			headers: { 'content-type': 'application/json' }
		});
	}) as typeof fetch;
	return { fetchImpl, calls };
}

describe('KiriminAja client', () => {
	test('sends the bearer key and JSON headers on every call', async () => {
		const { fetchImpl, calls } = fakeFetch({ status: true, schedules: [] });
		await createKiriminAjaClient(config, fetchImpl).getSchedules();

		expect(calls[0]).toMatchObject({
			url: `${BASE}/api/mitra/v2/schedules`,
			method: 'POST',
			headers: {
				authorization: 'Bearer test-key',
				accept: 'application/json',
				'content-type': 'application/json'
			}
		});
	});

	test('searches addresses with a query string and maps the ids', async () => {
		const { fetchImpl, calls } = fakeFetch({
			status: true,
			data: [
				{
					province_id: 11,
					city_id: 1101,
					district_id: 1101010,
					subdistrict_id: 110101,
					full_address: 'Kebayoran Baru, Jakarta Selatan'
				},
				{ province_id: 11, city_id: 1101, full_address: 'no district id, skipped' }
			]
		});

		const matches = await createKiriminAjaClient(config, fetchImpl).searchAddresses('Kebayoran');

		expect(calls[0]).toMatchObject({
			url: `${BASE}/api/mitra/v6.1/addresses?search=Kebayoran`,
			method: 'GET'
		});
		expect(calls[0]!.body).toBeUndefined();
		expect(matches).toEqual([
			{
				provinceId: 11,
				cityId: 1101,
				districtId: 1101010,
				subdistrictId: 110101,
				label: 'Kebayoran Baru, Jakarta Selatan',
				postalCode: null
			}
		]);
	});

	test('quotes rates, parsing string costs and building storefront rate ids', async () => {
		const { fetchImpl, calls } = fakeFetch({
			status: true,
			text: 'ok',
			results: [
				{
					service: 'jne',
					service_name: 'JNE',
					service_type: 'REG',
					cost: '12000',
					etd: '2-3',
					cod: false,
					group: 'reguler'
				},
				{
					service: 'sicepat',
					service_name: 'SiCepat',
					service_type: 'BEST',
					cost: 15500,
					etd: '1-2'
				},
				{ service_name: 'missing service code is dropped', cost: '1' }
			]
		});

		const rates = await createKiriminAjaClient(config, fetchImpl).getRates({
			districtId: 1101010,
			subdistrictId: 110102,
			weightGrams: 1500,
			itemValue: 250000
		});

		expect(calls[0]!.body).toMatchObject({
			origin: 1101,
			subdistrict_origin: 110101,
			destination: 1101010,
			subdistrict_destination: 110102,
			weight: 1500,
			item_value: 250000,
			insurance: 0
		});
		expect(calls[0]!.body).not.toHaveProperty('courier');
		expect(rates).toEqual([
			expect.objectContaining({
				id: 'kiriminaja:jne:REG',
				service: 'jne',
				serviceType: 'REG',
				carrier: 'JNE',
				price: 12000,
				etd: '2-3',
				cod: false,
				group: 'reguler'
			}),
			expect.objectContaining({ id: 'kiriminaja:sicepat:BEST', price: 15500 })
		]);
	});

	test('limits the quoted couriers when a filter is configured', async () => {
		const { fetchImpl, calls } = fakeFetch({ status: true, results: [] });
		await createKiriminAjaClient({ ...config, couriers: ['jne', 'sicepat'] }, fetchImpl).getRates({
			districtId: 1,
			subdistrictId: null,
			weightGrams: 0,
			itemValue: 0
		});

		expect(calls[0]!.body).toMatchObject({ courier: ['jne', 'sicepat'], weight: 1 });
	});

	test('books a pickup with the origin as sender and one package per order', async () => {
		const { fetchImpl, calls } = fakeFetch({
			status: true,
			text: 'ok',
			details: { pickup_number: 'PU-9' }
		});

		const result = await createKiriminAjaClient(config, fetchImpl).requestPickup({
			orderNumber: 'SX-ABC-1234',
			schedule: '2026-12-01 10:00:00',
			service: 'jne',
			serviceType: 'REG',
			cost: 12000,
			weightGrams: 1500,
			itemValue: 250000,
			destination: {
				name: 'Ada',
				phone: '0812',
				address: 'Jl. Mawar 2',
				districtId: 1101010,
				subdistrictId: 110102,
				zipcode: '10110',
				latitude: null,
				longitude: null
			},
			items: [{ name: 'Kopi', price: 125000, weightGrams: 1000, quantity: 2 }]
		});

		const body = calls[0]!.body as Record<string, unknown>;
		expect(calls[0]!.url).toBe(`${BASE}/api/mitra/v6.2/request_pickup`);
		expect(body).toMatchObject({
			address: 'Jl. Gudang 1',
			kecamatan_id: 1101,
			kelurahan_id: 110101,
			name: 'Gudang',
			zipcode: '12345',
			schedule: '2026-12-01 10:00:00'
		});
		const [pkg] = body.packages as Array<Record<string, unknown>>;
		expect(pkg).toMatchObject({
			order_id: 'SX-ABC-1234',
			destination_kecamatan_id: 1101010,
			destination_kelurahan_id: 110102,
			weight: 1500,
			qty: 2,
			shipping_cost: 12000,
			service: 'jne',
			service_type: 'REG',
			item_value: 250000,
			cod: 0,
			insurance_amount: 0
		});
		expect(pkg?.items).toEqual([
			expect.objectContaining({ name: 'Kopi', price: 125000, weight: 1000, qty: 2 })
		]);
		expect(result).toEqual({ pickupNumber: 'PU-9' });
	});

	test('maps schedules and reports the flags the booking relies on', async () => {
		const { fetchImpl } = fakeFetch({
			status: true,
			schedules: [
				{
					clock: '2026-12-01 10:00:00',
					until: '2026-12-01 12:00:00',
					expired: false,
					libur: false
				},
				{ clock: '2026-11-30 10:00:00', until: null, expired: true, libur: false },
				{ clock: '2026-12-02 10:00:00', until: null, expired: false, libur: true }
			]
		});

		const slots = await createKiriminAjaClient(config, fetchImpl).getSchedules();

		expect(slots.map((slot) => [slot.clock, slot.expired, slot.libur])).toEqual([
			['2026-12-01 10:00:00', false, false],
			['2026-11-30 10:00:00', true, false],
			['2026-12-02 10:00:00', false, true]
		]);
	});

	test('maps tracking details and history entries', async () => {
		const { fetchImpl, calls } = fakeFetch({
			status: true,
			status_code: 200,
			details: {
				awb: 'JNE123',
				service: 'jne',
				service_name: 'JNE',
				shipped_at: '2026-12-01',
				delivered: false
			},
			histories: [
				{ created_at: '2026-12-01 10:00:00', status: 'Pickup', status_code: 'processed' },
				{ created_at: '2026-12-02 09:00:00', status: 'Shipped to Bandung', status_code: 'shipped' }
			]
		});

		const tracking = await createKiriminAjaClient(config, fetchImpl).track('SX-ABC-1234');

		expect(calls[0]!.body).toEqual({ order_id: 'SX-ABC-1234' });
		expect(tracking).toEqual({
			awb: 'JNE123',
			courier: 'JNE',
			status: 'Shipped to Bandung',
			statusCode: '200',
			histories: [
				{ at: '2026-12-01 10:00:00', status: 'Pickup', code: 'processed' },
				{ at: '2026-12-02 09:00:00', status: 'Shipped to Bandung', code: 'shipped' }
			]
		});
	});

	test('cancels by AWB with the reason', async () => {
		const { fetchImpl, calls } = fakeFetch({ status: true, text: 'cancelled' });
		await createKiriminAjaClient(config, fetchImpl).cancel('JNE123', 'Customer changed the order');

		expect(calls[0]).toMatchObject({
			url: `${BASE}/api/mitra/v3/cancel_shipment`,
			body: { awb: 'JNE123', reason: 'Customer changed the order' }
		});
	});

	test('turns business failures into ShippingProviderError with the provider message', async () => {
		const { fetchImpl } = fakeFetch({ status: false, text: 'Destination not found' });
		const client = createKiriminAjaClient(config, fetchImpl);

		const failure = await client
			.getRates({ districtId: 1, subdistrictId: null, weightGrams: 1, itemValue: 0 })
			.catch((error: unknown) => error);
		expect(failure).toBeInstanceOf(ShippingProviderError);
		expect(failure).toMatchObject({ status: 502, message: 'Destination not found' });
	});

	test('keeps the HTTP status of a failed upstream response', async () => {
		const { fetchImpl } = fakeFetch({ text: 'Unauthorized' }, { status: 401 });
		const failure = await createKiriminAjaClient(config, fetchImpl)
			.getSchedules()
			.catch((error: unknown) => error);

		expect(failure).toMatchObject({ status: 401, message: 'Unauthorized' });
	});

	test('reports an unreachable provider as a 502', async () => {
		const fetchImpl = (async () => {
			throw new TypeError('fetch failed');
		}) as unknown as typeof fetch;

		const failure = await createKiriminAjaClient(config, fetchImpl)
			.searchAddresses('Kebayoran')
			.catch((error: unknown) => error);
		expect(failure).toBeInstanceOf(ShippingProviderError);
		expect(failure).toMatchObject({ status: 502, message: 'KiriminAja is unreachable' });
	});
});
