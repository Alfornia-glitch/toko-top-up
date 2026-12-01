import { describe, expect, it } from 'vitest';
import {
	defaultPaymentMethods,
	mergePaymentMethods,
	resolvePaymentOffers,
	sanitizePaymentMethods,
	type PaymentMethodsSettings
} from '#shared/payment-methods.ts';
import { resolveSiteSettings } from '#modules/storefront/domain/site-settings.ts';

const ON = { ipaymu: true };
const OFF = { ipaymu: false };

describe('payment methods setting', () => {
	it('defaults to everything enabled, so a missing row changes nothing', () => {
		expect(sanitizePaymentMethods(undefined)).toEqual(defaultPaymentMethods());
		expect(resolvePaymentOffers(sanitizePaymentMethods(undefined), ON)).toEqual({
			methods: ['manual', 'qris', 'ipaymu'],
			manualOptions: ['cash', 'bank_transfer', 'other']
		});
	});

	it('keeps explicit booleans and fills missing keys with enabled', () => {
		const settings = sanitizePaymentMethods({
			qris: { enabled: false },
			manual: { options: { other: false } }
		});
		expect(settings.qris.enabled).toBe(false);
		expect(settings.ipaymu.enabled).toBe(true);
		expect(settings.manual).toEqual({
			enabled: true,
			options: { cash: true, bank_transfer: true, other: false }
		});
	});

	it('drops unknown ids and keys, and ignores non-boolean flags', () => {
		const settings = sanitizePaymentMethods({
			manual: { enabled: 'no', options: { cash: 0, crypto: false } },
			qris: { enabled: false, extra: true },
			bitcoin: { enabled: false },
			ipaymu: 'off'
		});
		expect(settings).toEqual(sanitizePaymentMethods({ qris: { enabled: false } }));
		expect(settings).not.toHaveProperty('bitcoin');
	});

	it('treats non-object values as the defaults', () => {
		for (const value of [null, 'manual', 42, [], { manual: null }]) {
			expect(sanitizePaymentMethods(value)).toEqual(defaultPaymentMethods());
		}
	});

	it('is not part of the public site settings payload', () => {
		const site = resolveSiteSettings([
			{ key: 'paymentMethods', valueJson: { qris: { enabled: false } } }
		]);
		expect(site).not.toHaveProperty('paymentMethods');
	});

	it('merges a partial update over the current settings', () => {
		const current = mergePaymentMethods(defaultPaymentMethods(), {
			manual: { options: { cash: false } }
		});
		const next = mergePaymentMethods(current, { qris: { enabled: false } });
		expect(next).toEqual({
			manual: { enabled: true, options: { cash: false, bank_transfer: true, other: true } },
			qris: { enabled: false },
			ipaymu: { enabled: true }
		});
	});
});

describe('resolvePaymentOffers', () => {
	const with_ = (patch: Partial<PaymentMethodsSettings>): PaymentMethodsSettings => ({
		...defaultPaymentMethods(),
		...patch
	});

	it('offers a method only when it is enabled', () => {
		expect(
			resolvePaymentOffers(
				with_({ manual: { ...defaultPaymentMethods().manual, enabled: false } }),
				ON
			).methods
		).toEqual(['qris', 'ipaymu']);
		expect(resolvePaymentOffers(with_({ qris: { enabled: false } }), ON).methods).toEqual([
			'manual',
			'ipaymu'
		]);
	});

	it('does not offer QRIS based on the QR image or currency: only the toggle counts', () => {
		expect(resolvePaymentOffers(defaultPaymentMethods(), OFF).methods).toEqual(['manual', 'qris']);
	});

	it('offers iPaymu only when it is enabled and the gateway is available', () => {
		expect(resolvePaymentOffers(defaultPaymentMethods(), OFF).methods).not.toContain('ipaymu');
		expect(resolvePaymentOffers(with_({ ipaymu: { enabled: false } }), ON).methods).not.toContain(
			'ipaymu'
		);
	});

	it('offers manual only with at least one enabled sub-option, and lists just those', () => {
		const onlyBank = with_({
			manual: { enabled: true, options: { cash: false, bank_transfer: true, other: false } }
		});
		expect(resolvePaymentOffers(onlyBank, ON)).toEqual({
			methods: ['manual', 'qris', 'ipaymu'],
			manualOptions: ['bank_transfer']
		});

		const noneLeft = with_({
			manual: { enabled: true, options: { cash: false, bank_transfer: false, other: false } }
		});
		expect(resolvePaymentOffers(noneLeft, ON)).toEqual({
			methods: ['qris', 'ipaymu'],
			manualOptions: []
		});
	});

	it('returns nothing when every method is off or unavailable', () => {
		const none = mergePaymentMethods(defaultPaymentMethods(), {
			manual: { enabled: false },
			qris: { enabled: false },
			ipaymu: { enabled: false }
		});
		expect(resolvePaymentOffers(none, ON)).toEqual({ methods: [], manualOptions: [] });
		expect(resolvePaymentOffers(defaultPaymentMethods(), OFF).manualOptions).toHaveLength(3);
		expect(
			resolvePaymentOffers(
				mergePaymentMethods(defaultPaymentMethods(), {
					manual: { enabled: false },
					qris: { enabled: false }
				}),
				OFF
			)
		).toEqual({ methods: [], manualOptions: [] });
	});
});
