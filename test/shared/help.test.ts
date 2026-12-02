import { describe, expect, it } from 'vitest';
import {
	EMPTY_HELP,
	HELP_ARTICLE_ID_PATTERN,
	HELP_LIMITS,
	articlePath,
	emptyHelp,
	findLockedSlugs,
	helpMissingTranslations,
	isEmptyHelp,
	isHelpHref,
	isHelpSlug,
	localize,
	publishedHelp,
	sanitizeHelp,
	type HelpArticle,
	type HelpContent,
	type HelpFooter,
	type Localized
} from '#shared/help.ts';

const t = (id: string, en: string): Localized => ({ id, en });

const ARTICLE_ID = '0b6f3a4e-5c2d-4f1a-9b8e-123456789abc';
const OTHER_ID = '1c7e4b5f-6d3e-4a2b-8c9f-23456789abcd';

function article(overrides: Partial<HelpArticle> = {}): HelpArticle {
	return {
		id: ARTICLE_ID,
		slug: 'shipping',
		published: true,
		icon: 'truck',
		title: t('Pengiriman', 'Shipping'),
		summary: t('Ringkasan', 'Summary'),
		coverImage: null,
		seoTitle: null,
		seoDescription: null,
		blocks: [{ type: 'paragraph', text: t('Teks', 'Text') }],
		...overrides
	};
}

function filledHome(): HelpContent['home'] {
	return {
		hero: {
			badge: t('Bantuan', 'Help'),
			title: t('Pusat bantuan', 'Help center'),
			subtitle: t('Sub', 'Sub'),
			searchPlaceholder: t('Cari', 'Search')
		},
		topics: [
			{
				id: 'shipping',
				icon: 'truck',
				title: t('Kirim', 'Ship'),
				description: t('Desk', 'Desc'),
				href: '/help/shipping'
			}
		],
		faqCategories: [{ id: 'general', label: t('Umum', 'General') }],
		faqs: [
			{
				id: 'q1',
				categoryId: 'general',
				question: t('Tanya', 'Question'),
				answer: t('Jawab', 'Answer')
			}
		],
		contact: {
			title: t('Hubungi', 'Contact'),
			body: t('Isi', 'Body'),
			showWhatsapp: true,
			showEmail: true,
			showPhone: false,
			primaryCta: { label: t('Chat', 'Chat'), href: '/help' },
			secondaryCta: { label: t('Surel', 'Mail'), href: 'https://example.com' }
		},
		emptyState: t('Kosong', 'Empty')
	};
}

function filledFooter(): HelpFooter {
	return {
		title: t('Syarat & kebijakan', 'Terms & policies'),
		links: [{ label: t('Privasi', 'Privacy'), href: '/privacy-policy' }]
	};
}

function content(overrides: Partial<HelpContent> = {}): HelpContent {
	return { home: filledHome(), articles: [article()], footer: filledFooter(), ...overrides };
}

