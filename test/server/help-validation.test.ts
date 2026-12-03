import { describe, expect, it } from 'vitest';
import { helpWriteSchema } from '#lib/server/http/admin-validation.ts';
import {
	EMPTY_HELP,
	HELP_LIMITS,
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

/** Dotted paths of the zod issues, the same keys the route returns in `details`. */
function issuePaths(value: unknown): string[] {
	const result = helpWriteSchema.safeParse(value);
	if (result.success) return [];
	return result.error.issues.map((issue) => issue.path.join('.'));
}

describe('helpWriteSchema', () => {
	it('accepts the clear-all payload and a complete content set', () => {
		expect(helpWriteSchema.safeParse(EMPTY_HELP).success).toBe(true);
		expect(helpWriteSchema.safeParse(content()).success).toBe(true);
	});

	it('rejects extra keys at the top, in the home and in an article', () => {
		expect(issuePaths({ ...content(), extra: true })).not.toEqual([]);
		expect(issuePaths({ ...content(), home: { ...filledHome(), extra: true } })).not.toEqual([]);
		expect(
			issuePaths(content({ articles: [{ ...article(), extra: true } as HelpArticle] }))
		).not.toEqual([]);
	});

	it('rejects an unknown block type', () => {
		const bad = content({
			articles: [
				article({
					blocks: [{ type: 'video', src: 'x' } as unknown as HelpArticle['blocks'][number]]
				})
			]
		});
		expect(issuePaths(bad)).not.toEqual([]);
	});

	it('rejects more FAQs than the limit', () => {
		const home = filledHome();
		home.faqs = Array.from({ length: HELP_LIMITS.faqs + 1 }, (_, i) => ({
			...home.faqs[0],
			id: `q${i}`
		}));
		expect(issuePaths({ ...content(), home })).toContain('home.faqs');
	});

	it('reports duplicate article slugs at the second article', () => {
		const bad = content({
			articles: [article(), article({ id: OTHER_ID })]
		});
		expect(issuePaths(bad)).toEqual(['articles.1.slug']);
	});

	it('reports duplicate topic ids and unknown FAQ categories at their paths', () => {
		const home = filledHome();
		home.topics = [home.topics[0], { ...home.topics[0], href: '/other' }];
		home.faqs = [{ ...home.faqs[0], categoryId: 'missing' }];

		const paths = issuePaths({ ...content(), home });
		expect(paths).toContain('home.topics.1.id');
		expect(paths).toContain('home.faqs.0.categoryId');
	});

	it('rejects reserved, uppercase and overlong slugs', () => {
		for (const slug of ['new', 'Shipping', 'a'.repeat(HELP_LIMITS.slug + 1)]) {
			expect(issuePaths(content({ articles: [article({ slug })] }))).toEqual(['articles.0.slug']);
		}
	});

	it('rejects an article id that is not a lowercase UUID', () => {
		expect(issuePaths(content({ articles: [article({ id: 'shipping' })] }))).toEqual([
			'articles.0.id'
		]);
	});

	it('rejects a topic href that is not a root path or https URL', () => {
		const home = filledHome();
		home.topics[0].href = 'javascript:alert(1)';
		expect(issuePaths({ ...content(), home })).toEqual(['home.topics.0.href']);
	});

	it('rejects an image URL that is not https or a root path', () => {
		const bad = content({
			articles: [
				article({
					blocks: [{ type: 'image', url: '//cdn.example/x.png', alt: t('a', 'a'), caption: null }]
				})
			]
		});
		expect(issuePaths(bad)).toEqual(['articles.0.blocks.0.url']);
	});

	it('rejects a title over the short-text limit', () => {
		const long = 'x'.repeat(HELP_LIMITS.shortText + 1);
		expect(issuePaths(content({ articles: [article({ title: t(long, 'ok') })] }))).toEqual([
			'articles.0.title.id'
		]);
	});

	it('rejects more topics than the limit', () => {
		const home = filledHome();
		home.topics = Array.from({ length: HELP_LIMITS.topics + 1 }, (_, i) => ({
			...home.topics[0],
			id: `topic-${i}`
		}));
		expect(issuePaths({ ...content(), home })).toContain('home.topics');
	});
});

describe('helpWriteSchema publish rule', () => {
	it('rejects a published article with an empty English title at its path', () => {
		const bad = content({ articles: [article({ title: t('Pengiriman', '') })] });
		expect(issuePaths(bad)).toEqual(['articles.0.title.en']);
	});

	it('accepts the same article when it is a draft', () => {
		const draft = content({
			articles: [article({ published: false, title: t('Pengiriman', ''), blocks: [] })]
		});
		expect(helpWriteSchema.safeParse(draft).success).toBe(true);
	});

	it('rejects an empty block text and an empty image alt on a published article', () => {
		const bad = content({
			articles: [
				article({
					coverImage: { url: '/x.png', alt: t('Sampul', '') },
					blocks: [{ type: 'paragraph', text: t('Teks', '') }]
				})
			]
		});
		expect(issuePaths(bad)).toEqual([
			'articles.0.coverImage.alt.en',
			'articles.0.blocks.0.text.en'
		]);
	});

	it('rejects a home hero or FAQ with an empty id or English text', () => {
		const home = filledHome();
		home.hero.title = t('', 'Help center');
		home.faqs[0].answer = t('Jawab', '');

		expect(issuePaths({ ...content(), home })).toEqual(
			expect.arrayContaining(['home.hero.title.id', 'home.faqs.0.answer.en'])
		);
	});

	it('does not apply the publish rule to the clear-all payload', () => {
		const cleared = { ...EMPTY_HELP, articles: [] };
		expect(helpWriteSchema.safeParse(cleared).success).toBe(true);
	});
});

describe('helpWriteSchema footer', () => {
	it('accepts an empty footer, so the storefront keeps its built-in links', () => {
		expect(helpWriteSchema.safeParse(content({ footer: EMPTY_HELP.footer })).success).toBe(true);
	});

	it('rejects a footer with more than the link limit', () => {
		const links = Array.from({ length: HELP_LIMITS.footerLinks + 1 }, () => ({
			label: t('Bantuan', 'Help'),
			href: '/help'
		}));
		expect(issuePaths(content({ footer: { ...filledFooter(), links } }))).toEqual(['footer.links']);
	});

	it('rejects a footer link with an unsafe href', () => {
		const footer = filledFooter();
		footer.links[0].href = 'javascript:alert(1)';
		expect(issuePaths(content({ footer }))).toEqual(['footer.links.0.href']);
	});

	it('requires both translations once the footer has a title or a link', () => {
		const footer = filledFooter();
		footer.title = t('Syarat', '');
		expect(issuePaths(content({ footer }))).toEqual(['footer.title.en']);
	});
});
