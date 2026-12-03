// @vitest-environment node
import { describe, expect, test, vi } from 'vitest';
import { createOrdersService } from '#modules/orders/server.ts';
import type {
	OrdersRepository,
	OrdersUserDirectory,
	ShipmentProvider,
	ShippingSnapshot
} from '#modules/orders/server.ts';
import { readShipmentEvents } from '#modules/orders/index.ts';
import type { Order, OrderEvent, Shipment } from '#modules/orders/index.ts';
import { createAdminActor, createForbiddenActor } from '../../contracts/support/actor.ts';
import { createTestClock } from '../../contracts/support/clock.ts';

const NOW = new Date('2026-12-01T08:00:00.000Z');
const admin = createAdminActor('user-admin');
const ada = createForbiddenActor('user-ada');

const snapshot: ShippingSnapshot = {
	provider: 'kiriminaja',
	rateId: 'kiriminaja:jne:REG',
	service: 'jne',
	serviceType: 'REG',
	carrier: 'JNE',
	serviceName: 'JNE REG',
	etd: '2-3',
	cost: 15000,
	weightGrams: 2000,
	itemValue: 225000,
	items: [{ name: 'Kopi', quantity: 2, price: 100000, weightGrams: 1000 }]
};

function makeOrder(overrides: Partial<Order> = {}): Order {
	return {
		id: 'order-1',
		orderNumber: 'SX-ABC-1234',
		userId: 'user-ada',
		status: 'paid',
		paymentStatus: 'paid',
		fulfillmentStatus: 'unfulfilled',
		subtotal: 225000,
		discount: 0,
		shipping: 15000,
		tax: 0,
		grandTotal: 240000,
		currency: 'IDR',
		couponId: null,
		shippingAddressJson: {
			recipientName: 'Ada',
			phone: '0812',
			line1: 'Jl. Mawar 2',
			line2: null,
			districtId: 1101010,
			subdistrictId: 110102,
			postalCode: '10110',
			shipping: snapshot
		},
		billingAddressJson: null,
		trackingNumber: null,
		carrier: null,
		estimatedDeliveryAt: null,
		placedAt: NOW,
		notes: null,
		createdAt: NOW,
		updatedAt: NOW,
		...overrides
	};
}

/** In-memory repository covering the calls the orders service makes for shipments. */
function fakeRepository(initialOrder: Order) {
	const orders = new Map<string, Order>([[initialOrder.id, initialOrder]]);
	const shipments: Shipment[] = [];
	const events: OrderEvent[] = [];

	const repository = {
		async findOrder(id: string) {
			return orders.get(id) ?? null;
		},
		async findOrderForUser(userId: string, numberOrId: string) {
			const order = [...orders.values()].find(
				(row) => row.orderNumber === numberOrId || row.id === numberOrId
			);
			return order && order.userId === userId ? order : null;
		},
		async listShipments(orderId: string) {
			return shipments.filter((shipment) => shipment.orderId === orderId);
		},
		async listItems() {
			return [];
		},
		async listEvents(orderId: string) {
			return events.filter((event) => event.orderId === orderId);
		},
		async listPayments() {
			return [];
		},
		async insertShipment(shipment: Shipment, orderPatch: Partial<Order>, event: OrderEvent) {
			shipments.push(shipment);
			orders.set(shipment.orderId, { ...orders.get(shipment.orderId)!, ...orderPatch });
			events.push(event);
		},
		async updateShipment(
			orderId: string,
			shipmentId: string,
			shipmentPatch: Partial<Shipment>,
			orderPatch: Partial<Order>,
			newEvents: OrderEvent[]
		) {
			const index = shipments.findIndex((shipment) => shipment.id === shipmentId);
			shipments[index] = { ...shipments[index]!, ...shipmentPatch };
			orders.set(orderId, { ...orders.get(orderId)!, ...orderPatch });
			events.push(...newEvents);
		},
		async findShipmentByExternalId(externalId: string) {
			return shipments.find((shipment) => shipment.externalId === externalId) ?? null;
		},
		async findShipmentByTrackingNumber(trackingNumber: string) {
			return shipments.find((shipment) => shipment.trackingNumber === trackingNumber) ?? null;
		}
	};

	return {
		repository: repository as unknown as OrdersRepository,
		orders,
		shipments,
		events
	};
}

