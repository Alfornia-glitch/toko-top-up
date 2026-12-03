/**
 * Checkout payment methods a superadmin can show or hide. Pure and dependency-free so the
 * checkout service, the payments guard, the admin route and the buyer pages share one rule.
 *
 * The setting lives in the site settings table under `PAYMENT_METHODS_SETTING_KEY`. A missing row,
 * or a missing key inside it, means enabled, so an untouched store behaves as it always did.
 */

export const PAYMENT_METHOD_IDS = ['manual', 'qris', 'ipaymu'] as const;
export type PaymentMethodId = (typeof PAYMENT_METHOD_IDS)[number];

/** Offline sub-options of `manual`, each with its own toggle. */
export const MANUAL_PAYMENT_OPTION_IDS = ['cash', 'bank_transfer', 'other'] as const;
export type ManualPaymentOptionId = (typeof MANUAL_PAYMENT_OPTION_IDS)[number];

export const PAYMENT_METHODS_SETTING_KEY = 'paymentMethods';

export interface PaymentMethodsSettings {
	manual: { enabled: boolean; options: Record<ManualPaymentOptionId, boolean> };
	qris: { enabled: boolean };
	ipaymu: { enabled: boolean };
}

/** What the buyer may pick: the enabled methods (in display order) and the enabled manual options. */
export interface PaymentOffers {
	methods: PaymentMethodId[];
	/** Empty unless `manual` is offered. */
	manualOptions: ManualPaymentOptionId[];
}

/** Provider availability that enabling a method cannot change (iPaymu needs credentials and IDR). */
export interface PaymentAvailability {
	ipaymu: boolean;
}

export function defaultPaymentMethods(): PaymentMethodsSettings {
	return {
		manual: {
			enabled: true,
			options: { cash: true, bank_transfer: true, other: true }
		},
		qris: { enabled: true },
		ipaymu: { enabled: true }
	};
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Layers a stored value over the defaults. Unknown ids and keys are dropped, and anything that is
 * not a boolean keeps its default, so a malformed row can never hide every method by accident.
 */
export function sanitizePaymentMethods(value: unknown): PaymentMethodsSettings {
	const settings = defaultPaymentMethods();
	if (!isRecord(value)) return settings;

	const manual = value.manual;
	if (isRecord(manual)) {
		if (typeof manual.enabled === 'boolean') settings.manual.enabled = manual.enabled;
		if (isRecord(manual.options)) {
			for (const id of MANUAL_PAYMENT_OPTION_IDS) {
				const flag = manual.options[id];
				if (typeof flag === 'boolean') settings.manual.options[id] = flag;
			}
		}
	}

	for (const id of ['qris', 'ipaymu'] as const) {
		const entry = value[id];
		if (isRecord(entry) && typeof entry.enabled === 'boolean') {
			settings[id].enabled = entry.enabled;
		}
	}

	return settings;
}

/**
 * The buyer-facing rule. A method is offered when it is enabled and available:
 *
 * - `manual`: enabled, and at least one of its sub-options is enabled (only those are offered);
 * - `qris`: enabled (the QR image is not checked, so a missing image shows the buyer a fallback);
 * - `ipaymu`: enabled and the gateway can take the store's currency.
 */
export function resolvePaymentOffers(
	settings: PaymentMethodsSettings,
	availability: PaymentAvailability
): PaymentOffers {
	const manualOptions = MANUAL_PAYMENT_OPTION_IDS.filter((id) => settings.manual.options[id]);
	const methods: PaymentMethodId[] = [];

	if (settings.manual.enabled && manualOptions.length > 0) methods.push('manual');
	if (settings.qris.enabled) methods.push('qris');
	if (settings.ipaymu.enabled && availability.ipaymu) methods.push('ipaymu');

	return {
		methods,
		manualOptions: methods.includes('manual') ? manualOptions : []
	};
}

/** A partial update from the superadmin: only the flags it sends change. */
export interface PaymentMethodsPatch {
	manual?: {
		enabled?: boolean | undefined;
		options?: Partial<Record<ManualPaymentOptionId, boolean>> | undefined;
	};
	qris?: { enabled?: boolean | undefined };
	ipaymu?: { enabled?: boolean | undefined };
}

/** Applies a partial update over the current settings, then re-sanitises the result. */
export function mergePaymentMethods(
	current: PaymentMethodsSettings,
	patch: PaymentMethodsPatch
): PaymentMethodsSettings {
	return sanitizePaymentMethods({
		manual: {
			enabled: patch.manual?.enabled ?? current.manual.enabled,
			options: { ...current.manual.options, ...patch.manual?.options }
		},
		qris: { enabled: patch.qris?.enabled ?? current.qris.enabled },
		ipaymu: { enabled: patch.ipaymu?.enabled ?? current.ipaymu.enabled }
	});
}
