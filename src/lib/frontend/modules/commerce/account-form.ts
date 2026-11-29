import { m } from '#lib/paraglide/messages.js';
import type {
	AccountDetail,
	AccountFormField,
	CartProductForms,
	PublicProductForm
} from './models.ts';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^\+?[\d\s().-]{4,30}$/;
const NUMBER = /^-?\d+(\.\d+)?$/;

/** One entry of the `forms` array POST /api/checkout expects: the buyer's chosen form for a product. */
export interface CheckoutFormEntry {
	productId: string;
	productFormId: string;
	values: Record<string, string>;
}

/** One product's account details on an order, as shown on the order pages. */
export interface AccountDetailGroup {
	/** Form name (`Login via Google`); null for legacy snapshots that had no form. */
	name: string | null;
	productName: string | null;
	details: AccountDetail[];
}

/**
 * Client-side mirror of the server's account details check, so buyers see
 * errors per field before reaching payment. Returns errors keyed by field id.
 */
export function validateAccountForm(
	fields: AccountFormField[],
	values: Record<string, string>
): Record<string, string> {
	const errors: Record<string, string> = {};

	for (const field of fields) {
		const value = (values[field.id] ?? '').trim();

		if (!value) {
			if (field.required) errors[field.id] = m.checkout_account_field_required();
			continue;
		}

		const tooLong = value.length > (field.type === 'textarea' ? 1000 : 200);
		const invalid =
			tooLong ||
			(field.type === 'email' && !EMAIL.test(value)) ||
			(field.type === 'tel' && !PHONE.test(value)) ||
			(field.type === 'number' && !NUMBER.test(value)) ||
			(field.type === 'select' && !field.options.includes(value));

		if (invalid) errors[field.id] = m.checkout_account_field_invalid();
	}

	return errors;
}

/** Whether the stored values pass one form (used to guard the payment step). */
export function isAccountFormComplete(
	fields: AccountFormField[],
	values: Record<string, string>
): boolean {
	return Object.keys(validateAccountForm(fields, values)).length === 0;
}

/** Trimmed, non-empty values for the configured fields only. */
export function accountFormPayload(
	fields: AccountFormField[],
	values: Record<string, string>
): Record<string, string> {
	const payload: Record<string, string> = {};
	for (const field of fields) {
		const value = (values[field.id] ?? '').trim();
		if (value) payload[field.id] = value;
	}
	return payload;
}

/** The form the default choice points at: the `isDefault` form, else the first one. */
export function defaultProductForm(forms: PublicProductForm[]): PublicProductForm | null {
	return forms.find((form) => form.isDefault) ?? forms[0] ?? null;
}

/**
 * The form the buyer has selected for a cart product. A missing or stale choice (the form was
 * removed since it was picked) falls back to the default form.
 */
export function selectedProductForm(
	group: Pick<CartProductForms, 'productId' | 'forms'>,
	chosen: Record<string, string>
): PublicProductForm | null {
	const picked = group.forms.find((form) => form.id === chosen[group.productId]);
	return picked ?? defaultProductForm(group.forms);
}

/** Whether every cart product's selected form has valid values. */
export function isCheckoutFormsComplete(
	groups: CartProductForms[],
	chosen: Record<string, string>,
	values: Record<string, Record<string, string>>
): boolean {
	return groups.every((group) => {
		const form = selectedProductForm(group, chosen);
		return form !== null && isAccountFormComplete(form.fields, values[form.id] ?? {});
	});
}

/** DOM id of one account input. Pages pass their own prefix so ids stay unique per page. */
export function accountInputId(idPrefix: string, formId: string, fieldId: string): string {
	return `${idPrefix}-${formId}-${fieldId}`;
}

/**
 * Field errors of every cart product's selected form, keyed by product id then field id.
 * Products whose form is valid map to an empty object.
 */
export function accountErrorsByProduct(
	groups: CartProductForms[],
	chosen: Record<string, string>,
	values: Record<string, Record<string, string>>
): Record<string, Record<string, string>> {
	return Object.fromEntries(
		groups.map((group) => {
			const form = selectedProductForm(group, chosen);
			const errors = form ? validateAccountForm(form.fields, values[form.id] ?? {}) : {};
			return [group.productId, errors];
		})
	);
}

/** Moves focus to the first field marked invalid (`data-invalid`) inside `scope`. */
export function focusFirstInvalidField(scope: ParentNode = document): void {
	scope.querySelector<HTMLElement>('[data-invalid] :is(input, textarea, button)')?.focus();
}

/** The `forms` payload for POST /api/checkout: one entry per cart product, using the selected form. */
export function buildCheckoutForms(
	groups: CartProductForms[],
	chosen: Record<string, string>,
	values: Record<string, Record<string, string>>
): CheckoutFormEntry[] {
	return groups.flatMap((group) => {
		const form = selectedProductForm(group, chosen);
		if (!form) return [];
		return [
			{
				productId: group.productId,
				productFormId: form.id,
				values: accountFormPayload(form.fields, values[form.id] ?? {})
			}
		];
	});
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readDetails(value: unknown): AccountDetail[] {
	if (!Array.isArray(value)) return [];
	return value.flatMap((entry: unknown) => {
		if (!isRecord(entry)) return [];
		const { id, label, value: detail } = entry;
		return typeof label === 'string' && typeof detail === 'string'
			? [{ id: typeof id === 'string' ? id : label, label, value: detail }]
			: [];
	});
}

function readGroup(entry: unknown): AccountDetailGroup[] {
	if (!isRecord(entry)) return [];
	return [
		{
			name: typeof entry.name === 'string' ? entry.name : null,
			productName: typeof entry.productName === 'string' ? entry.productName : null,
			details: readDetails(entry.details)
		}
	];
}

/** Reads an account snapshot object: v2 (`forms`) or legacy (`accountDetails` array). */
function readSnapshot(record: Record<string, unknown>): AccountDetailGroup[] | null {
	if (record.type !== 'account') return null;
	if (Array.isArray(record.forms)) return record.forms.flatMap(readGroup);
	if (Array.isArray(record.accountDetails)) {
		return [{ name: null, productName: null, details: readDetails(record.accountDetails) }];
	}
	return null;
}

/** Parses a stored JSON object (or passes an object through); null for anything else. */
function parseRecord(value: unknown): Record<string, unknown> | null {
	let source = value;
	if (typeof source === 'string') {
		try {
			source = JSON.parse(source);
		} catch {
			return null;
		}
	}
	return isRecord(source) ? source : null;
}

/**
 * Reads the account details an order stores. Accepts:
 * - the v2 top-level snapshot `{ type: 'account', version: 2, forms: [...] }` (top-up orders),
 * - the v2 snapshot under an `accountDetails` key beside a regular address,
 * - the legacy `{ type: 'account', accountDetails: [...] }` (one group without a name).
 * Returns `null` for a regular address without account details. Accepts a JSON string too.
 */
export function readAccountDetails(value: unknown): AccountDetailGroup[] | null {
	const source = parseRecord(value);
	if (!source) return null;

	const groups =
		readSnapshot(source) ??
		(isRecord(source.accountDetails) ? readSnapshot(source.accountDetails) : null);
	// A top-up order for products without forms stores an empty snapshot: nothing to show.
	return groups?.length ? groups : null;
}

/** Whether an order's destination is only account details (a top-up order, with no delivery address). */
export function isAccountOnlyDestination(value: unknown): boolean {
	return parseRecord(value)?.type === 'account';
}
