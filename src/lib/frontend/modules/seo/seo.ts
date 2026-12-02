import { m } from '#lib/paraglide/messages.js';
import {
	DEFAULT_SEO_PAGE_OVERRIDE,
	DEFAULT_SEO_SETTINGS,
	SEO_PAGE_KEYS,
	type SeoPageKey,
	type SeoSettings
} from '#shared/seo.ts';
import { formatMoney } from '../commerce/format.ts';
import { localize, type HelpArticle, type HelpLocale } from '#shared/help.ts';

/** Used until the store name loads; the live name comes from site settings. */
export const DEFAULT_SITE_NAME = 'Shopix';

export interface PageMeta {
	title: string;
	description: string;
	/** Absolute URL or a root-relative path that is resolved against the site origin. */
	image?: string | null;
	type?: 'website' | 'product';
	noindex?: boolean;
	keywords?: string;
	/** One `<script type="application/ld+json">` per entry. */
	jsonLd?: Array<Record<string, unknown>>;
}

/** Site facts the structured data (WebSite, Organization) is built from. */
export interface StructuredDataFacts {
	/** Public origin, already resolved (see `resolveOrigin`). */
	origin: string;
	logoUrl: string | null;
	contact: { phone: string; email: string };
	social: { instagram: string; facebook: string; twitter: string };
}

/** Where a page's tags point: the canonical URL and the origin relative URLs resolve against. */
export interface PageContext {
	url: string;
	origin: string;
	siteName: string;
	seo: SeoSettings;
}

/** The origin used for canonical, Open Graph and sitemap URLs: the superadmin's, else the fallback. */
export function resolveOrigin(seo: Pick<SeoSettings, 'canonicalOrigin'>, fallback: string): string {
	return seo.canonicalOrigin || fallback;
}

/**
 * The origin a page's tags use: the server-resolved origin when the page was server-rendered (the
 * landing page's `publicOrigin` data), else the browser's. The canonical setting wins over both.
 */
export function pageOrigin(
	seo: Pick<SeoSettings, 'canonicalOrigin'>,
	serverOrigin: unknown,
	browserOrigin: string
): string {
	return resolveOrigin(seo, typeof serverOrigin === 'string' ? serverOrigin : browserOrigin);
}

type TemplateToken = '%s' | '%site%' | '%product%' | '%category%';

/** Replaces the placeholders in one pass, so a value that contains `%site%` is not expanded twice. */
export function applyTemplate(template: string, values: Partial<Record<TemplateToken, string>>) {
	return template.replace(
		/%site%|%product%|%category%|%s/g,
		(token) => values[token as TemplateToken] ?? ''
	);
}

/** Copy for the built-in pages; the superadmin's overrides take precedence over these. */
const PAGE_COPY: Record<
	SeoPageKey,
	{ title: (site: string) => string; description: (site: string) => string }
> = {
	'/': {
		title: (site) => site,
		description: () => m.storefront_seo_default_description()
	},
	'/products': {
		title: () => m.storefront_seo_products_title(),
		description: (site) => m.storefront_seo_products_description({ site })
	},
	'/categories': {
		title: () => m.storefront_seo_categories_title(),
		description: (site) => m.storefront_seo_categories_description({ site })
	},
	'/help': {
		title: () => m.storefront_seo_help_title(),
		description: (site) => m.storefront_seo_help_description({ site })
	},
	'/privacy-policy': {
		title: () => m.storefront_seo_privacy_title(),
		description: (site) => m.storefront_seo_privacy_description({ site })
	}
};

/** Route ids whose page component renders its own `<Seo>` from loaded data. */
export const DYNAMIC_SEO_ROUTES = new Set([
	'/products/[slug]',
	'/categories/[slug]',
	'/help',
	'/help/[slug]'
]);

function isKnownPage(routeId: string | null): routeId is SeoPageKey {
	return SEO_PAGE_KEYS.some((key) => key === routeId);
}

/** Static pages: override first, then the site default, then the translated copy. */
function staticPageMeta(key: SeoPageKey, siteName: string, seo: SeoSettings): PageMeta {
	const override = seo.pages[key] ?? DEFAULT_SEO_PAGE_OVERRIDE;
	const copy = PAGE_COPY[key];

	if (key === '/') {
		return {
			title: override.title || seo.homeTitle || copy.title(siteName),
			description: override.description || seo.defaultDescription || copy.description(siteName),
			image: override.imageUrl,
			noindex: override.noindex
		};
	}

	const pageTitle = override.title || copy.title(siteName);
	return {
		title: applyTemplate(seo.titleTemplate, { '%s': pageTitle, '%site%': siteName }),
		description: override.description || seo.defaultDescription || copy.description(siteName),
		image: override.imageUrl,
		noindex: override.noindex
	};
}

/** Everything else (account, checkout, auth, admin, prototype screens) stays out of search results. */
export function fallbackMeta(siteName: string, seo: SeoSettings = DEFAULT_SEO_SETTINGS): PageMeta {
	return {
		title: siteName,
		description: seo.defaultDescription || m.storefront_seo_default_description(),
		noindex: true
	};
}