const users: OrdersUserDirectory = {
	async findUsers() {
		return new Map();
	},
	async findUserIdsMatching() {
		return [];
	}
};

function fakeProvider(overrides: Partial<ShipmentProvider> = {}) {
	const provider = {
		name: 'kiriminaja',
		listSchedules: vi.fn(async () => [
			{ clock: '2026-12-01 10:00:00', until: null, expired: true, libur: false },
			{ clock: '2026-12-02 10:00:00', until: null, expired: false, libur: true },
			{ clock: '2026-12-03 10:00:00', until: null, expired: false, libur: false }
		]),
		requestPickup: vi.fn(async () => ({ pickupNumber: 'PU-42' })),
		track: vi.fn(async () => ({
			awb: 'JNE123',
			courier: 'JNE',
			status: 'Shipped to Bandung',
			statusCode: '200',
			histories: [{ at: '2026-12-02 09:00:00', status: 'Shipped to Bandung', code: 'shipped' }]
		})),
		cancel: vi.fn(async () => undefined),
		...overrides
	};
	return provider satisfies ShipmentProvider & Record<string, unknown>;
}

function setup(order: Order = makeOrder(), provider?: ShipmentProvider) {
	const store = fakeRepository(order);
	const clock = createTestClock(NOW);
	const service = createOrdersService(store.repository, users, clock, provider);
	return { ...store, service };
}

describe('courier webhook updates', () => {
	test('a booked pickup moves the order to processing and is idempotent on repeat', async () => {
		const provider = fakeProvider();
		const { service, orders, shipments } = setup(makeOrder(), provider);
		unwrapOk(await service.bookKiriminAjaShipment('order-1', {}, admin));

		const first = unwrapOk(
			await service.applyShipmentUpdate({
				externalId: 'SX-ABC-1234',
				status: 'processing',
				awb: 'JNE123'
			})
		);
		expect(first).toEqual({ applied: true, orderId: 'order-1' });
		expect(orders.get('order-1')).toMatchObject({ status: 'processing', trackingNumber: 'JNE123' });
		expect(shipments[0]).toMatchObject({ status: 'processing', trackingNumber: 'JNE123' });

		const repeat = unwrapOk(
			await service.applyShipmentUpdate({
				externalId: 'SX-ABC-1234',
				status: 'processing',
				awb: 'JNE123'
			})
		);
		expect(repeat.applied).toBe(false);
	});

	test('shipped and delivered move the order forward, stamping the shipment dates', async () => {
		const provider = fakeProvider();
		const { service, orders, shipments } = setup(makeOrder(), provider);
		unwrapOk(await service.bookKiriminAjaShipment('order-1', {}, admin));

		const at = new Date('2026-12-02T09:00:00.000Z');
		unwrapOk(
			await service.applyShipmentUpdate({
				externalId: 'SX-ABC-1234',
				status: 'shipped',
				awb: 'JNE123',
				at
			})
		);
		expect(orders.get('order-1')).toMatchObject({
			status: 'shipped',
			fulfillmentStatus: 'fulfilled'
		});
		expect(shipments[0]).toMatchObject({ status: 'shipped', shippedAt: at });

		unwrapOk(await service.applyShipmentUpdate({ externalId: 'SX-ABC-1234', status: 'delivered' }));
		expect(orders.get('order-1')?.status).toBe('delivered');
		expect(shipments[0]?.deliveredAt).toBeInstanceOf(Date);
	});

	test('a shipped update from a paid order is accepted without a processing report first', async () => {
		const { service, orders, shipments } = setup(makeOrder());
		shipments.push({
			id: 'ship-1',
			orderId: 'order-1',
			carrier: 'JNE REG',
			trackingNumber: 'SX-ABC-1234',
			status: 'pending',
			provider: 'kiriminaja',
			externalId: 'SX-ABC-1234',
			shippedAt: null,
			deliveredAt: null,
			eventsJson: [],
			createdAt: NOW,
			updatedAt: NOW
		});

		unwrapOk(await service.applyShipmentUpdate({ externalId: 'SX-ABC-1234', status: 'shipped' }));
		expect(orders.get('order-1')).toMatchObject({
			status: 'shipped',
			fulfillmentStatus: 'fulfilled'
		});
	});

	test('problem and returned reports never move the order backwards', async () => {
		const provider = fakeProvider();
		const { service, orders, shipments } = setup(makeOrder(), provider);
		unwrapOk(await service.bookKiriminAjaShipment('order-1', {}, admin));

		unwrapOk(
			await service.applyShipmentUpdate({
				externalId: 'SX-ABC-1234',
				status: 'problem',
				note: 'Address not found'
			})
		);
		expect(shipments[0]?.status).toBe('problem');
		expect(orders.get('order-1')?.status).toBe('processing');

		unwrapOk(await service.applyShipmentUpdate({ externalId: 'SX-ABC-1234', status: 'returned' }));
		expect(shipments[0]?.status).toBe('returned');
		expect(orders.get('order-1')?.status).toBe('processing');
	});

	test('an unknown reference is ignored rather than failing the webhook', async () => {
		const { service } = setup(makeOrder());
		const result = unwrapOk(
			await service.applyShipmentUpdate({ externalId: 'SX-NOPE', status: 'shipped' })
		);
		expect(result).toEqual({ applied: false, orderId: null });
	});
});

