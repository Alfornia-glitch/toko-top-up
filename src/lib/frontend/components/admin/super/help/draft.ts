/**
 * Pure helpers for the help editor: draft copies, the saved-form normalisation (`tidyHelp`), id and
 * slug generation, block factories and list moves. No Svelte imports, so they are easy to reason
 * about and test.
 */
import {
	HELP_LIMITS,
	emptyHelp,
	emptyLocalized,
	helpMissingTranslations,
	type HelpArticle,
	type HelpBlock,
	type HelpContent,
	type HelpLink,
	type Localized
} from '#shared/help.ts';

export const BLOCK_TYPES = [
	'heading',
	'paragraph',
	'list',
	'steps',
	'callout',
	'faq',
	'cards',
	'shippingRates',
	'cta',
	'image'
] as const;
export type BlockType = (typeof BLOCK_TYPES)[number];

/** What a confirm dialog asks before a destructive or bulk action runs. */
export interface ConfirmSpec {
	title: string;
	description: string;
	confirmLabel: string;
	destructive?: boolean;
	action: () => void | Promise<void>;
}

/** Deep copy that also works on Svelte `$state` proxies (`structuredClone` does not). */
export function clone<T>(value: T): T {
	return JSON.parse(JSON.stringify(value)) as T;
}

function blank(text: Localized | null | undefined): boolean {
	return !text || (text.id.trim() === '' && text.en.trim() === '');
}

/**
 * The content as it is saved. Optional texts left empty become null (SEO overrides, image
 * captions) and a cover without a URL is dropped. The dirty check and the PUT body both use this,
 * so an empty optional field is never reported as a change or a missing translation.
 */
export function tidyHelp(content: HelpContent): HelpContent {
	const copy = clone(content);
	for (const article of copy.articles) {
		if (blank(article.seoTitle)) article.seoTitle = null;
		if (blank(article.seoDescription)) article.seoDescription = null;
		if (article.coverImage && article.coverImage.url.trim() === '') article.coverImage = null;
		for (const block of article.blocks) {
			if (block.type === 'image' && blank(block.caption)) block.caption = null;
		}
	}
	return copy;
}

/** Missing translations as dotted paths, for the header counters and the publish hints. */
export function translationGaps(content: HelpContent) {
	const gaps = helpMissingTranslations(tidyHelp(content));
	return {
		all: gaps,
		en: gaps.filter((gap) => gap.locale === 'en').length,
		id: gaps.filter((gap) => gap.locale === 'id').length
	};
}

/** Missing translations of one article, as if it were published. Paths start with `articles.0.`. */
export function articleGaps(article: HelpArticle): string[] {
	const empty = emptyHelp();
	const content = tidyHelp({
		home: empty.home,
		footer: empty.footer,
		articles: [{ ...article, published: true }]
	});
	return helpMissingTranslations(content)
		.map((gap) => gap.path)
		.filter((path) => path.startsWith('articles.0.'));
}

export function slugify(text: string, max: number): string {
	return text
		.normalize('NFKD')
		.replace(/[̀-ͯ]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, max)
		.replace(/-+$/, '');
}

/** An item id (topic, category, FAQ) from text, made unique against `taken` with `-2`, `-3`... */
export function uniqueId(text: string, taken: string[], fallback: string): string {
	const used = new Set(taken);
	const root = slugify(text, HELP_LIMITS.id) || fallback;
	let candidate = root;
	for (let n = 2; used.has(candidate); n++) {
		const suffix = `-${n}`;
		candidate = `${root.slice(0, HELP_LIMITS.id - suffix.length)}${suffix}`;
	}
	return candidate;
}

export function newArticle(): HelpArticle {
	return {
		id: crypto.randomUUID(),
		slug: '',
		published: false,
		icon: 'info',
		title: emptyLocalized(),
		summary: emptyLocalized(),
		coverImage: null,
		seoTitle: null,
		seoDescription: null,
		blocks: []
	};
}

export function newFooterLink(): HelpLink {
	return { label: emptyLocalized(), href: '/' };
}

export function newBlock(type: BlockType): HelpBlock {
	switch (type) {
		case 'heading':
		case 'paragraph':
			return { type, text: emptyLocalized() };
		case 'list':
			return { type, style: 'bullet', items: [] };
		case 'steps':
			return { type, items: [] };
		case 'callout':
			return { type, tone: 'info', text: emptyLocalized() };
		case 'faq':
			return { type, items: [] };
		case 'cards':
			return { type, items: [] };
		case 'shippingRates':
			return { type };
		case 'cta':
			return {
				type,
				title: emptyLocalized(),
				body: emptyLocalized(),
				primary: { label: emptyLocalized(), href: '/' }
			};
		case 'image':
			return { type, url: '', alt: emptyLocalized(), caption: emptyLocalized() };
	}
}

/** Swaps the item at `index` with its neighbour. Does nothing at the ends. */
export function moveItem<T>(list: T[], index: number, delta: -1 | 1): void {
	const target = index + delta;
	if (target < 0 || target >= list.length) return;
	[list[index], list[target]] = [list[target], list[index]];
}

/** The `articles.N` index of a dotted error path, or -1. */
export function articleIndexOf(path: string): number {
	const match = /^articles\.(\d+)/.exec(path);
	return match ? Number(match[1]) : -1;
}
