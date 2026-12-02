import { describe, expect, it } from 'vitest';
import {
	DEFAULT_SEO_SETTINGS,
	SEO_LIMITS,
	SEO_PAGE_KEYS,
	normalizeCanonicalOrigin,
	normalizeRobotsRule,
	normalizeTwitterHandle,
	sanitizeSeo
} from '#shared/seo.ts';
import { resolveSiteSettings } from '#modules/storefront/index.ts';
import { seoWriteSchema } from '#lib/server/http/admin-validation.ts';

describe('sanitizeSeo', () => {
	it('returns the defaults for anything that is not an object', () => {
		for (const value of [undefined, null, 'seo', 42, [], true]) {
			expect(sanitizeSeo(value)).toEqual(DEFAULT_SEO_SETTINGS);
		}
	});

	it('fills missing keys from the defaults and keeps every page key', () => {
		const seo = sanitizeSeo({
			homeTitle: 'Toko Kita',
			pages: { '/products': { title: 'Katalog' } }
		});

		expect(seo.homeTitle).toBe('Toko Kita');
		expect(seo.titleTemplate).toBe(DEFAULT_SEO_SETTINGS.titleTemplate);
		expect(Object.keys(seo.pages).sort()).toEqual([...SEO_PAGE_KEYS].sort());
		expect(seo.pages['/products']).toEqual({
			title: 'Katalog',
			description: '',
			imageUrl: null,
			noindex: false
		});
		expect(seo.pages['/help']).toEqual(DEFAULT_SEO_SETTINGS.pages['/help']);
	});

	it('drops stored overrides for the removed help subpages', () => {
		const seo = sanitizeSeo({
			pages: {
				'/help/shipping': { title: 'Old', description: '', imageUrl: null, noindex: false },
				'/help/purchase-protection': {
					title: 'Old',
					description: '',
					imageUrl: null,
					noindex: false
				}
			}
		});
		expect(seo.pages).not.toHaveProperty('/help/shipping');
		expect(seo.pages).not.toHaveProperty('/help/purchase-protection');
		expect(SEO_PAGE_KEYS).not.toContain('/help/shipping');
		expect(SEO_PAGE_KEYS).toContain('/help');
	});

	it('drops wrong types instead of throwing', () => {
		const seo = sanitizeSeo({
			titleTemplate: 12,
			homeTitle: { text: 'x' },
			noindexSite: 'yes',
			organizationType: 'Bakery',
			robotsDisallow: '/admin',
			pages: ['/products'],
			canonicalOrigin: 7
		});

		expect(seo.titleTemplate).toBe(DEFAULT_SEO_SETTINGS.titleTemplate);
		expect(seo.homeTitle).toBe('');
		expect(seo.noindexSite).toBe(false);
		expect(seo.organizationType).toBe('Organization');
		expect(seo.robotsDisallow).toEqual([]);
		expect(seo.canonicalOrigin).toBe('');
		expect(seo.pages).toEqual(DEFAULT_SEO_SETTINGS.pages);
	});

	it('rejects templates that lose their placeholder', () => {
		const seo = sanitizeSeo({
			titleTemplate: 'Shop only',
			productTitleTemplate: '%site%',
			categoryTitleTemplate: 'Category'
		});

		expect(seo.titleTemplate).toBe(DEFAULT_SEO_SETTINGS.titleTemplate);
		expect(seo.productTitleTemplate).toBe(DEFAULT_SEO_SETTINGS.productTitleTemplate);
		expect(seo.categoryTitleTemplate).toBe(DEFAULT_SEO_SETTINGS.categoryTitleTemplate);
	});

	it('truncates text to its limits and strips control characters', () => {
		const seo = sanitizeSeo({
			homeTitle: 'T'.repeat(200),
			defaultDescription: `line one\nline two ${'d'.repeat(400)}`,
			keywords: 'k'.repeat(900),
			googleSiteVerification: 'g'.repeat(500),
			bingSiteVerification: '  abc\r\n  '
		});

		expect(seo.homeTitle).toHaveLength(SEO_LIMITS.title);
		expect(seo.defaultDescription.length).toBeLessThanOrEqual(SEO_LIMITS.description);
		expect(seo.defaultDescription).not.toMatch(/[\n\r]/);
		expect(seo.keywords).toHaveLength(SEO_LIMITS.keywords);
		expect(seo.googleSiteVerification).toHaveLength(SEO_LIMITS.verification);
		expect(seo.bingSiteVerification).toBe('abc');
	});

	it('accepts only https image URLs and root-relative paths', () => {
		expect(sanitizeSeo({ defaultImageUrl: 'https://cdn.example.com/og.png' }).defaultImageUrl).toBe(
			'https://cdn.example.com/og.png'
		);
		expect(sanitizeSeo({ defaultImageUrl: '/assets/og.png' }).defaultImageUrl).toBe(
			'/assets/og.png'
		);

		for (const bad of [
			'javascript:alert(1)',
			'http://cdn.example.com/og.png',
			'//evil.example.com/og.png',
			'/with space.png',
			'x'.repeat(SEO_LIMITS.imageUrl + 1)
		]) {
			expect(sanitizeSeo({ defaultImageUrl: bad }).defaultImageUrl, bad).toBeNull();
		}
	});

	it('normalises the twitter handle and og locale', () => {
		expect(sanitizeSeo({ twitterHandle: 'shopix_id' }).twitterHandle).toBe('@shopix_id');
		expect(sanitizeSeo({ twitterHandle: '@shopix' }).twitterHandle).toBe('@shopix');
		expect(sanitizeSeo({ twitterHandle: '@bad handle' }).twitterHandle).toBe('');
		expect(sanitizeSeo({ ogLocale: 'en_US' }).ogLocale).toBe('en_US');
		expect(sanitizeSeo({ ogLocale: 'english' }).ogLocale).toBe('id_ID');
	});

	it('keeps only valid robots rules, without duplicates, at most the limit', () => {
		const rules = [
			'/private',
			'/private',
			'no-slash',
			'/line\nDisallow: /',
			'/ok/*.pdf',
			...Array.from({ length: 80 }, (_, index) => `/extra-${index}`)
		];
		const seo = sanitizeSeo({ robotsDisallow: rules });

		expect(seo.robotsDisallow).not.toContain('no-slash');
		expect(seo.robotsDisallow.some((rule) => /\s/.test(rule))).toBe(false);
		expect(new Set(seo.robotsDisallow).size).toBe(seo.robotsDisallow.length);
		expect(seo.robotsDisallow).toHaveLength(SEO_LIMITS.robotsRules);
		expect(seo.robotsDisallow[0]).toBe('/private');
	});

	it('normalises the canonical origin to https without a path', () => {
		expect(sanitizeSeo({ canonicalOrigin: 'https://shop.example.com/' }).canonicalOrigin).toBe(
			'https://shop.example.com'
		);
		for (const bad of [
			'http://shop.example.com',
			'https://shop.example.com/id',
			'shop.example.com'
		]) {
			expect(sanitizeSeo({ canonicalOrigin: bad }).canonicalOrigin, bad).toBe('');
		}
	});

	it('round-trips the defaults', () => {
		expect(sanitizeSeo(DEFAULT_SEO_SETTINGS)).toEqual(DEFAULT_SEO_SETTINGS);
	});

	it('is applied by the storefront settings resolver under the seo key', () => {
		expect(resolveSiteSettings([]).seo).toEqual(DEFAULT_SEO_SETTINGS);

		const settings = resolveSiteSettings([
			{ key: 'seo', valueJson: { noindexSite: true, homeTitle: 'Home' } }
		]);
		expect(settings.seo.noindexSite).toBe(true);
		expect(settings.seo.homeTitle).toBe('Home');
	});
});

