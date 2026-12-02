import { describe, expect, it } from 'vitest';
import { m } from '#lib/paraglide/messages.js';
import { DEFAULT_SEO_SETTINGS, sanitizeSeo, type SeoSettings } from '#shared/seo.ts';
import {
	applyTemplate,
	categoryMeta,
	DYNAMIC_SEO_ROUTES,
	helpArticleMeta,
	helpFaqJsonLd,
	metaForRoute,
	metaTags,
	pageOrigin,
	productMeta,
	renderMetaTags,
	type PageContext,
	type StructuredDataFacts
} from '#lib/frontend/modules/seo/index.ts';
import type { HelpArticle } from '#shared/help.ts';

const SITE = 'Toko Kita';
const ORIGIN = 'https://toko.example.com';

function seoWith(patch: Record<string, unknown>): SeoSettings {
	return sanitizeSeo({ ...DEFAULT_SEO_SETTINGS, ...patch });
}

function context(seo: SeoSettings, url = `${ORIGIN}/`): PageContext {
	return { url, origin: ORIGIN, siteName: SITE, seo };
}

function tagValue(tags: ReturnType<typeof metaTags>, key: string) {
	return tags.find((tag) => tag.key === key)?.content;
}

const product = {
	name: 'Voucher Game 100K',
	slug: 'voucher-game-100k',
	description: null,
	shortDescription: 'Isi ulang cepat',
	price: 100000,
	currency: 'IDR',
	brandName: null,
	images: [{ url: '/media/p.png' }],
	variants: [{ stock: 0 }]
};

describe('applyTemplate', () => {
	it('replaces every placeholder in one pass', () => {
		expect(applyTemplate('%s | %site%', { '%s': 'About', '%site%': SITE })).toBe(
			'About | Toko Kita'
		);
		// A value that itself looks like a placeholder is not expanded again.
		expect(applyTemplate('%product% | %site%', { '%product%': '%site%', '%site%': SITE })).toBe(
			'%site% | Toko Kita'
		);
	});
});

describe('metaForRoute', () => {
	it('uses the translated defaults when nothing is configured', () => {
		const meta = metaForRoute('/products', SITE, DEFAULT_SEO_SETTINGS);
		expect(meta.title).toBe(`${m.storefront_seo_products_title()} | ${SITE}`);
		expect(meta.noindex).toBe(false);
		expect(meta.keywords).toBeUndefined();
	});

	it('applies the title template and the page override', () => {
		const seo = seoWith({
			titleTemplate: '%s - %site% Official',
			pages: {
				'/products': {
					title: 'Semua Produk',
					description: 'Katalog lengkap',
					imageUrl: '/og/p.png',
					noindex: false
				}
			}
		});
		const meta = metaForRoute('/products', SITE, seo);

		expect(meta.title).toBe(`Semua Produk - ${SITE} Official`);
		expect(meta.description).toBe('Katalog lengkap');
		expect(meta.image).toBe('/og/p.png');
	});

	it('uses homeTitle as the full home title without the template', () => {
		const seo = seoWith({ titleTemplate: '%s | %site%', homeTitle: 'Belanja Hemat Setiap Hari' });
		expect(metaForRoute('/', SITE, seo).title).toBe('Belanja Hemat Setiap Hari');

		const override = seoWith({
			homeTitle: 'Fallback',
			pages: { '/': { title: 'Override', description: '', imageUrl: null, noindex: false } }
		});
		expect(metaForRoute('/', SITE, override).title).toBe('Override');
	});

	it('falls back to the store name for the home title', () => {
		expect(metaForRoute('/', SITE, DEFAULT_SEO_SETTINGS).title).toBe(SITE);
	});

	it('uses the site default description before the translated one', () => {
		const seo = seoWith({ defaultDescription: 'Site wide description' });
		expect(metaForRoute('/help', SITE, seo).description).toBe('Site wide description');
		expect(metaForRoute('/help', SITE, DEFAULT_SEO_SETTINGS).description).not.toBe(
			'Site wide description'
		);
	});

	it('marks unknown routes noindex', () => {
		expect(metaForRoute('/account', SITE, DEFAULT_SEO_SETTINGS).noindex).toBe(true);
		expect(metaForRoute(null, SITE, DEFAULT_SEO_SETTINGS).noindex).toBe(true);
	});

	it('noindexes a page whose override says so', () => {
		const seo = seoWith({
			pages: { '/help': { title: '', description: '', imageUrl: null, noindex: true } }
		});
		expect(metaForRoute('/help', SITE, seo).noindex).toBe(true);
		expect(metaForRoute('/products', SITE, seo).noindex).toBe(false);
	});

	it('noindexes every page when the whole site is noindexed', () => {
		const seo = seoWith({ noindexSite: true });
		for (const route of ['/', '/products', '/account']) {
			expect(metaForRoute(route, SITE, seo).noindex, route).toBe(true);
		}
		const tags = metaTags(metaForRoute('/', SITE, seo), context(seo));
		expect(tagValue(tags, 'robots')).toBe('noindex, nofollow');
	});

	it('adds WebSite and Organization structured data to the home page only when facts are given', () => {
		const facts: StructuredDataFacts = {
			origin: ORIGIN,
			logoUrl: '/logo.png',
			contact: { phone: '+62 800', email: 'halo@toko.example.com' },
			social: { instagram: 'https://instagram.com/toko', facebook: '', twitter: '@toko' }
		};
		const seo = seoWith({ organizationType: 'OnlineStore' });

		expect(metaForRoute('/', SITE, seo).jsonLd).toBeUndefined();

		const [website, organization] = metaForRoute('/', SITE, seo, facts).jsonLd ?? [];
		expect(website).toMatchObject({
			'@type': 'WebSite',
			url: ORIGIN,
			potentialAction: {
				'@type': 'SearchAction',
				target: { urlTemplate: `${ORIGIN}/products?q={search_term_string}` }
			}
		});
		expect(organization).toMatchObject({
			'@type': 'OnlineStore',
			name: SITE,
			logo: `${ORIGIN}/logo.png`,
			sameAs: ['https://instagram.com/toko'],
			contactPoint: [{ telephone: '+62 800', email: 'halo@toko.example.com' }]
		});
	});
});