describe('booking a pickup', () => {
	test('picks the first open slot, books with the snapshot and records the shipment', async () => {
		const provider = fakeProvider();
		const { service, orders, shipments, events } = setup(makeOrder(), provider);

		const booked = unwrapOk(await service.bookKiriminAjaShipment('order-1', {}, admin));

		expect(provider.requestPickup).toHaveBeenCalledWith(
			expect.objectContaining({
				orderNumber: 'SX-ABC-1234',
				schedule: '2026-12-03 10:00:00',
				itemValue: 225000,
				destination: expect.objectContaining({
					districtId: 1101010,
					subdistrictId: 110102,
					zipcode: '10110'
				})
			})
		);
		expect(booked.pickupNumber).toBe('PU-42');
		expect(shipments[0]).toMatchObject({
			provider: 'kiriminaja',
			status: 'processing',
			carrier: 'JNE REG',
			trackingNumber: 'SX-ABC-1234',
			externalId: 'SX-ABC-1234'
		});
		expect(shipments[0]?.eventsJson).toEqual([
			expect.objectContaining({
				status: 'pickup_requested',
				pickupNumber: 'PU-42',
				schedule: '2026-12-03 10:00:00'
			})
		]);
		expect(orders.get('order-1')).toMatchObject({ status: 'processing', carrier: 'JNE REG' });
		expect(events.map((event) => event.type)).toContain('shipment');
	});

	test('a second booking is refused while one is active', async () => {
		const provider = fakeProvider();
		const { service } = setup(makeOrder(), provider);
		unwrapOk(await service.bookKiriminAjaShipment('order-1', {}, admin));

		const again = await service.bookKiriminAjaShipment('order-1', {}, admin);
		expect(again.ok).toBe(false);
		if (!again.ok)
			expect(again.error).toMatchObject({ status: 409, messageKey: 'shipment_exists' });
		expect(provider.requestPickup).toHaveBeenCalledTimes(1);
	});

	test('orders without a courier snapshot cannot be booked', async () => {
		const provider = fakeProvider();
		const plain = makeOrder({ shippingAddressJson: { recipientName: 'Ada', districtId: 1 } });
		const { service } = setup(plain, provider);

		const result = await service.bookKiriminAjaShipment('order-1', {}, admin);
		expect(result.ok).toBe(false);
		if (!result.ok)
			expect(result.error).toMatchObject({ status: 422, messageKey: 'shipping_snapshot_missing' });
		expect(provider.requestPickup).not.toHaveBeenCalled();
	});

	test('reports not configured when no courier integration is wired', async () => {
		const { service } = setup(makeOrder(), undefined);
		const result = await service.bookKiriminAjaShipment('order-1', {}, admin);
		expect(result.ok).toBe(false);
		if (!result.ok)
			expect(result.error).toMatchObject({ status: 409, messageKey: 'shipping_not_configured' });
	});

	test('admins only', async () => {
		const { service } = setup(makeOrder(), fakeProvider());
		const result = await service.bookKiriminAjaShipment('order-1', {}, ada);
		expect(result.ok).toBe(false);
	});
});