describe('sanitizeHelp', () => {
	it('returns the empty content for anything that is not an object', () => {
		for (const value of [undefined, null, 'help', 42, [], true]) {
			expect(sanitizeHelp(value)).toEqual(EMPTY_HELP);
		}
	});

	it('drops an invalid topic alone and never substitutes copy', () => {
		const stored = content();
		stored.home.topics = [
			{ ...filledHome().topics[0] },
			{ ...filledHome().topics[0], id: 'Bad ID' }
		];
		const clean = sanitizeHelp(stored);

		expect(clean.home.topics.map((topic) => topic.id)).toEqual(['shipping']);
		expect(clean.home.hero.title).toEqual(t('Pusat bantuan', 'Help center'));
	});

	it('drops items with javascript: or protocol-relative hrefs', () => {
		const topic = filledHome().topics[0];
		const clean = sanitizeHelp({
			home: {
				topics: [
					{ ...topic, id: 'a', href: 'javascript:alert(1)' },
					{ ...topic, id: 'b', href: '//evil.example' },
					{ ...topic, id: 'c', href: '/ok' }
				]
			}
		});

		expect(clean.home.topics.map((item) => item.id)).toEqual(['c']);
	});

	it('keeps a missing translation so drafts keep their gaps', () => {
		const clean = sanitizeHelp({
			home: { hero: { title: { id: 'Judul', en: '' } } }
		});

		expect(clean.home.hero.title).toEqual({ id: 'Judul', en: '' });
	});

	it('drops unknown keys', () => {
		const clean = sanitizeHelp({ ...content(), extra: 1, home: { ...filledHome(), extra: 2 } });

		expect(clean).not.toHaveProperty('extra');
		expect(clean.home).not.toHaveProperty('extra');
	});

	it('caps topics at the limit', () => {
		const topic = filledHome().topics[0];
		const topics = Array.from({ length: HELP_LIMITS.topics + 1 }, (_, i) => ({
			...topic,
			id: `topic-${i}`
		}));
		expect(sanitizeHelp({ home: { topics } }).home.topics).toHaveLength(HELP_LIMITS.topics);
	});

	it('drops an FAQ whose category does not exist', () => {
		const faq = filledHome().faqs[0];
		const clean = sanitizeHelp({
			home: {
				faqCategories: [{ id: 'general', label: t('Umum', 'General') }],
				faqs: [
					{ ...faq, id: 'ok' },
					{ ...faq, id: 'orphan', categoryId: 'missing' }
				]
			}
		});

		expect(clean.home.faqs.map((item) => item.id)).toEqual(['ok']);
	});

	it('keeps the first of duplicate topic ids', () => {
		const topic = filledHome().topics[0];
		const clean = sanitizeHelp({
			home: {
				topics: [topic, { ...topic, title: t('Kedua', 'Second') }]
			}
		});

		expect(clean.home.topics).toHaveLength(1);
		expect(clean.home.topics[0].title).toEqual(topic.title);
	});

	it('drops articles with reserved, invalid or duplicate slugs and ids', () => {
		const clean = sanitizeHelp({
			articles: [
				article({ slug: 'help' }),
				article({ slug: 'Shipping' }),
				article({ id: 'not-a-uuid', slug: 'fine' }),
				article({ slug: 'shipping' }),
				article({ id: OTHER_ID, slug: 'shipping' })
			]
		});

		expect(clean.articles.map((item) => item.id)).toEqual([ARTICLE_ID]);
	});

	it('clears an invalid cover image URL without dropping the article', () => {
		const clean = sanitizeHelp({
			articles: [article({ coverImage: { url: 'javascript:alert(1)', alt: t('a', 'a') } })]
		});

		expect(clean.articles).toHaveLength(1);
		expect(clean.articles[0].coverImage).toBeNull();
	});

	it('drops a block with an unknown type and a link block with an unsafe href', () => {
		const clean = sanitizeHelp({
			articles: [
				article({
					blocks: [
						{ type: 'video', src: 'x' } as unknown as HelpArticle['blocks'][number],
						{
							type: 'cta',
							title: t('a', 'a'),
							body: t('b', 'b'),
							primary: { label: t('c', 'c'), href: 'javascript:void(0)' }
						} as unknown as HelpArticle['blocks'][number],
						{ type: 'paragraph', text: t('ok', 'ok') }
					]
				})
			]
		});

		expect(clean.articles[0].blocks).toEqual([{ type: 'paragraph', text: t('ok', 'ok') }]);
	});

	it('truncates long text to its limit and strips control characters', () => {
		const clean = sanitizeHelp({
			articles: [article({ title: { id: `a\u0007${'x'.repeat(200)}`, en: 'Title' } })]
		});

		expect(clean.articles[0].title.id).toHaveLength(HELP_LIMITS.shortText);
		expect(clean.articles[0].title.id.startsWith('a ')).toBe(true);
	});

	it('keeps newlines in paragraphs but not in titles', () => {
		const clean = sanitizeHelp({
			articles: [
				article({
					title: t('Satu\nDua', 'One'),
					blocks: [{ type: 'paragraph', text: t('Baris\nBaru', 'Line\nBreak') }]
				})
			]
		});

		expect(clean.articles[0].title.id).toBe('Satu Dua');
		expect(clean.articles[0].blocks[0]).toEqual({
			type: 'paragraph',
			text: t('Baris\nBaru', 'Line\nBreak')
		});
	});
});

describe('localize', () => {
	it('returns English when it is filled in, Indonesian otherwise', () => {
		expect(localize(t('Bahasa', 'English'), 'en')).toBe('English');
		expect(localize(t('Bahasa', 'English'), 'id')).toBe('Bahasa');
	});

	it('falls back to Indonesian when English is empty', () => {
		expect(localize(t('Bahasa', ''), 'en')).toBe('Bahasa');
		expect(localize(t('Bahasa', '   '), 'en')).toBe('Bahasa');
	});
});

