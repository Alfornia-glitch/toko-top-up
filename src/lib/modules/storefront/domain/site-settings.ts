import { DEFAULT_THEME, sanitizeTheme, type Theme } from '#shared/theme.ts';
import { DEFAULT_SEO_SETTINGS, sanitizeSeo, type SeoSettings } from '#shared/seo.ts';
import { DEFAULT_STORE_CONTACT, sanitizeContact, type StoreContact } from '#shared/contact.ts';

export {
	ACCOUNT_FIELD_TYPES,
	ACCOUNT_FORM_MAX_FIELDS,
	accountFieldId,
	sanitizeAccountForm
} from '#shared/account-form.ts';
export type { AccountFieldType, AccountFormField } from '#shared/account-form.ts';

export interface SiteShippingMethod {
	id: string;
	label: string;
	description: string;
	price: number;
	minDays: number;
	maxDays: number;
}

export const STOREFRONT_LAYOUTS = ['regular', 'topup'] as const;
export type StorefrontLayout = (typeof STOREFRONT_LAYOUTS)[number];

/** Store name used until a superadmin sets one. */
export const DEFAULT_STORE_NAME = 'Shopix';
export const STORE_NAME_MAX_LENGTH = 80;
/** Logo files are stored in the `store` media folder; the server checks these on save. */
export const STORE_LOGO_FOLDER = 'store';
export const STORE_LOGO_MAX_BYTES = 2 * 1024 * 1024;
export const STORE_LOGO_TYPES = [
	'image/png',
	'image/jpeg',
	'image/webp',
	'image/avif',
	'image/gif'
] as const;

export interface SiteSettings {
	/** Address, phone and email shown in the footer, help and privacy pages; empty hides the line. */
	contact: StoreContact;
	social: { instagram: string; facebook: string; twitter: string };
	downloads: { appStore: string; googlePlay: string };
	shipping: SiteShippingMethod[];
	currency: string;
	storefrontLayout: StorefrontLayout;
	/** Shown in headers, footers, page titles and the admin console. */
	storeName: string;
	/** Public URL of the logo image; null means the built-in mark is shown. */
	logoUrl: string | null;
	/** Colour overrides for the whole site, edited by superadmins at `/admin/super/theme`. */
	theme: Theme;
	/** Search and social-sharing settings, edited by superadmins at `/admin/super/seo`. */
	seo: SeoSettings;
}

const defaultSettings: SiteSettings = {
	contact: DEFAULT_STORE_CONTACT,
	social: { instagram: '', facebook: '', twitter: '' },
	downloads: { appStore: '', googlePlay: '' },
	shipping: [
		{
			id: 'standard',
			label: 'Standard',
			description: 'Get your product in 1 week',
			price: 0,
			minDays: 5,
			maxDays: 7
		},
		{
			id: 'express',
			label: 'Express',
			description: 'Get your product in 0-1 days',
			price: 2000,
			minDays: 0,
			maxDays: 1
		},
		{
			id: 'basic',
			label: 'Basic',
			description: 'Get your product in 3-4 days',
			price: 1000,
			minDays: 3,
			maxDays: 4
		}
	],
	currency: 'IDR',
	storefrontLayout: 'regular',
	storeName: DEFAULT_STORE_NAME,
	logoUrl: null,
	theme: DEFAULT_THEME,
	seo: DEFAULT_SEO_SETTINGS
};

function isStorefrontLayout(value: unknown): value is StorefrontLayout {
	return STOREFRONT_LAYOUTS.some((layout) => layout === value);
}

/** Accepts a non-empty trimmed name up to the length limit; anything else keeps the default. */
export function sanitizeStoreName(value: unknown): string | null {
	if (typeof value !== 'string') return null;
	const name = value.trim().slice(0, STORE_NAME_MAX_LENGTH);
	return name || null;
}

/**
 * Accepts only absolute http(s) URLs, so the logo can never carry a `javascript:` URL. An empty
 * string (how a removed logo is stored, since the settings column cannot hold JSON null) reads as null.
 */
export function sanitizeLogoUrl(value: unknown): string | null | undefined {
	if (value === null) return null;
	if (typeof value !== 'string') return undefined;
	if (value.trim() === '') return null;
	try {
		const url = new URL(value.trim());
		return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : undefined;
	} catch {
		return undefined;
	}
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function mergeRecord<T extends Record<string, unknown>>(base: T, value: unknown): T {
	if (!isRecord(value)) return { ...base };
	return { ...base, ...value };
}

/** Layers stored site settings over the built-in defaults. */
export function resolveSiteSettings(
	rows: Array<{ key: string; valueJson: unknown }>
): SiteSettings {
	const settings: SiteSettings = {
		contact: { ...defaultSettings.contact },
		social: { ...defaultSettings.social },
		downloads: { ...defaultSettings.downloads },
		shipping: defaultSettings.shipping.map((method) => ({ ...method })),
		currency: defaultSettings.currency,
		storefrontLayout: defaultSettings.storefrontLayout,
		storeName: defaultSettings.storeName,
		logoUrl: defaultSettings.logoUrl,
		theme: defaultSettings.theme,
		seo: sanitizeSeo(undefined)
	};

	for (const row of rows) {
		const key = String(row.key);
		const value = row.valueJson;

		switch (key) {
			case 'contact':
				settings.contact = sanitizeContact(value, defaultSettings.contact);
				break;
			case 'social':
				settings.social = mergeRecord(settings.social, value);
				break;
			case 'downloads':
				settings.downloads = mergeRecord(settings.downloads, value);
				break;
			case 'shipping':
				if (Array.isArray(value)) settings.shipping = value as SiteShippingMethod[];
				break;
			case 'currency':
				if (typeof value === 'string') settings.currency = value;
				break;
			case 'storefrontLayout':
				if (isStorefrontLayout(value)) settings.storefrontLayout = value;
				break;
			case 'storeName': {
				const name = sanitizeStoreName(value);
				if (name) settings.storeName = name;
				break;
			}
			case 'logoUrl': {
				const logo = sanitizeLogoUrl(value);
				if (logo !== undefined) settings.logoUrl = logo;
				break;
			}
			case 'theme':
				settings.theme = sanitizeTheme(value);
				break;
			case 'seo':
				settings.seo = sanitizeSeo(value);
				break;
		}
	}

	return settings;
}