describe('cancelling a pickup', () => {
	test('needs an AWB before the courier can cancel', async () => {
		const provider = fakeProvider();
		const { service } = setup(makeOrder(), provider);
		unwrapOk(await service.bookKiriminAjaShipment('order-1', {}, admin));

		const result = await service.cancelKiriminAjaShipment(
			'order-1',
			'Customer changed mind',
			admin
		);
		expect(result.ok).toBe(false);
		if (!result.ok)
			expect(result.error).toMatchObject({ status: 409, messageKey: 'shipment_awb_pending' });
		expect(provider.cancel).not.toHaveBeenCalled();
	});

	test('cancels with the courier once the AWB is known', async () => {
		const provider = fakeProvider();
		const { service, shipments } = setup(makeOrder(), provider);
		unwrapOk(await service.bookKiriminAjaShipment('order-1', {}, admin));
		unwrapOk(
			await service.applyShipmentUpdate({
				externalId: 'SX-ABC-1234',
				status: 'processing',
				awb: 'JNE123'
			})
		);

		unwrapOk(await service.cancelKiriminAjaShipment('order-1', 'Customer changed mind', admin));

		expect(provider.cancel).toHaveBeenCalledWith('JNE123', 'Customer changed mind');
		expect(shipments[0]?.status).toBe('cancelled');
	});
});

describe('tracking', () => {
	test('queries the courier for the owner of an order with an active shipment', async () => {
		const provider = fakeProvider();
		const { service } = setup(makeOrder(), provider);
		unwrapOk(await service.bookKiriminAjaShipment('order-1', {}, admin));

		const tracking = unwrapOk(await service.getMyTracking('SX-ABC-1234', ada));

		expect(provider.track).toHaveBeenCalledWith('SX-ABC-1234');
		expect(tracking).toMatchObject({
			live: true,
			awb: 'JNE123',
			courier: 'JNE',
			status: 'Shipped to Bandung'
		});
		expect(tracking.histories).toHaveLength(1);
	});

	test('falls back to stored shipments when the courier call fails', async () => {
		const provider = fakeProvider({
			track: vi.fn(async () => {
				throw new Error('courier down');
			})
		});
		const { service } = setup(makeOrder(), provider);
		unwrapOk(await service.bookKiriminAjaShipment('order-1', {}, admin));

		const tracking = unwrapOk(await service.getMyTracking('SX-ABC-1234', ada));
		expect(tracking.live).toBe(false);
		expect(tracking.shipments).toHaveLength(1);
	});

	test('other customers cannot see the order', async () => {
		const { service } = setup(makeOrder(), fakeProvider());
		const result = await service.getMyTracking('SX-ABC-1234', createForbiddenActor('user-bob'));
		expect(result.ok).toBe(false);
	});
});

