import type { ShippingRate } from '#lib/frontend/modules/commerce/models.ts';

// v2: the account step stores per-form values and per-product choices (v1 stored one flat map).
const STORAGE_KEY = 'shopix.checkout.v2';
// Account forms live in localStorage so every tab and page sees the same values (see `storage` below).
const FORMS_STORAGE_KEY = 'shopix.checkout.forms.v1';

type FormValues = Record<string, Record<string, string>>;
type ChosenForms = Record<string, string>;

interface SessionSnapshot {
	addressId: string;
	shippingId: string;
	shippingRate: ShippingRate | null;
	note: string;
}

interface FormsSnapshot {
	formValues: FormValues;
	chosenForm: ChosenForms;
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

function readFormValues(value: unknown): FormValues {
	if (typeof value !== 'object' || value === null || Array.isArray(value)) return {};
	return Object.fromEntries(
		Object.entries(value).map(([formId, values]) => [formId, readStringMap(values)])
	);
}

function readSession(): SessionSnapshot | null {
	if (typeof sessionStorage === 'undefined') return null;

	try {
		const raw = sessionStorage.getItem(STORAGE_KEY);
		if (!raw) return null;
		const parsed = JSON.parse(raw) as Partial<SessionSnapshot>;
		return {
			addressId: typeof parsed.addressId === 'string' ? parsed.addressId : '',
			shippingId: typeof parsed.shippingId === 'string' ? parsed.shippingId : '',
			shippingRate: readRate(parsed.shippingRate),
			note: typeof parsed.note === 'string' ? parsed.note : ''
		};
	} catch {
		return null;
	}
}

/** The shared account forms. Null when storage is blocked or unreadable (keep what is in memory). */
function readForms(): FormsSnapshot | null {
	try {
		if (typeof localStorage === 'undefined') return null;
		const raw = localStorage.getItem(FORMS_STORAGE_KEY);
		if (!raw) return { formValues: {}, chosenForm: {} };
		const parsed = JSON.parse(raw) as Partial<Record<keyof FormsSnapshot, unknown>>;
		return {
			formValues: readFormValues(parsed.formValues),
			chosenForm: readStringMap(parsed.chosenForm)
		};
	} catch {
		return null;
	}
}

let listeningToStorage = false;

class CheckoutStore {
	addressId = $state('');
	shippingId = $state('');
	/** Live courier rate behind `shippingId` (KiriminAja). Null for the flat shipping methods. */
	shippingRate = $state<ShippingRate | null>(null);
	note = $state('');
	/** Account form values keyed by product form id, so switching forms keeps each one's input. */
	formValues = $state<FormValues>({});
	/** The form the buyer picked for each product, keyed by product id. */
	chosenForm = $state<ChosenForms>({});

	load(): void {
		const session = readSession();
		if (session) {
			this.addressId = session.addressId;
			this.shippingId = session.shippingId;
			this.shippingRate = session.shippingRate;
			this.note = session.note;
		}

		this.applyForms(readForms());

		if (!listeningToStorage && typeof window !== 'undefined') {
			listeningToStorage = true;
			// Another tab changed the account forms (or cleared all storage): follow it.
			window.addEventListener('storage', (event) => {
				if (event.key === null || event.key === FORMS_STORAGE_KEY) {
					this.applyForms(readForms());
				}
			});
		}
	}

	persist(): void {
		this.persistSession();
		this.persistForms();
	}

	selectAddress(id: string): void {
		this.addressId = id;
		this.persistSession();
	}

	selectShipping(id: string): void {
		this.shippingId = id;
		if (this.shippingRate?.id !== id) this.shippingRate = null;
		this.persistSession();
	}

	/** Chooses a live courier rate; its `id` becomes the shipping id sent to checkout. */
	selectRate(rate: ShippingRate): void {
		this.shippingId = rate.id;
		this.shippingRate = { ...rate };
		this.persistSession();
	}

	/** Stores the values of one account form (by product form id). */
	setFormValues(productFormId: string, values: Record<string, string>): void {
		this.formValues = { ...this.formValues, [productFormId]: { ...values } };
		this.persistForms();
	}

	/** Records which form the buyer picked for a product. */
	chooseForm(productId: string, productFormId: string): void {
		this.chosenForm = { ...this.chosenForm, [productId]: productFormId };
		this.persistForms();
	}

	clear(): void {
		this.addressId = '';
		this.shippingId = '';
		this.shippingRate = null;
		this.note = '';
		this.formValues = {};
		this.chosenForm = {};

		try {
			if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem(STORAGE_KEY);
			if (typeof localStorage !== 'undefined') localStorage.removeItem(FORMS_STORAGE_KEY);
		} catch {
			// Storage is blocked; the in-memory state is already cleared.
		}
	}

	private applyForms(forms: FormsSnapshot | null): void {
		if (!forms) return;
		this.formValues = forms.formValues;
		this.chosenForm = forms.chosenForm;
	}

	private persistSession(): void {
		if (typeof sessionStorage === 'undefined') return;

		try {
			sessionStorage.setItem(
				STORAGE_KEY,
				JSON.stringify({
					addressId: this.addressId,
					shippingId: this.shippingId,
					shippingRate: this.shippingRate,
					note: this.note
				})
			);
		} catch {
			// Storage can be full or blocked; the in-memory state still works for this page.
		}
	}

	private persistForms(): void {
		try {
			if (typeof localStorage === 'undefined') return;
			localStorage.setItem(
				FORMS_STORAGE_KEY,
				JSON.stringify({ formValues: this.formValues, chosenForm: this.chosenForm })
			);
		} catch {
			// Storage can be full or blocked; the in-memory state still works for this page.
		}
	}
}

export const checkout = new CheckoutStore();
