import type { RequestHandler } from './$types';
import { unwrap } from '#shared';
import { storefrontCacheHeaders } from '#lib/server/http/cdn-cache.ts';
import { siteOrigin } from '#lib/server/http/seo.ts';
import { siteSettingsFor } from '#lib/server/http/site-settings.ts';
import { renderSitemap } from '#lib/server/http/seo-files.ts';
import { articlePath } from '#shared/help.ts';

const PAGE_SIZE = 100;
/** Stops a runaway loop if the catalog reports an inconsistent total. */
const MAX_PAGES = 50;

export const GET: RequestHandler = async (event) => {
	const { storefront } = event.locals.services.storefront;
	const { seo } = await siteSettingsFor(event.locals);
	const origin = siteOrigin(event, seo);

	// A noindexed site publishes an empty sitemap, so the catalog is not read at all.
	const catalogPaths: string[] = [];
	if (!seo.noindexSite) {
		const productSlugs: string[] = [];
		for (let page = 1; page <= MAX_PAGES; page++) {
			const list = unwrap(await storefront.listProducts({ page, pageSize: PAGE_SIZE }));
			productSlugs.push(...list.data.map((product) => product.slug));
			if (page * PAGE_SIZE >= list.total) break;
		}
		const categories = unwrap(await storefront.listCategories());
		// Drafts are unpublished and stay out of the sitemap.
		const help = await storefront.getHelpContent();
		const articleSlugs = help.ok
			? help.value.articles.filter((article) => article.published).map((article) => article.slug)
			: [];

		catalogPaths.push(
			...categories.map((category) => `/categories/${encodeURIComponent(category.slug)}`),
			...productSlugs.map((slug) => `/products/${encodeURIComponent(slug)}`),
			...articleSlugs.map((slug) => articlePath(slug))
		);
	}

	return new Response(renderSitemap(origin, seo, catalogPaths), {
		headers: {
			'content-type': 'application/xml; charset=utf-8',
			...storefrontCacheHeaders(86400)
		}
	});
};
