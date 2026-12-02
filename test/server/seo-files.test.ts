import { describe, expect, it } from 'vitest';
import { DEFAULT_SEO_SETTINGS, sanitizeSeo, SEO_PAGE_KEYS } from '#shared/seo.ts';
import { renderRobotsTxt, renderSitemap } from '#lib/server/http/seo-files.ts';

const ORIGIN = 'https://toko.example.com';

describe('renderRobotsTxt', () => {
	it('lists the default private areas and the sitemap', () => {
		const text = renderRobotsTxt(ORIGIN, DEFAULT_SEO_SETTINGS);

		expect(text).toBe(
			[
				'User-agent: *',
				'Disallow: /admin',
				'Disallow: /account',
				'Disallow: /api/',
				'Disallow: /cart',
				'Disallow: /checkout',
				'',
				`Sitemap: ${ORIGIN}/sitemap.xml`,
				''
			].join('\n')
		);
	});

	it('appends the extra rules once', () => {
		const seo = sanitizeSeo({ robotsDisallow: ['/cart', '/promo-internal/'] });
		const lines = renderRobotsTxt(ORIGIN, seo).split('\n');

		expect(lines.filter((line) => line === 'Disallow: /cart')).toHaveLength(1);
		expect(lines).toContain('Disallow: /promo-internal/');
	});

	it('blocks the whole site when noindexSite is on', () => {
		const text = renderRobotsTxt(
			ORIGIN,
			sanitizeSeo({ noindexSite: true, robotsDisallow: ['/x'] })
		);

		expect(text).toContain('User-agent: *\nDisallow: /\n');
		expect(text).not.toContain('Disallow: /admin');
		expect(text).toContain(`Sitemap: ${ORIGIN}/sitemap.xml`);
	});

	it('cannot be broken out of by a stored rule', () => {
		const seo = sanitizeSeo({ robotsDisallow: ['/ok\nAllow: /secret'] });
		expect(renderRobotsTxt(ORIGIN, seo)).not.toContain('Allow: /secret');
	});
});

describe('renderSitemap', () => {
	it('lists the public pages and the catalog paths, escaped', () => {
		const xml = renderSitemap(ORIGIN, DEFAULT_SEO_SETTINGS, ['/products/a&b']);

		for (const key of SEO_PAGE_KEYS) {
			expect(xml).toContain(`<loc>${ORIGIN}${key}</loc>`);
		}
		expect(xml).toContain(`<loc>${ORIGIN}/products/a&amp;b</loc>`);
	});

	it('skips pages whose override is noindex', () => {
		const seo = sanitizeSeo({
			pages: { '/help': { title: '', description: '', imageUrl: null, noindex: true } }
		});
		const xml = renderSitemap(ORIGIN, seo, []);

		expect(xml).not.toContain(`<loc>${ORIGIN}/help</loc>`);
		expect(xml).toContain(`<loc>${ORIGIN}/products</loc>`);
	});

	it('lists the privacy policy at /privacy-policy, never under /help', () => {
		const xml = renderSitemap(ORIGIN, DEFAULT_SEO_SETTINGS, ['/privacy-policy']);

		expect(xml).toContain(`<loc>${ORIGIN}/privacy-policy</loc>`);
		expect(xml).not.toContain(`${ORIGIN}/help/privacy-policy`);
	});

	it('adds published help article paths beside the catalog', () => {
		const xml = renderSitemap(ORIGIN, DEFAULT_SEO_SETTINGS, ['/help/pengiriman-2026']);

		expect(xml).toContain(`<loc>${ORIGIN}/help/pengiriman-2026</loc>`);
		expect(xml).not.toContain(`${ORIGIN}/help/shipping`);
	});

	it('is an empty urlset when the site is noindexed', () => {
		const xml = renderSitemap(ORIGIN, sanitizeSeo({ noindexSite: true }), ['/products/x']);

		expect(xml).not.toContain('<url>');
		expect(xml).toContain('<urlset');
	});
});
