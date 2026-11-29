import { UnprocessableError } from './errors.ts';

/**
 * The account-details form model: the inputs a buyer fills in for a product (top-up user ID,
 * zone, and so on). Owned by no module, so catalog (form templates), storefront and checkout
 * can share one definition. Pure functions only.
 */

export const ACCOUNT_FIELD_TYPES = [
	'text',
	'number',
	'email',
	'tel',
	'select',
	'textarea'
] as const;
export type AccountFieldType = (typeof ACCOUNT_FIELD_TYPES)[number];

/** One input on an account details form (configured by admins). */
export interface AccountFormField {
	id: string;
	label: string;
	type: AccountFieldType;
	required: boolean;
	placeholder: string;
	helpText: string;
	/** Choices for `select` fields; empty otherwise. */
	options: string[];
}

export const ACCOUNT_FORM_MAX_FIELDS = 20;

/** Most alternative forms one product can offer the buyer. */
export const PRODUCT_FORMS_MAX = 5;

/** One submitted account detail, as stored on an order: id, label and the buyer's value. */
export interface AccountDetail {
	id: string;
	label: string;
	value: string;
}

function isAccountFieldType(value: unknown): value is AccountFieldType {
	return ACCOUNT_FIELD_TYPES.some((type) => type === value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function text(value: unknown, max: number): string {
	return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

/** Turns a label into a stable field id (`User ID` -> `user_id`). */
export function accountFieldId(label: string): string {
	return label
		.toLowerCase()
		.normalize('NFKD')
		.replace(/[^a-z0-9]+/g, '_')
		.replace(/^_+|_+$/g, '')
		.slice(0, 40);
}

/**
 * Keeps only well-formed account form fields: a label is required, ids are
 * unique `[a-z0-9_]` slugs (derived from the label when missing), and a
 * `select` without options falls back to `text`.
 */
export function sanitizeAccountForm(value: unknown): AccountFormField[] {
	if (!Array.isArray(value)) return [];

	const fields: AccountFormField[] = [];
	const seen = new Set<string>();

	for (const entry of value) {
		if (!isRecord(entry) || fields.length >= ACCOUNT_FORM_MAX_FIELDS) continue;

		const label = text(entry.label, 80);
		if (!label) continue;

		const rawId = text(entry.id, 40);
		const id = /^[a-z0-9_]+$/.test(rawId) ? rawId : accountFieldId(rawId || label);
		if (!id || seen.has(id)) continue;

		const options = Array.isArray(entry.options)
			? [...new Set(entry.options.map((option) => text(option, 80)).filter(Boolean))].slice(0, 50)
			: [];
		let type: AccountFieldType = isAccountFieldType(entry.type) ? entry.type : 'text';
		if (type === 'select' && options.length === 0) type = 'text';

		seen.add(id);
		fields.push({
			id,
			label,
			type,
			required: entry.required === true,
			placeholder: text(entry.placeholder, 120),
			helpText: text(entry.helpText, 200),
			options: type === 'select' ? options : []
		});
	}

	return fields;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^\+?[\d\s().-]{4,30}$/;
const NUMBER = /^-?\d+(\.\d+)?$/;

function invalid(field: AccountFormField): never {
	throw new UnprocessableError(`Invalid value for ${field.label}`, {
		messageKey: 'account_detail_invalid',
		params: { field: field.label }
	});
}

/**
 * Checks submitted values against the configured form and returns the
 * snapshot to store on the order, in form order. Unknown keys are dropped and
 * empty optional fields are left out.
 */
export function validateAccountDetails(
	fields: AccountFormField[],
	values: Record<string, string> | null | undefined
): AccountDetail[] {
	const details: AccountDetail[] = [];

	for (const field of fields) {
		const raw = values?.[field.id];
		const value = typeof raw === 'string' ? raw.trim() : '';

		if (!value) {
			if (field.required) {
				throw new UnprocessableError(`${field.label} is required`, {
					messageKey: 'account_detail_required',
					params: { field: field.label }
				});
			}
			continue;
		}

		if (value.length > (field.type === 'textarea' ? 1000 : 200)) invalid(field);
		if (field.type === 'email' && !EMAIL.test(value)) invalid(field);
		if (field.type === 'tel' && !PHONE.test(value)) invalid(field);
		if (field.type === 'number' && !NUMBER.test(value)) invalid(field);
		if (field.type === 'select' && !field.options.includes(value)) invalid(field);

		details.push({ id: field.id, label: field.label, value });
	}

	return details;
}
