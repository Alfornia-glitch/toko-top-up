// @vitest-environment node
import { describe, expect, test } from 'vitest';
import {
	isRateId,
	mapWebhookMethodToStatus,
	parseCost,
	parseRateId,
	rateId
} from '#lib/server/platform/shipping/mapping.ts';
import {
	isBearerAuthorized,
	parseKiriminAjaWebhook
} from '#lib/server/platform/shipping/webhook.ts';

describe('webhook method mapping', () => {
	test.each([
		['processed_packages', 'processing'],
		['shipped_packages', 'shipped'],
		['finished_packages', 'delivered'],
		['returned_packages', 'returned'],
		['return_finished_packages', 'returned'],
		['problem_packages', 'problem'],
		['canceled_packages', 'cancelled']
	])('maps %s to %s', (method, status) => {
		expect(mapWebhookMethodToStatus(method)).toBe(status);
	});

	test('returns null for methods we do not act on', () => {
		expect(mapWebhookMethodToStatus('something_new')).toBeNull();
		expect(mapWebhookMethodToStatus('constructor')).toBeNull();
	});
});

describe('cost and rate ids', () => {
	test('parses provider costs into whole rupiah', () => {
		expect(parseCost('12000')).toBe(12000);
		expect(parseCost(15500.4)).toBe(15500);
		expect(parseCost('Rp 9000')).toBe(9000);
		expect(parseCost('n/a')).toBe(0);
		expect(parseCost(undefined)).toBe(0);
	});

	test('round-trips the storefront rate id', () => {
		const id = rateId('jne', 'REG19');
		expect(id).toBe('kiriminaja:jne:REG19');
		expect(parseRateId(id)).toEqual({ service: 'jne', serviceType: 'REG19' });
		expect(isRateId(id)).toBe(true);
	});

	test('rejects ids this integration did not issue', () => {
		expect(parseRateId('standard')).toBeNull();
		expect(parseRateId('kiriminaja:')).toBeNull();
		expect(parseRateId('kiriminaja:jne')).toBeNull();
		expect(isRateId('express')).toBe(false);
	});
});

describe('webhook payloads', () => {
	test('turns each package row into an update keyed by our order number', () => {
		const parsed = parseKiriminAjaWebhook({
			method: 'shipped_packages',
			data: [
				{
					order_id: 'SX-ABC-1234',
					awb: 'JNE123',
					date: '2026-12-02T09:00:00.000Z',
					shipped_at: '2026-12-02T09:00:00.000Z',
					finished_at: null,
					reason: null
				},
				{ order_id: null, awb: 'NOORDER' }
			]
		});

		expect(parsed).toEqual({
			method: 'shipped_packages',
			updates: [
				{
					orderNumber: 'SX-ABC-1234',
					awb: 'JNE123',
					status: 'shipped',
					at: new Date('2026-12-02T09:00:00.000Z'),
					reason: null
				}
			]
		});
	});

	test('keeps the reason for problem and cancelled packages', () => {
		const parsed = parseKiriminAjaWebhook({
			method: 'problem_packages',
			data: [{ order_id: 'SX-1', reason: 'Address not found' }]
		});

		expect(parsed?.updates).toEqual([
			expect.objectContaining({ status: 'problem', reason: 'Address not found', at: null })
		]);
	});

	test('accepts unknown methods but yields no updates', () => {
		expect(parseKiriminAjaWebhook({ method: 'new_event', data: [{ order_id: 'SX-1' }] })).toEqual({
			method: 'new_event',
			updates: []
		});
	});

	test('rejects bodies that are not webhooks', () => {
		expect(parseKiriminAjaWebhook(null)).toBeNull();
		expect(parseKiriminAjaWebhook('shipped')).toBeNull();
		expect(parseKiriminAjaWebhook({ data: [] })).toBeNull();
	});

	test('compares the bearer header against the API key in constant time', () => {
		expect(isBearerAuthorized('Bearer secret-key', 'secret-key')).toBe(true);
		expect(isBearerAuthorized('Bearer wrong-key', 'secret-key')).toBe(false);
		expect(isBearerAuthorized('secret-key', 'secret-key')).toBe(false);
		expect(isBearerAuthorized(null, 'secret-key')).toBe(false);
		expect(isBearerAuthorized('Bearer secret-key', null)).toBe(false);
	});
});