describe('isHelpHref', () => {
	it('accepts root paths and https URLs', () => {
		expect(isHelpHref('/help')).toBe(true);
		expect(isHelpHref('/')).toBe(true);
		expect(isHelpHref('https://example.com/a?b=1')).toBe(true);
	});

	it('rejects other schemes, protocol-relative and backslash paths, whitespace and overlong values', () => {
		for (const href of [
			'',
			'//evil.example',
			'/\\evil.example',
			'javascript:alert(1)',
			'http://example.com',
			'mailto:someone@example.com',
			'/a b',
			'https://example.com/a b',
			`/${'a'.repeat(HELP_LIMITS.href)}`
		]) {
			expect(isHelpHref(href)).toBe(false);
		}
	});
});

describe('slug and id rules', () => {
	it('accepts lowercase slugs up to 60 characters', () => {
		expect(isHelpSlug('shipping')).toBe(true);
		expect(isHelpSlug('a'.repeat(HELP_LIMITS.slug))).toBe(true);
	});

	it('rejects uppercase, overlong, empty and reserved slugs', () => {
		expect(isHelpSlug('Shipping')).toBe(false);
		expect(isHelpSlug('a'.repeat(HELP_LIMITS.slug + 1))).toBe(false);
		expect(isHelpSlug('')).toBe(false);
		for (const reserved of ['index', 'new', 'help']) {
			expect(isHelpSlug(reserved)).toBe(false);
		}
	});

	it('requires a lowercase UUID for article ids', () => {
		expect(HELP_ARTICLE_ID_PATTERN.test(crypto.randomUUID())).toBe(true);
		expect(HELP_ARTICLE_ID_PATTERN.test(ARTICLE_ID.toUpperCase())).toBe(false);
		expect(HELP_ARTICLE_ID_PATTERN.test('shipping')).toBe(false);
	});
});

describe('helpMissingTranslations', () => {
	it('reports every empty home field of the empty content', () => {
		const paths = helpMissingTranslations(EMPTY_HELP).map((item) => item.path);

		expect(paths).toContain('home.hero.title.id');
		expect(paths).toContain('home.hero.title.en');
		expect(paths).toContain('home.emptyState.en');
	});

	it('reports a topic gap at its dotted path and locale', () => {
		const stored = content();
		stored.home.topics[0].title = t('Kirim', '');

		expect(helpMissingTranslations(stored)).toEqual([
			{ path: 'home.topics.0.title.en', locale: 'en' }
		]);
	});

	it('checks an article only when it is published', () => {
		const draft = content({ articles: [article({ published: false, title: t('Draf', '') })] });
		const live = content({ articles: [article({ published: true, title: t('Draf', '') })] });

		expect(helpMissingTranslations(draft)).toEqual([]);
		expect(helpMissingTranslations(live)).toEqual([{ path: 'articles.0.title.en', locale: 'en' }]);
	});

	it('reports list items and skips null optional fields', () => {
		const paragraph = { type: 'paragraph' as const, text: t('Teks', 'Text') };
		const stored = content({
			articles: [
				article({ coverImage: null, seoTitle: null, seoDescription: null }),
				article({
					id: OTHER_ID,
					slug: 'returns',
					blocks: [
						paragraph,
						paragraph,
						{ type: 'list', style: 'bullet', items: [t('Satu', '')] },
						{ type: 'image', url: '/x.png', alt: t('Gambar', 'Image'), caption: null }
					]
				})
			]
		});

		expect(helpMissingTranslations(stored)).toEqual([
			{ path: 'articles.1.blocks.2.items.0.en', locale: 'en' }
		]);
	});

	it('reports image alt and caption gaps', () => {
		const stored = content({
			articles: [
				article({
					blocks: [
						{ type: 'image', url: '/x.png', alt: t('Gambar', ''), caption: t('Keterangan', '') }
					]
				})
			]
		});

		expect(helpMissingTranslations(stored).map((item) => item.path)).toEqual([
			'articles.0.blocks.0.alt.en',
			'articles.0.blocks.0.caption.en'
		]);
	});
});

describe('isEmptyHelp', () => {
	it('is true only for content with no items and no text', () => {
		expect(isEmptyHelp(emptyHelp())).toBe(true);
		expect(isEmptyHelp(content())).toBe(false);
		const hero = emptyHelp();
		hero.home.hero.title = t('Judul', '');
		expect(isEmptyHelp(hero)).toBe(false);
	});
});

