/**
 * Search and social-sharing settings a superadmin edits at `/admin/super/seo`. Pure and
 * dependency-free so the server (sanitizer, meta injection, robots.txt, sitemap), the SPA and the
 * tests share one definition. Stored under the `seo` key of the site settings.
 */

/** Routes with an editable override. Dynamic pages (products, categories) use their own templates. */
export const SEO_PAGE_KEYS = [
	'/',
	'/products',
	'/categories',
	'/help',
	'/help/shipping',
	'/help/purchase-protection',
	'/privacy-policy'
] as const;
export type SeoPageKey = (typeof SEO_PAGE_KEYS)[number];

/** Key of the SEO settings row in the site settings table. */
export const SEO_SETTING_KEY = 'seo';

export const SEO_ORGANIZATION_TYPES = ['Organization', 'Store', 'OnlineStore'] as const;
export type SeoOrganizationType = (typeof SEO_ORGANIZATION_TYPES)[number];

export const SEO_LIMITS = {
	/** Page titles and per-page title overrides. */
	title: 70,
	/** Title templates (`%s`, `%site%`, `%product%`, `%category%`). */
	template: 80,
	description: 300,
	keywords: 500,
	/** Twitter handle without the leading `@`. */
	handle: 30,
	verification: 200,
	imageUrl: 500,
	robotsRule: 200,
	robotsRules: 50
} as const;

export interface SeoPageOverride {
	/** '' = the default translated title. */
	title: string;
	/** '' = the site default description, or the translated one when that is empty too. */
	description: string;
	/** null = `defaultImageUrl`. */
	imageUrl: string | null;
	noindex: boolean;
}

export interface SeoSettings {
	/** `%s` = page title, `%site%` = store name. */
	titleTemplate: string;
	/** Full `<title>` of `/`; the template is not applied. '' = store name. */
	homeTitle: string;
	/** '' = the translated default description. */
	defaultDescription: string;
	/** Comma separated. */
	keywords: string;
	/** og/twitter fallback image: absolute https URL or root-relative path. */
	defaultImageUrl: string | null;
	/** `@handle` or ''. */
	twitterHandle: string;
	/** Open Graph locale, e.g. `id_ID`. */
	ogLocale: string;
	/** '' = the origin of `BETTER_AUTH_URL`; otherwise an https origin without a path. */
	canonicalOrigin: string;
	/** Whole site noindex, and `Disallow: /` in robots.txt. */
	noindexSite: boolean;
	/** Content of the `google-site-verification` meta. */
	googleSiteVerification: string;
	/** Content of the `msvalidate.01` meta. */
	bingSiteVerification: string;
	organizationType: SeoOrganizationType;
	/** `%product%` = product name, `%site%` = store name. */
	productTitleTemplate: string;
	/** `%category%` = category name, `%site%` = store name. */
	categoryTitleTemplate: string;
	/** Extra `Disallow` paths for robots.txt; each starts with `/`. */
	robotsDisallow: string[];
	pages: Record<SeoPageKey, SeoPageOverride>;
}

export const DEFAULT_SEO_PAGE_OVERRIDE: SeoPageOverride = {
	title: '',
	description: '',
	imageUrl: null,
	noindex: false
};

export const DEFAULT_SEO_SETTINGS: SeoSettings = {
	titleTemplate: '%s | %site%',
	homeTitle: '',
	defaultDescription: '',
	keywords: '',
	defaultImageUrl: null,
	twitterHandle: '',
	ogLocale: 'id_ID',
	canonicalOrigin: '',
	noindexSite: false,
	googleSiteVerification: '',
	bingSiteVerification: '',
	organizationType: 'Organization',
	productTitleTemplate: '%product% | %site%',
	categoryTitleTemplate: '%category% | %site%',
	robotsDisallow: [],
	pages: Object.fromEntries(
		SEO_PAGE_KEYS.map((key) => [key, { ...DEFAULT_SEO_PAGE_OVERRIDE }])
	) as Record<SeoPageKey, SeoPageOverride>
};

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Collapses control characters, trims and caps the length; non-strings keep the fallback. */
function text(value: unknown, max: number, fallback: string): string {
	if (typeof value !== 'string') return fallback;
	return value
		.replace(/[\u0000-\u001f\u007f]/g, ' ')
		.trim()
		.slice(0, max)
		.trim();
}

/** Templates must keep their placeholder, otherwise every title would be identical. */
export function isSeoTemplate(value: string, placeholder: string): boolean {
	return value.length <= SEO_LIMITS.template && value.includes(placeholder);
}

/** Absolute https URL, or a root-relative path that stays on this origin. */
export function isSeoImageUrl(value: string): boolean {
	if (value.length === 0 || value.length > SEO_LIMITS.imageUrl) return false;
	if (/\s/.test(value)) return false;
	if (value.startsWith('/')) return !value.startsWith('//');
	try {
		return new URL(value).protocol === 'https:';
	} catch {
		return false;
	}
}

/** Images are stored trimmed; anything invalid reads as null (the default image). */
export function sanitizeSeoImageUrl(value: unknown): string | null {
	if (typeof value !== 'string') return null;
	const url = value.trim();
	return isSeoImageUrl(url) ? url : null;
}