describe('product and category meta', () => {
	it('uses the product title template', () => {
		const seo = seoWith({ productTitleTemplate: '%product% - Beli di %site%' });
		const meta = productMeta(product, SITE, seo);

		expect(meta.title).toBe(`Voucher Game 100K - Beli di ${SITE}`);
		expect(meta.type).toBe('product');
		expect(meta.jsonLd?.[0]).toMatchObject({ '@type': 'Product', name: 'Voucher Game 100K' });
	});

	it('uses the category title template and falls back to the default image', () => {
		const seo = seoWith({
			categoryTitleTemplate: '%category% | Kategori %site%',
			defaultImageUrl: '/og/default.png'
		});
		const meta = categoryMeta({ name: 'Game', description: null, imageUrl: null }, SITE, seo);

		expect(meta.title).toBe(`Game | Kategori ${SITE}`);
		expect(meta.image).toBe('/og/default.png');
	});

	it('adds the site keywords to product pages', () => {
		const seo = seoWith({ keywords: 'voucher, game' });
		expect(productMeta(product, SITE, seo).keywords).toBe('voucher, game');
	});
});

describe('metaTags', () => {
	it('emits keywords, twitter site, og locale and the default image', () => {
		const seo = seoWith({
			keywords: 'toko, online',
			twitterHandle: 'toko_kita',
			ogLocale: 'en_US',
			defaultImageUrl: 'https://cdn.example.com/og.png'
		});
		const tags = metaTags(metaForRoute('/help', SITE, seo), context(seo, `${ORIGIN}/help`));

		expect(tagValue(tags, 'keywords')).toBe('toko, online');
		expect(tagValue(tags, 'twitter:site')).toBe('@toko_kita');
		expect(tagValue(tags, 'og:locale')).toBe('en_US');
		expect(tagValue(tags, 'og:image')).toBe('https://cdn.example.com/og.png');
		expect(tagValue(tags, 'twitter:card')).toBe('summary_large_image');
		expect(tagValue(tags, 'og:url')).toBe(`${ORIGIN}/help`);
	});

	it('emits verification tags on every page, including noindexed ones', () => {
		const seo = seoWith({
			googleSiteVerification: 'google123',
			bingSiteVerification: 'bing456',
			noindexSite: true
		});
		for (const route of ['/', '/account']) {
			const tags = metaTags(metaForRoute(route, SITE, seo), context(seo));
			expect(tagValue(tags, 'google-site-verification'), route).toBe('google123');
			expect(tagValue(tags, 'msvalidate.01'), route).toBe('bing456');
		}
	});

	it('omits optional tags that are not configured', () => {
		const tags = metaTags(
			metaForRoute('/help', SITE, DEFAULT_SEO_SETTINGS),
			context(DEFAULT_SEO_SETTINGS)
		);
		expect(tagValue(tags, 'keywords')).toBeUndefined();
		expect(tagValue(tags, 'twitter:site')).toBeUndefined();
		expect(tagValue(tags, 'google-site-verification')).toBeUndefined();
		expect(tagValue(tags, 'og:image')).toBeUndefined();
	});

	it('uses the canonical origin for relative images and the page URL', () => {
		const seo = seoWith({
			canonicalOrigin: 'https://shop.example.com',
			defaultImageUrl: '/og.png'
		});
		expect(pageOrigin(seo, 'https://internal.example.test', 'http://localhost:5173')).toBe(
			'https://shop.example.com'
		);
		const origin = pageOrigin(
			seoWith({}),
			'https://internal.example.test',
			'http://localhost:5173'
		);
		expect(origin).toBe('https://internal.example.test');
		expect(pageOrigin(seoWith({}), undefined, 'http://localhost:5173')).toBe(
			'http://localhost:5173'
		);
	});
});

