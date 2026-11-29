import type { ShippingRate } from '#lib/frontend/modules/commerce/models.ts';

// v2: the account step stores per-form values and per-product choices (v1 stored one flat map).
const STORAGE_KEY = 'shopix.checkout.v2';

interface CheckoutSnapshot {
	addressId: string;
	shippingId: string;
	shippingRate: ShippingRate | null;
	note: string;
	formValues: Record<string, Record<string, string>>;
	chosenForm: Record<string, string>;
}

function readRate(value: unknown): ShippingRate | null {
	if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
	const rate = value as Partial<ShippingRate>;
	if (typeof rate.id !== 'string' || typeof rate.price !== 'number') return null;
	return rate as ShippingRate;
}

function readStringMap(value: unknown): Record<string, string> {
	if (typeof value !== 'object' || value === null || Array.isArray(value)) return {};
	return Object.fromEntries(
		Object.entries(value).filter((entry): entry is [string, string] => typeof entry[1] === 'string')
	);
}

function readFormValues(value: unknown): Record<string, Record<string, string>> {
	if (typeof value !== 'object' || value === null || Array.isArray(value)) return {};
	return Object.fromEntries(
		Object.entries(value).map(([formId, values]) => [formId, readStringMap(values)])
	);
}

function readSnapshot(): CheckoutSnapshot | null {
	if (typeof sessionStorage === 'undefined') return null;

	try {
		const raw = sessionStorage.getItem(STORAGE_KEY);
		if (!raw) return null;
		const parsed = JSON.parse(raw) as Partial<CheckoutSnapshot>;
		return {
			addressId: typeof parsed.addressId === 'string' ? parsed.addressId : '',
			shippingId: typeof parsed.shippingId === 'string' ? parsed.shippingId : '',
			shippingRate: readRate(parsed.shippingRate),
			note: typeof parsed.note === 'string' ? parsed.note : '',
			formValues: readFormValues(parsed.formValues),
			chosenForm: readStringMap(parsed.chosenForm)
		};
	} catch {
		return null;
	}
}

class CheckoutStore {
	addressId = $state('');
	shippingId = $state('');
	/** Live courier rate behind `shippingId` (KiriminAja). Null for the flat shipping methods. */
	shippingRate = $state<ShippingRate | null>(null);
	note = $state('');
	/** Account form values keyed by product form id, so switching forms keeps each one's input. */
	formValues = $state<Record<string, Record<string, string>>>({});
	/** The form the buyer picked for each product, keyed by product id. */
	chosenForm = $state<Record<string, string>>({});

	load(): void {
		const snapshot = readSnapshot();
		if (!snapshot) return;

		this.addressId = snapshot.addressId;
		this.shippingId = snapshot.shippingId;
		this.shippingRate = snapshot.shippingRate;
		this.note = snapshot.note;
		this.formValues = snapshot.formValues;
		this.chosenForm = snapshot.chosenForm;
	}

	persist(): void {
		if (typeof sessionStorage === 'undefined') return;

		try {
			sessionStorage.setItem(
				STORAGE_KEY,
				JSON.stringify({
					addressId: this.addressId,
					shippingId: this.shippingId,
					shippingRate: this.shippingRate,
					note: this.note,
					formValues: this.formValues,
					chosenForm: this.chosenForm
				})
			);
		} catch {
			// Storage can be full or blocked; the in-memory state still works for this page.
		}
	}

	selectAddress(id: string): void {
		this.addressId = id;
		this.persist();
	}

	selectShipping(id: string): void {
		this.shippingId = id;
		if (this.shippingRate?.id !== id) this.shippingRate = null;
		this.persist();
	}

	/** Chooses a live courier rate; its `id` becomes the shipping id sent to checkout. */
	selectRate(rate: ShippingRate): void {
		this.shippingId = rate.id;
		this.shippingRate = { ...rate };
		this.persist();
	}

	/** Stores the values of one account form (by product form id). */
	setFormValues(productFormId: string, values: Record<string, string>): void {
		this.formValues = { ...this.formValues, [productFormId]: { ...values } };
		this.persist();
	}

	/** Records which form the buyer picked for a product. */
	chooseForm(productId: string, productFormId: string): void {
		this.chosenForm = { ...this.chosenForm, [productId]: productFormId };
		this.persist();
	}

	clear(): void {
		this.addressId = '';
		this.shippingId = '';
		this.shippingRate = null;
		this.note = '';
		this.formValues = {};
		this.chosenForm = {};

		if (typeof sessionStorage !== 'undefined') {
			sessionStorage.removeItem(STORAGE_KEY);
		}
	}
}

export const checkout = new CheckoutStore();