/** '' for empty, the origin for a valid https origin, null when the value is not one. */
export function normalizeCanonicalOrigin(value: string): string | null {
	const trimmed = value.trim();
	if (trimmed === '') return '';
	try {
		const url = new URL(trimmed);
		const plain =
			url.protocol === 'https:' &&
			url.pathname === '/' &&
			url.search === '' &&
			url.hash === '' &&
			url.username === '' &&
			url.password === '';
		return plain ? url.origin : null;
	} catch {
		return null;
	}
}

/** Accepts `handle` or `@handle` and returns `@handle`; '' for empty; null when invalid. */
export function normalizeTwitterHandle(value: string): string | null {
	const trimmed = value.trim();
	if (trimmed === '') return '';
	const match = /^@?([A-Za-z0-9_]{1,30})$/.exec(trimmed);
	return match ? `@${match[1]}` : null;
}

export function isSeoOgLocale(value: string): boolean {
	return /^[a-z]{2}_[A-Z]{2}$/.test(value);
}

/** One robots.txt path rule: starts with `/` and contains no whitespace (it cannot inject lines). */
export function normalizeRobotsRule(value: unknown): string | null {
	if (typeof value !== 'string') return null;
	const rule = value.trim();
	if (rule.length > SEO_LIMITS.robotsRule || !/^\/\S*$/.test(rule)) return null;
	return rule;
}

function sanitizePageOverride(value: unknown): SeoPageOverride {
	const source = isRecord(value) ? value : {};
	return {
		title: text(source.title, SEO_LIMITS.title, ''),
		description: text(source.description, SEO_LIMITS.description, ''),
		imageUrl: sanitizeSeoImageUrl(source.imageUrl),
		noindex: source.noindex === true
	};
}

/**
 * Layers a stored (possibly partial, older or invalid) value over the defaults. Every invalid
 * field falls back to its default, so a bad row can never break the site or its robots.txt.
 */
export function sanitizeSeo(value: unknown): SeoSettings {
	const source = isRecord(value) ? value : {};
	const defaults = DEFAULT_SEO_SETTINGS;
	const pagesSource = isRecord(source.pages) ? source.pages : {};

	const titleTemplate = text(source.titleTemplate, SEO_LIMITS.template, '');
	const productTitleTemplate = text(source.productTitleTemplate, SEO_LIMITS.template, '');
	const categoryTitleTemplate = text(source.categoryTitleTemplate, SEO_LIMITS.template, '');
	const canonicalOrigin = normalizeCanonicalOrigin(
		typeof source.canonicalOrigin === 'string' ? source.canonicalOrigin : ''
	);
	const twitterHandle = normalizeTwitterHandle(
		typeof source.twitterHandle === 'string' ? source.twitterHandle : ''
	);
	const ogLocale = typeof source.ogLocale === 'string' ? source.ogLocale.trim() : '';

	const robotsDisallow = Array.isArray(source.robotsDisallow)
		? [
				...new Set(
					source.robotsDisallow
						.map((rule) => normalizeRobotsRule(rule))
						.filter((rule): rule is string => rule !== null)
				)
			]
		: [];

	return {
		titleTemplate: isSeoTemplate(titleTemplate, '%s') ? titleTemplate : defaults.titleTemplate,
		homeTitle: text(source.homeTitle, SEO_LIMITS.title, defaults.homeTitle),
		defaultDescription: text(
			source.defaultDescription,
			SEO_LIMITS.description,
			defaults.defaultDescription
		),
		keywords: text(source.keywords, SEO_LIMITS.keywords, defaults.keywords),
		defaultImageUrl: sanitizeSeoImageUrl(source.defaultImageUrl),
		twitterHandle: twitterHandle ?? defaults.twitterHandle,
		ogLocale: isSeoOgLocale(ogLocale) ? ogLocale : defaults.ogLocale,
		canonicalOrigin: canonicalOrigin ?? defaults.canonicalOrigin,
		noindexSite: source.noindexSite === true,
		googleSiteVerification: text(
			source.googleSiteVerification,
			SEO_LIMITS.verification,
			defaults.googleSiteVerification
		),
		bingSiteVerification: text(
			source.bingSiteVerification,
			SEO_LIMITS.verification,
			defaults.bingSiteVerification
		),
		organizationType:
			SEO_ORGANIZATION_TYPES.find((type) => type === source.organizationType) ??
			defaults.organizationType,
		productTitleTemplate: isSeoTemplate(productTitleTemplate, '%product%')
			? productTitleTemplate
			: defaults.productTitleTemplate,
		categoryTitleTemplate: isSeoTemplate(categoryTitleTemplate, '%category%')
			? categoryTitleTemplate
			: defaults.categoryTitleTemplate,
		robotsDisallow: robotsDisallow.slice(0, SEO_LIMITS.robotsRules),
		pages: Object.fromEntries(
			SEO_PAGE_KEYS.map((key) => [key, sanitizePageOverride(pagesSource[key])])
		) as Record<SeoPageKey, SeoPageOverride>
	};
}
