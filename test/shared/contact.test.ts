import { describe, expect, it } from 'vitest';
import {
	CONTACT_LIMITS,
	DEFAULT_STORE_CONTACT,
	isContactEmail,
	isContactPhone,
	sanitizeContact
} from '#shared/contact.ts';
import { resolveSiteSettings } from '#modules/storefront/index.ts';

describe('sanitizeContact', () => {
	it('returns the fallback for anything that is not an object', () => {
		for (const value of [undefined, null, 'contact', 42, [], true]) {
			expect(sanitizeContact(value, DEFAULT_STORE_CONTACT)).toEqual(DEFAULT_STORE_CONTACT);
		}
	});

	it('keeps valid values and trims them', () => {
		const contact = sanitizeContact(
			{
				address1: '  Jl. Merdeka 1  ',
				address2: 'Jakarta',
				phone: ' +62 (21) 555-0101 ',
				email: ' toko@example.com '
			},
			DEFAULT_STORE_CONTACT
		);

		expect(contact).toEqual({
			address1: 'Jl. Merdeka 1',
			address2: 'Jakarta',
			phone: '+62 (21) 555-0101',
			email: 'toko@example.com'
		});
	});

	it('keeps empty strings, which hide the line on the storefront', () => {
		const contact = sanitizeContact(
			{ address1: '', address2: '', phone: '', email: '' },
			DEFAULT_STORE_CONTACT
		);

		expect(contact).toEqual({ address1: '', address2: '', phone: '', email: '' });
	});

	it('fills missing fields from the fallback', () => {
		const contact = sanitizeContact({ email: 'a@b.co' }, DEFAULT_STORE_CONTACT);

		expect(contact.address1).toBe(DEFAULT_STORE_CONTACT.address1);
		expect(contact.phone).toBe(DEFAULT_STORE_CONTACT.phone);
		expect(contact.email).toBe('a@b.co');
	});

	it('replaces an invalid email or phone with the fallback field', () => {
		const contact = sanitizeContact(
			{ address1: 'Toko', address2: '', phone: 'call me!', email: 'not-an-email' },
			DEFAULT_STORE_CONTACT
		);

		expect(contact.phone).toBe(DEFAULT_STORE_CONTACT.phone);
		expect(contact.email).toBe(DEFAULT_STORE_CONTACT.email);
		expect(contact.address1).toBe('Toko');
		expect(contact.address2).toBe('');
	});

	it('strips control characters and caps the length of each field', () => {
		const contact = sanitizeContact(
			{ address1: `Baris\u0000satu\n${'x'.repeat(300)}`, address2: '', phone: '', email: '' },
			DEFAULT_STORE_CONTACT
		);

		expect(contact.address1).toMatch(/^Baris satu x+$/);
		expect(contact.address1.length).toBeLessThanOrEqual(CONTACT_LIMITS.address);
		expect(contact.address1).not.toMatch(/[\u0000-\u001f]/);
	});

	it('treats a phone or email that is only control characters or spaces as cleared (hidden)', () => {
		const contact = sanitizeContact({ phone: '\n\t', email: '\u0000' }, DEFAULT_STORE_CONTACT);

		expect(contact.phone).toBe('');
		expect(contact.email).toBe('');
	});

	it('is what the storefront reads from the stored contact row', () => {
		const settings = resolveSiteSettings([
			{ key: 'contact', valueJson: { address1: 'Gudang', phone: '0812-3456', email: '' } }
		]);

		expect(settings.contact).toEqual({
			address1: 'Gudang',
			address2: DEFAULT_STORE_CONTACT.address2,
			phone: '0812-3456',
			email: ''
		});
	});

	it('falls back to the defaults when the stored contact row is junk', () => {
		const settings = resolveSiteSettings([{ key: 'contact', valueJson: 'junk' }]);

		expect(settings.contact).toEqual(DEFAULT_STORE_CONTACT);
	});
});

describe('contact field checks', () => {
	it('accepts empty or phone-like values only', () => {
		for (const value of ['', '+1-613-598-6981', '(021) 555.0101', '0812 3456']) {
			expect(isContactPhone(value)).toBe(true);
		}
		for (const value of ['abc', '+', '---', '0812#1', '12;34']) {
			expect(isContactPhone(value)).toBe(false);
		}
	});

	it('accepts empty or name@host.tld emails only', () => {
		expect(isContactEmail('')).toBe(true);
		expect(isContactEmail('shop@example.co.id')).toBe(true);
		expect(isContactEmail('shop@example')).toBe(false);
		expect(isContactEmail('shop example@x.io')).toBe(false);
	});
});