function isHttpUrl(value: string): boolean {
	try {
		const protocol = new URL(value).protocol;
		return protocol === 'https:' || protocol === 'http:';
	} catch {
		return false;
	}
}

/** WebSite (with the sitelinks search box) and Organization, as two JSON-LD blocks for the home page. */
export function homeJsonLd(
	siteName: string,
	seo: SeoSettings,
	facts: StructuredDataFacts
): Array<Record<string, unknown>> {
	const { origin } = facts;
	const website = {
		'@context': 'https://schema.org',
		'@type': 'WebSite',
		name: siteName,
		url: origin,
		potentialAction: {
			'@type': 'SearchAction',
			target: {
				'@type': 'EntryPoint',
				urlTemplate: `${origin}/products?q={search_term_string}`
			},
			'query-input': 'required name=search_term_string'
		}
	};

	const sameAs = [facts.social.instagram, facts.social.facebook, facts.social.twitter].filter(
		(value) => value !== '' && isHttpUrl(value)
	);
	const contact = {
		...(facts.contact.phone ? { telephone: facts.contact.phone } : {}),
		...(facts.contact.email ? { email: facts.contact.email } : {})
	};
	const organization = {
		'@context': 'https://schema.org',
		'@type': seo.organizationType,
		name: siteName,
		url: origin,
		...(facts.logoUrl ? { logo: absoluteUrl(facts.logoUrl, origin) } : {}),
		...(sameAs.length > 0 ? { sameAs } : {}),
		...(Object.keys(contact).length > 0
			? { contactPoint: [{ '@type': 'ContactPoint', contactType: 'customer service', ...contact }] }
			: {})
	};

	return [website, organization];
}

/** Site-wide rules applied to every page: keywords and the whole-site noindex switch. */
function withSiteRules(meta: PageMeta, seo: SeoSettings): PageMeta {
	return {
		...meta,
		keywords: seo.keywords || undefined,
		noindex: Boolean(meta.noindex || seo.noindexSite)
	};
}

export function metaForRoute(
	routeId: string | null,
	siteName: string,
	seo: SeoSettings,
	structured?: StructuredDataFacts
): PageMeta {
	if (!isKnownPage(routeId)) return withSiteRules(fallbackMeta(siteName, seo), seo);

	const meta = staticPageMeta(routeId, siteName, seo);
	if (routeId === '/' && structured) meta.jsonLd = homeJsonLd(siteName, seo, structured);
	return withSiteRules(meta, seo);
}

function truncate(text: string, max = 160): string {
	const clean = text.replace(/\s+/g, ' ').trim();
	return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
}

export interface ProductMetaSource {
	name: string;
	slug: string;
	description: string | null;
	shortDescription: string | null;
	price: number;
	currency: string;
	brandName: string | null;
	images: Array<{ url: string }>;
	variants?: Array<{ stock: number }>;
}

export function productMeta(
	product: ProductMetaSource,
	siteName: string,
	seo: SeoSettings
): PageMeta {
	const currency = product.currency || 'IDR';
	const price = product.price;
	const summary = product.shortDescription || product.description;
	const description = truncate(
		summary
			? `${summary} — ${formatMoney(product.price, currency)}`
			: m.storefront_seo_product_fallback_description({
					name: product.name,
					price: formatMoney(product.price, currency),
					site: siteName
				})
	);
	const image = product.images[0]?.url ?? null;
	const inStock = product.variants ? product.variants.some((variant) => variant.stock > 0) : true;

	return withSiteRules(
		{
			title: applyTemplate(seo.productTitleTemplate, {
				'%product%': product.name,
				'%site%': siteName
			}),
			description,
			image: image ?? seo.defaultImageUrl,
			type: 'product',
			jsonLd: [
				{
					'@context': 'https://schema.org',
					'@type': 'Product',
					name: product.name,
					description,
					...(image ? { image: [image] } : {}),
					...(product.brandName ? { brand: { '@type': 'Brand', name: product.brandName } } : {}),
					offers: {
						'@type': 'Offer',
						priceCurrency: currency,
						price,
						availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock'
					}
				}
			]
		},
		seo
	);
}

export interface CategoryMetaSource {
	name: string;
	description: string | null;
	imageUrl: string | null;
}

export function categoryMeta(
	category: CategoryMetaSource,
	siteName: string,
	seo: SeoSettings
): PageMeta {
	return withSiteRules(
		{
			title: applyTemplate(seo.categoryTitleTemplate, {
				'%category%': category.name,
				'%site%': siteName
			}),
			description: truncate(
				category.description ||
					m.storefront_seo_category_fallback_description({ name: category.name, site: siteName })
			),
			image: category.imageUrl ?? seo.defaultImageUrl
		},
		seo
	);
}

/**
 * Help article meta: the article's SEO title (else its title) in the title template, its SEO
 * description (else its summary), and its cover image as the share image. The text follows the
 * request locale, so the caller must not cache the shell.
 */