describe('manual shipments', () => {
	test('a packed shipment keeps a processing order processing', async () => {
		const { service, orders, shipments } = setup(makeOrder({ status: 'processing' }));

		const created = unwrapOk(
			await service.createShipment(
				'order-1',
				{ carrier: 'Kurir Toko', status: 'processing' },
				admin
			)
		);

		expect(created.order.status).toBe('processing');
		expect(orders.get('order-1')).toMatchObject({ status: 'processing' });
		expect(shipments[0]).toMatchObject({
			provider: 'manual',
			status: 'processing',
			trackingNumber: '',
			shippedAt: null
		});
		expect(readShipmentEvents(shipments[0]!.eventsJson)).toEqual([
			expect.objectContaining({ status: 'processing', code: null })
		]);
	});

	test('in transit, out for delivery and delivered move the order to delivered and record each step', async () => {
		const { service, orders, shipments, events } = setup(makeOrder({ status: 'processing' }));
		unwrapOk(
			await service.createShipment(
				'order-1',
				{ carrier: 'Kurir Toko', trackingNumber: 'TK-1', status: 'processing' },
				admin
			)
		);
		const shipmentId = shipments[0]!.id;
		const at = new Date('2026-12-02T09:00:00.000Z');

		unwrapOk(
			await service.updateManualShipment(
				'order-1',
				shipmentId,
				{ status: 'in_transit', at, location: 'Gudang Bandung' },
				admin
			)
		);
		expect(shipments[0]).toMatchObject({ status: 'in_transit', shippedAt: at });
		expect(orders.get('order-1')).toMatchObject({
			status: 'shipped',
			fulfillmentStatus: 'fulfilled'
		});

		unwrapOk(
			await service.updateManualShipment(
				'order-1',
				shipmentId,
				{ status: 'out_for_delivery' },
				admin
			)
		);
		unwrapOk(
			await service.updateManualShipment(
				'order-1',
				shipmentId,
				{ status: 'delivered', note: 'Diterima satpam' },
				admin
			)
		);

		expect(orders.get('order-1')).toMatchObject({ status: 'delivered' });
		expect(shipments[0]).toMatchObject({ status: 'delivered', shippedAt: at });
		expect(shipments[0]?.deliveredAt).toBeInstanceOf(Date);
		expect(readShipmentEvents(shipments[0]!.eventsJson).map((entry) => entry.status)).toEqual([
			'processing',
			'in_transit',
			'out_for_delivery',
			'delivered'
		]);
		expect(readShipmentEvents(shipments[0]!.eventsJson)[1]).toMatchObject({
			location: 'Gudang Bandung'
		});
		expect(
			events.some((event) => event.message === 'Shipment update: delivered (Diterima satpam)')
		).toBe(true);
	});

	test('courier shipments cannot be updated by hand', async () => {
		const provider = fakeProvider();
		const { service, shipments } = setup(makeOrder(), provider);
		unwrapOk(await service.bookKiriminAjaShipment('order-1', {}, admin));

		const result = await service.updateManualShipment(
			'order-1',
			shipments[0]!.id,
			{ status: 'delivered' },
			admin
		);
		expect(result.ok).toBe(false);
		if (!result.ok)
			expect(result.error).toMatchObject({ status: 409, messageKey: 'shipment_not_manual' });
		expect(shipments[0]?.status).toBe('processing');
	});

	test('a shipment in a final status takes no more updates', async () => {
		const { service, shipments } = setup(makeOrder({ status: 'processing' }));
		unwrapOk(
			await service.createShipment(
				'order-1',
				{ carrier: 'Kurir Toko', status: 'processing' },
				admin
			)
		);
		const shipmentId = shipments[0]!.id;
		unwrapOk(
			await service.updateManualShipment('order-1', shipmentId, { status: 'delivered' }, admin)
		);

		const result = await service.updateManualShipment(
			'order-1',
			shipmentId,
			{ status: 'in_transit' },
			admin
		);
		expect(result.ok).toBe(false);
		if (!result.ok)
			expect(result.error).toMatchObject({ status: 409, messageKey: 'shipment_final' });
		expect(shipments[0]?.status).toBe('delivered');
	});

	test('getMyTracking returns the manual history of the newest manual shipment', async () => {
		const { service, shipments } = setup(makeOrder({ status: 'processing' }));
		unwrapOk(
			await service.createShipment(
				'order-1',
				{ carrier: 'Kurir Toko', trackingNumber: 'TK-9', status: 'processing' },
				admin
			)
		);
		unwrapOk(
			await service.updateManualShipment(
				'order-1',
				shipments[0]!.id,
				{ status: 'in_transit', location: 'Bandung hub', note: 'Dibawa motor' },
				admin
			)
		);

		const tracking = unwrapOk(await service.getMyTracking('SX-ABC-1234', ada));

		expect(tracking).toMatchObject({
			live: false,
			awb: 'TK-9',
			courier: 'Kurir Toko',
			status: 'in_transit'
		});
		expect(tracking.histories).toEqual([
			expect.objectContaining({ status: 'processing', code: null }),
			expect.objectContaining({
				status: 'in_transit',
				code: null,
				location: 'Bandung hub',
				note: 'Dibawa motor'
			})
		]);
	});
});

function unwrapOk<T>(result: { ok: true; value: T } | { ok: false; error: unknown }): T {
	if (!result.ok) throw result.error;
	return result.value;
}
