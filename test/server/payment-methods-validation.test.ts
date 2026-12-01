import { describe, expect, it } from 'vitest';
import { paymentMethodsWriteSchema } from '#lib/server/http/admin-validation.ts';

describe('paymentMethodsWriteSchema', () => {
	it('accepts partial updates, including a single sub-option', () => {
		expect(paymentMethodsWriteSchema.safeParse({}).success).toBe(true);
		expect(paymentMethodsWriteSchema.safeParse({ qris: { enabled: false } }).success).toBe(true);
		expect(
			paymentMethodsWriteSchema.safeParse({ manual: { options: { cash: false } } }).success
		).toBe(true);
	});

	it('rejects unknown method ids and sub-options', () => {
		expect(paymentMethodsWriteSchema.safeParse({ bitcoin: { enabled: true } }).success).toBe(false);
		expect(
			paymentMethodsWriteSchema.safeParse({ manual: { options: { crypto: true } } }).success
		).toBe(false);
		expect(paymentMethodsWriteSchema.safeParse({ manual: { extra: true } }).success).toBe(false);
	});

	it('rejects non-boolean flags', () => {
		expect(paymentMethodsWriteSchema.safeParse({ qris: { enabled: 'no' } }).success).toBe(false);
		expect(paymentMethodsWriteSchema.safeParse({ ipaymu: { enabled: 1 } }).success).toBe(false);
	});
});