export function helpArticleMeta(
	article: HelpArticle,
	siteName: string,
	seo: SeoSettings,
	locale: HelpLocale
): PageMeta {
	const pageTitle =
		(article.seoTitle && localize(article.seoTitle, locale)) || localize(article.title, locale);
	const summary =
		(article.seoDescription && localize(article.seoDescription, locale)) ||
		localize(article.summary, locale);

	return withSiteRules(
		{
			title: applyTemplate(seo.titleTemplate, { '%s': pageTitle, '%site%': siteName }),
			description: summary || seo.defaultDescription || m.storefront_seo_default_description(),
			image: article.coverImage?.url ?? seo.defaultImageUrl
		},
		seo
	);
}

/** FAQPage structured data for the help index; empty when there are no questions. */
export function helpFaqJsonLd(
	faqs: Array<{ question: string; answer: string }>
): Array<Record<string, unknown>> {
	if (faqs.length === 0) return [];
	return [
		{
			'@context': 'https://schema.org',
			'@type': 'FAQPage',
			mainEntity: faqs.map((faq) => ({
				'@type': 'Question',
				name: faq.question,
				acceptedAnswer: { '@type': 'Answer', text: faq.answer }
			}))
		}
	];
}

/** BreadcrumbList structured data; `url` values must be absolute. */
export function breadcrumbJsonLd(
	items: Array<{ name: string; url: string }>
): Record<string, unknown> {
	return {
		'@context': 'https://schema.org',
		'@type': 'BreadcrumbList',
		itemListElement: items.map((item, index) => ({
			'@type': 'ListItem',
			position: index + 1,
			name: item.name,
			item: item.url
		}))
	};
}

export function absoluteUrl(value: string, origin: string): string {
	try {
		return new URL(value, origin).href;
	} catch {
		return value;
	}
}

function escapeHtml(value: string): string {
	return value
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;');
}

export interface MetaTag {
	kind: 'name' | 'property';
	key: string;
	content: string;
}

/**
 * The `<meta>` tags for a page; shared by the server injection and the client `<Seo>` component.
 * Verification tags go on every page, including noindexed ones, so search consoles can still verify.
 */
export function metaTags(meta: PageMeta, context: PageContext): MetaTag[] {
	const { url, origin, siteName, seo } = context;
	const imageSource = meta.image || seo.defaultImageUrl;
	const image = imageSource ? absoluteUrl(imageSource, origin) : null;
	const tags: MetaTag[] = [
		{ kind: 'name', key: 'description', content: meta.description },
		{ kind: 'name', key: 'robots', content: meta.noindex ? 'noindex, nofollow' : 'index, follow' },
		{ kind: 'property', key: 'og:site_name', content: siteName },
		{ kind: 'property', key: 'og:locale', content: seo.ogLocale },
		{ kind: 'property', key: 'og:type', content: meta.type ?? 'website' },
		{ kind: 'property', key: 'og:title', content: meta.title },
		{ kind: 'property', key: 'og:description', content: meta.description },
		{ kind: 'property', key: 'og:url', content: url },
		{ kind: 'name', key: 'twitter:card', content: image ? 'summary_large_image' : 'summary' },
		{ kind: 'name', key: 'twitter:title', content: meta.title },
		{ kind: 'name', key: 'twitter:description', content: meta.description }
	];

	if (meta.keywords) tags.push({ kind: 'name', key: 'keywords', content: meta.keywords });
	if (seo.twitterHandle) {
		tags.push({ kind: 'name', key: 'twitter:site', content: seo.twitterHandle });
	}
	if (image) {
		tags.push(
			{ kind: 'property', key: 'og:image', content: image },
			{ kind: 'name', key: 'twitter:image', content: image }
		);
	}
	if (seo.googleSiteVerification) {
		tags.push({
			kind: 'name',
			key: 'google-site-verification',
			content: seo.googleSiteVerification
		});
	}
	if (seo.bingSiteVerification) {
		tags.push({ kind: 'name', key: 'msvalidate.01', content: seo.bingSiteVerification });
	}

	return tags;
}

/** Serialises JSON-LD so it cannot close the surrounding `<script>` element. */
export function jsonLdText(value: Record<string, unknown>): string {
	return JSON.stringify(value).replaceAll('<', '\\u003c');
}

/** HTML injected into server-sent SPA shells so crawlers that skip JS still see it. */
export function renderMetaTags(meta: PageMeta, context: PageContext): string {
	const parts = [
		`<title data-seo="ssr">${escapeHtml(meta.title)}</title>`,
		`<link data-seo="ssr" rel="canonical" href="${escapeHtml(context.url)}">`,
		...metaTags(meta, context).map(
			(tag) => `<meta data-seo="ssr" ${tag.kind}="${tag.key}" content="${escapeHtml(tag.content)}">`
		),
		...(meta.jsonLd ?? []).map(
			(block) => `<script data-seo="ssr" type="application/ld+json">${jsonLdText(block)}</script>`
		)
	];

	return parts.join('\n\t\t');
}
