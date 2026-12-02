import { SEO_PAGE_KEYS, type SeoSettings } from '#shared/seo.ts';

/**
 * Private areas that never belong in search results. Pure (no framework imports) so the robots.txt
 * and sitemap rules can be unit tested.
 */
export const DEFAULT_ROBOTS_DISALLOW = [
	'/admin',
	'/account',
	'/api/',
	'/cart',
	'/checkout'
] as const;

/** robots.txt: the defaults, the superadmin's extra rules, and the sitemap. `noindexSite` blocks everything. */
export function renderRobotsTxt(origin: string, seo: SeoSettings): string {
	const lines = ['User-agent: *'];

	if (seo.noindexSite) {
		lines.push('Disallow: /');
	} else {
		const rules = new Set<string>([...DEFAULT_ROBOTS_DISALLOW, ...seo.robotsDisallow]);
		lines.push(...[...rules].map((rule) => `Disallow: ${rule}`));
	}

	lines.push('', `Sitemap: ${origin}/sitemap.xml`);
	return `${lines.join('\n')}\n`;
}

function escapeXml(value: string): string {
	return value
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;')
		.replaceAll("'", '&apos;');
}

/**
 * sitemap.xml: the built-in pages that are not noindexed, then the given catalog paths. An empty
 * urlset when the whole site is noindexed.
 */
export function renderSitemap(origin: string, seo: SeoSettings, catalogPaths: string[]): string {
	const paths = seo.noindexSite
		? []
		: [...SEO_PAGE_KEYS.filter((key) => !seo.pages[key].noindex), ...catalogPaths];

	const urls = paths.map((path) => `\t<url><loc>${escapeXml(`${origin}${path}`)}</loc></url>`);
	return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.length > 0 ? `\n${urls.join('\n')}\n` : ''}</urlset>
`;
}
