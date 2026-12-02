import type { RequestEvent } from '@sveltejs/kit';
import { BETTER_AUTH_URL } from '$app/env/private';
import { getLocale } from '#lib/paraglide/runtime.js';
import {
	DYNAMIC_SEO_ROUTES,
	categoryMeta,
	fallbackMeta,
	helpArticleMeta,
	metaForRoute,
	productMeta,
	renderMetaTags,
	resolveOrigin,
	type PageMeta
} from '#lib/frontend/modules/seo/index.ts';
import type { SeoSettings } from '#shared/seo.ts';
import { PRIVACY_POLICY_SLUG } from '#shared/help.ts';
import { m } from '#lib/paraglide/messages.js';
import { siteSettingsFor } from './site-settings.ts';

function notFoundMeta(siteName: string, seo: SeoSettings): PageMeta {
	return {
		title: `${m.storefront_seo_not_found_title()} | ${siteName}`,
		description: fallbackMeta(siteName, seo).description,
		noindex: true
	};
}

/**
 * The public origin for canonical and Open Graph URLs: the superadmin's canonical origin, else the
 * origin of `BETTER_AUTH_URL` (the origin the request arrives on can be an internal one).
 */
export function siteOrigin(event: RequestEvent, seo: SeoSettings): string {
	let configured = event.url.origin;
	try {
		configured = new URL(BETTER_AUTH_URL).origin;
	} catch {
		// Keep the request origin when the auth URL is not set (local preview without env).
	}
	return resolveOrigin(seo, configured);
}

/** Routes whose head text follows the request locale, so their shells are never shared-cached. */
const LOCALE_DEPENDENT_ROUTES = new Set(['/help', '/help/[slug]', '/privacy-policy']);

/** One published help article by slug, for the article routes. */
async function publishedArticle(event: RequestEvent, slug: string) {
	const help = await event.locals.services.storefront.storefront.getHelpContent();
	return help.ok
		? help.value.articles.find((item) => item.slug === slug && item.published)
		: undefined;
}

async function dynamicMeta(
	event: RequestEvent,
	siteName: string,
	seo: SeoSettings
): Promise<PageMeta | null> {
	if (event.route.id === '/help') return metaForRoute('/help', siteName, seo);

	// The privacy policy is served at /privacy-policy; its /help/ URL redirects, so it is not indexed.
	if (event.route.id === '/privacy-policy') {
		const article = await publishedArticle(event, PRIVACY_POLICY_SLUG);
		return article ? helpArticleMeta(article, siteName, seo, getLocale()) : null;
	}

	const slug = event.params.slug;
	if (!slug) return null;
	const browse = event.locals.services.catalog.browse;

	if (event.route.id === '/help/[slug]') {
		if (slug === PRIVACY_POLICY_SLUG) return null;
		const article = await publishedArticle(event, slug);
		return article ? helpArticleMeta(article, siteName, seo, getLocale()) : null;
	}

	if (event.route.id === '/products/[slug]') {
		const result = await browse.getProduct(slug);
		return result.ok && result.value ? productMeta(result.value, siteName, seo) : null;
	}

	if (event.route.id === '/categories/[slug]') {
		const result = await browse.listCategories();
		const category = result.ok ? result.value.find((item) => item.slug === slug) : undefined;
		return category ? categoryMeta(category, siteName, seo) : null;
	}

	return null;
}

export interface PageSeo {
	/** HTML for the end of `<head>`. */
	head: string;
	/** Whether the shell may be cached on the CDN (true only for product and category pages). */
	cacheable: boolean;
}

/** Head tags for a server-sent SPA shell. The landing page renders its own `<Seo>` instead. */
export async function resolvePageSeo(event: RequestEvent): Promise<PageSeo> {
	const settings = await siteSettingsFor(event.locals);
	const { seo, storeName: siteName } = settings;
	const dynamic = event.route.id ? DYNAMIC_SEO_ROUTES.has(event.route.id) : false;
	const notFound = notFoundMeta(siteName, seo);
	const meta = dynamic
		? ((await dynamicMeta(event, siteName, seo).catch(() => null)) ?? notFound)
		: metaForRoute(event.route.id, siteName, seo);
	const origin = siteOrigin(event, seo);

	return {
		head: renderMetaTags(meta, {
			url: `${origin}${event.url.pathname}`,
			origin,
			siteName,
			seo
		}),
		cacheable: dynamic && !LOCALE_DEPENDENT_ROUTES.has(event.route.id ?? '') && meta !== notFound
	};
}