describe('publishedHelp', () => {
	it('keeps only published articles', () => {
		const stored = content({
			articles: [article(), article({ id: OTHER_ID, slug: 'draft', published: false })]
		});

		expect(publishedHelp(stored).articles.map((item) => item.slug)).toEqual(['shipping']);
		expect(publishedHelp(stored).home).toEqual(stored.home);
	});
});

describe('findLockedSlugs', () => {
	it('reports an article whose id is kept but whose slug changed', () => {
		const stored = content();
		const next = content({ articles: [article({ slug: 'kirim' })] });

		expect(findLockedSlugs(stored, next)).toEqual(['articles.0.slug']);
	});

	it('allows a deleted article and a new article that reuses its slug', () => {
		const stored = content();
		const next = content({ articles: [article({ id: OTHER_ID, slug: 'shipping' })] });

		expect(findLockedSlugs(stored, next)).toEqual([]);
	});

	it('allows a new article with a new slug', () => {
		const next = content({ articles: [article(), article({ id: OTHER_ID, slug: 'returns' })] });

		expect(findLockedSlugs(content(), next)).toEqual([]);
	});
});

describe('emptyHelp', () => {
	it('returns a deep copy that can be mutated safely', () => {
		const copy = emptyHelp();
		copy.home.hero.title.id = 'changed';
		copy.articles.push(article());

		expect(EMPTY_HELP.home.hero.title.id).toBe('');
		expect(EMPTY_HELP.articles).toEqual([]);
	});
});

describe('articlePath', () => {
	it('serves the privacy policy at its own path', () => {
		expect(articlePath('privacy-policy')).toBe('/privacy-policy');
	});

	it('serves every other article under /help', () => {
		expect(articlePath('shipping')).toBe('/help/shipping');
		expect(articlePath('returns-exchanges')).toBe('/help/returns-exchanges');
	});
});

describe('footer', () => {
	it('keeps a valid footer and drops unsafe links', () => {
		const clean = sanitizeHelp({
			footer: {
				title: t('Syarat', 'Terms'),
				links: [
					{ label: t('Privasi', 'Privacy'), href: '/privacy-policy' },
					{ label: t('Buruk', 'Bad'), href: 'javascript:alert(1)' },
					{ label: t('Luar', 'External'), href: 'https://example.com/terms' }
				]
			}
		});

		expect(clean.footer.title).toEqual(t('Syarat', 'Terms'));
		expect(clean.footer.links.map((link) => link.href)).toEqual([
			'/privacy-policy',
			'https://example.com/terms'
		]);
	});

	it('reads stored content without a footer as an empty footer', () => {
		expect(sanitizeHelp({ home: {}, articles: [] }).footer).toEqual({
			title: t('', ''),
			links: []
		});
	});

	it('caps the links at the footer limit', () => {
		const links = Array.from({ length: HELP_LIMITS.footerLinks + 3 }, (_, i) => ({
			label: t(`Tautan ${i}`, `Link ${i}`),
			href: '/help'
		}));
		expect(sanitizeHelp({ footer: { title: t('T', 'T'), links } }).footer.links).toHaveLength(
			HELP_LIMITS.footerLinks
		);
	});

	it('checks the footer only once it has a title or links', () => {
		expect(helpMissingTranslations(content({ footer: emptyHelp().footer }))).toEqual([]);

		const partial = content({ footer: { title: t('Syarat', ''), links: [] } });
		expect(helpMissingTranslations(partial)).toEqual([{ path: 'footer.title.en', locale: 'en' }]);

		const gap = content({
			footer: { title: t('Syarat', 'Terms'), links: [{ label: t('Privasi', ''), href: '/' }] }
		});
		expect(helpMissingTranslations(gap)).toEqual([
			{ path: 'footer.links.0.label.en', locale: 'en' }
		]);
	});

	it('counts a footer with a title or a link as content', () => {
		const titled = emptyHelp();
		titled.footer.title = t('Syarat', '');
		expect(isEmptyHelp(titled)).toBe(false);

		const linked = emptyHelp();
		linked.footer.links.push({ label: t('', ''), href: '/help' });
		expect(isEmptyHelp(linked)).toBe(false);
	});
});