describe('field helpers', () => {
	it('normalises canonical origins, handles and robots rules', () => {
		expect(normalizeCanonicalOrigin('')).toBe('');
		expect(normalizeCanonicalOrigin('https://a.test/')).toBe('https://a.test');
		expect(normalizeCanonicalOrigin('https://a.test/x')).toBeNull();
		expect(normalizeTwitterHandle('@a_1')).toBe('@a_1');
		expect(normalizeTwitterHandle('a-b')).toBeNull();
		expect(normalizeRobotsRule('/cart')).toBe('/cart');
		expect(normalizeRobotsRule('/cart\n')).toBe('/cart');
		expect(normalizeRobotsRule('cart')).toBeNull();
	});
});

describe('seoWriteSchema', () => {
	const valid = sanitizeSeo({});

	it('accepts the defaults', () => {
		expect(seoWriteSchema.safeParse(valid).success).toBe(true);
	});

	it('reports the field that breaks a rule', () => {
		const result = seoWriteSchema.safeParse({ ...valid, titleTemplate: 'no placeholder' });
		expect(result.success).toBe(false);
		expect(result.error?.issues[0]?.path).toEqual(['titleTemplate']);
	});

	it('rejects unsafe image URLs, origins and robots rules', () => {
		expect(
			seoWriteSchema.safeParse({ ...valid, defaultImageUrl: 'javascript:alert(1)' }).success
		).toBe(false);
		expect(
			seoWriteSchema.safeParse({ ...valid, canonicalOrigin: 'https://a.test/path' }).success
		).toBe(false);
		expect(seoWriteSchema.safeParse({ ...valid, robotsDisallow: ['admin'] }).success).toBe(false);
	});

	it('rejects unknown keys and unknown pages', () => {
		expect(seoWriteSchema.safeParse({ ...valid, extra: true }).success).toBe(false);
		expect(
			seoWriteSchema.safeParse({ ...valid, pages: { ...valid.pages, '/nope': {} } }).success
		).toBe(false);
	});
});

describe('privacy policy', () => {
	it('is an article now, so the static SEO page keys no longer include it', () => {
		expect(SEO_PAGE_KEYS).not.toContain('/privacy-policy');
	});

	it('drops a stored SEO override for /privacy-policy', () => {
		const seo = sanitizeSeo({
			pages: {
				'/privacy-policy': { title: 'Old', description: '', imageUrl: null, noindex: true }
			}
		});
		expect(seo.pages).not.toHaveProperty('/privacy-policy');
	});
});
