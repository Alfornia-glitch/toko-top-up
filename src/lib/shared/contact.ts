/**
 * Store contact details a superadmin edits at `/admin/super/settings`. Pure and dependency-free so
 * the server (write validation, site settings), the SPA and the tests share one definition. Stored
 * under the `contact` key of the site settings. An empty field means "hidden" on the storefront.
 */

/** Key of the contact row in the site settings table. */
export const CONTACT_SETTING_KEY = 'contact';

export interface StoreContact {
	address1: string;
	address2: string;
	phone: string;
	email: string;
}

export const CONTACT_LIMITS = {
	address: 120,
	phone: 32,
	email: 254
} as const;

/** Built-in contact details, used until a superadmin saves their own. */
export const DEFAULT_STORE_CONTACT: StoreContact = {
	address1: 'Shop 009A, Level 4, Block A',
	address2: 'Demo Park, Ottawa',
	phone: '+1-613-598-6981',
	email: 'shopix@gmail.com'
};

/** Digits, spaces and the usual phone separators (`+ - ( ) .`). */
export const CONTACT_PHONE_PATTERN = /^[\d +\-().]+$/;
const CONTACT_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** A phone number is empty (hidden) or uses only phone characters and contains a digit. */
export function isContactPhone(value: string): boolean {
	return value === '' || (CONTACT_PHONE_PATTERN.test(value) && /\d/.test(value));
}

/** An email is empty (hidden) or looks like `name@host.tld`. */
export function isContactEmail(value: string): boolean {
	return value === '' || CONTACT_EMAIL_PATTERN.test(value);
}

/** Collapses control characters, trims and caps the length; non-strings yield null. */
function cleanText(value: unknown, max: number): string | null {
	if (typeof value !== 'string') return null;
	return value
		.replace(/[\u0000-\u001f\u007f]/g, ' ')
		.trim()
		.slice(0, max)
		.trim();
}

/**
 * Cleans a stored or submitted contact. Missing, non-string or invalid fields keep the matching
 * fallback value; an empty string is kept as-is because it means the line is hidden.
 */
export function sanitizeContact(value: unknown, fallback: StoreContact): StoreContact {
	const source =
		typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};

	const address1 = cleanText(source.address1, CONTACT_LIMITS.address);
	const address2 = cleanText(source.address2, CONTACT_LIMITS.address);
	const phone = cleanText(source.phone, CONTACT_LIMITS.phone);
	const email = cleanText(source.email, CONTACT_LIMITS.email);

	return {
		address1: address1 ?? fallback.address1,
		address2: address2 ?? fallback.address2,
		phone: phone !== null && isContactPhone(phone) ? phone : fallback.phone,
		email: email !== null && isContactEmail(email) ? email : fallback.email
	};
}
