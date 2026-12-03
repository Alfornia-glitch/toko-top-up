import { describe, expect, it } from 'vitest';
import { contactWriteSchema } from '#lib/server/http/admin-validation.ts';
import { CONTACT_LIMITS } from '#shared/contact.ts';

const valid = {
	address1: 'Shop 009A, Level 4, Block A',
	address2: 'Demo Park, Ottawa',
	phone: '+1-613-598-6981',
	email: 'shopix@gmail.com'
};

describe('contactWriteSchema', () => {
	it('accepts a full contact', () => {
		expect(contactWriteSchema.safeParse(valid).success).toBe(true);
	});

	it('accepts empty strings, which hide the line on the storefront', () => {
		const parsed = contactWriteSchema.safeParse({
			address1: '',
			address2: '',
			phone: '',
			email: ''
		});
		expect(parsed.success).toBe(true);
	});

	it('rejects unknown keys', () => {
		expect(contactWriteSchema.safeParse({ ...valid, fax: '123' }).success).toBe(false);
	});

	it('requires all four fields to be strings', () => {
		const { email: _email, ...partial } = valid;
		expect(contactWriteSchema.safeParse(partial).success).toBe(false);
		expect(contactWriteSchema.safeParse({ ...valid, phone: 6136 }).success).toBe(false);
		expect(contactWriteSchema.safeParse({ ...valid, address1: null }).success).toBe(false);
	});

	it('enforces the address length limit after trimming', () => {
		const long = 'a'.repeat(CONTACT_LIMITS.address);
		expect(contactWriteSchema.safeParse({ ...valid, address1: long }).success).toBe(true);
		expect(contactWriteSchema.safeParse({ ...valid, address1: `${long}a` }).success).toBe(false);
		expect(contactWriteSchema.safeParse({ ...valid, address2: `  ${long}  ` }).success).toBe(true);
	});

	it('enforces the phone pattern and length', () => {
		const phoneField = (phone: string) => contactWriteSchema.safeParse({ ...valid, phone });
		expect(phoneField('(021) 555-0101').success).toBe(true);
		expect(phoneField('call me').success).toBe(false);
		expect(phoneField('+').success).toBe(false);
		expect(phoneField('1'.repeat(CONTACT_LIMITS.phone + 1)).success).toBe(false);
	});

	it('accepts an empty email and rejects a malformed one', () => {
		const emailField = (email: string) => contactWriteSchema.safeParse({ ...valid, email });
		expect(emailField('').success).toBe(true);
		expect(emailField('toko@example.com').success).toBe(true);
		expect(emailField('toko@').success).toBe(false);
		expect(emailField('toko one@example.com').success).toBe(false);
		expect(emailField(`${'a'.repeat(250)}@x.io`).success).toBe(false);
	});

	it('reports the failing field by name', () => {
		const parsed = contactWriteSchema.safeParse({ ...valid, email: 'nope' });
		expect(parsed.success).toBe(false);
		if (!parsed.success) expect(parsed.error.issues[0]?.path).toEqual(['email']);
	});
});