describe('renderMetaTags', () => {
	it('renders one title and one canonical, with escaped values and a JSON-LD block per entry', () => {
		const seo = seoWith({ homeTitle: 'Toko <b>"Kita"</b>' });
		const meta = metaForRoute('/', SITE, seo, {
			origin: ORIGIN,
			logoUrl: null,
			contact: { phone: '', email: '' },
			social: { instagram: '', facebook: '', twitter: '' }
		});
		const html = renderMetaTags(meta, context(seo));

		expect(html.match(/<title/g)).toHaveLength(1);
		expect(html.match(/rel="canonical"/g)).toHaveLength(1);
		expect(html).toContain('&lt;b&gt;&quot;Kita&quot;&lt;/b&gt;');
		expect(html.match(/application\/ld\+json/g)).toHaveLength(2);
	});

	it('never lets JSON-LD close its script element', () => {
		const seo = seoWith({ defaultDescription: '</script><script>alert(1)</script>' });
		const meta = metaForRoute('/', SITE, seo, {
			origin: ORIGIN,
			logoUrl: null,
			contact: { phone: '', email: '' },
			social: { instagram: '', facebook: '', twitter: '' }
		});
		const html = renderMetaTags(meta, context(seo));

		expect(html).not.toContain('</script><script>alert');
	});
});

describe('help pages', () => {
	const article: HelpArticle = {
		id: '3f1c2a4e-5b6d-4e7f-8a9b-0c1d2e3f4a5b',
		slug: 'shipping',
		published: true,
		icon: 'truck',
		title: { id: 'Pengiriman', en: 'Shipping & delivery' },
		summary: { id: 'Ringkasan', en: 'Summary in English' },
		coverImage: { url: 'https://cdn.example.com/cover.png', alt: { id: 'a', en: 'Cover' } },
		seoTitle: { id: '', en: 'Shipping guide' },
		seoDescription: null,
		blocks: []
	};

	it('registers the article route as dynamic and drops the removed subpages', () => {
		expect(DYNAMIC_SEO_ROUTES.has('/help/[slug]')).toBe(true);
		expect(DYNAMIC_SEO_ROUTES.has('/help')).toBe(true);
		expect(metaForRoute('/help/shipping', SITE, DEFAULT_SEO_SETTINGS).noindex).toBe(true);
		expect(metaForRoute('/help/purchase-protection', SITE, DEFAULT_SEO_SETTINGS).noindex).toBe(
			true
		);
	});

	it('uses the SEO title over the title, and the summary for the description', () => {
		const seo = seoWith({ titleTemplate: '%s | %site%' });
		const meta = helpArticleMeta(article, SITE, seo, 'en');
		expect(meta.title).toBe(`Shipping guide | ${SITE}`);
		expect(meta.description).toBe('Summary in English');
		expect(meta.image).toBe('https://cdn.example.com/cover.png');
	});

	it('falls back to the title and the locale value when no SEO override is set', () => {
		const seo = seoWith({ defaultImageUrl: 'https://cdn.example.com/og.png' });
		const meta = helpArticleMeta(article, SITE, seo, 'id');
		expect(meta.title).toBe(`Pengiriman | ${SITE}`);
		expect(meta.description).toBe('Ringkasan');
	});

	it('serves the privacy policy as a dynamic route with the article meta at /privacy-policy', () => {
		expect(DYNAMIC_SEO_ROUTES.has('/privacy-policy')).toBe(true);
		const privacy: HelpArticle = {
			...article,
			slug: 'privacy-policy',
			title: { id: 'Kebijakan privasi', en: 'Privacy policy' },
			summary: { id: 'Ringkasan privasi', en: 'How we handle your data' },
			seoTitle: null,
			coverImage: null
		};
		const meta = helpArticleMeta(privacy, SITE, DEFAULT_SEO_SETTINGS, 'en');
		expect(meta.title).toBe(`Privacy policy | ${SITE}`);
		expect(meta.description).toBe('How we handle your data');
		const tags = metaTags(meta, context(DEFAULT_SEO_SETTINGS, `${ORIGIN}/privacy-policy`));
		expect(tagValue(tags, 'og:url')).toBe(`${ORIGIN}/privacy-policy`);
	});

	it('uses the default image when the article has no cover', () => {
		const seo = seoWith({ defaultImageUrl: 'https://cdn.example.com/og.png' });
		const meta = helpArticleMeta({ ...article, coverImage: null }, SITE, seo, 'en');
		expect(meta.image).toBe('https://cdn.example.com/og.png');
		const tags = metaTags(meta, context(seo, `${ORIGIN}/help/shipping`));
		expect(tagValue(tags, 'og:image')).toBe('https://cdn.example.com/og.png');
	});

	it('builds FAQPage data only when there are questions', () => {
		expect(helpFaqJsonLd([])).toEqual([]);
		const [block] = helpFaqJsonLd([{ question: 'Q?', answer: 'A.' }]);
		expect(block).toMatchObject({
			'@type': 'FAQPage',
			mainEntity: [{ '@type': 'Question', name: 'Q?', acceptedAnswer: { text: 'A.' } }]
		});
	});
});
