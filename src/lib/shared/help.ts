/**
 * Help center content a superadmin edits at `/admin/super/help`. Pure and dependency-free so the
 * sanitizer, the write schema, the public and admin routes, the storefront and the tests share one
 * definition. Stored under the `help` key of the site settings as one JSON value.
 */
import { isSeoImageUrl } from './seo.ts';

/** Key of the help row in the site settings table. */
export const HELP_SETTING_KEY = 'help';

export type HelpLocale = 'id' | 'en';

/** `id` and `en` are both required for published content; `localize` falls back to `id` defensively. */
export interface Localized {
	id: string;
	en: string;
}

export const HELP_ICONS = [
	'truck',
	'shield-check',
	'rotate-ccw',
	'map-pin',
	'credit-card',
	'life-buoy',
	'package',
	'circle-help',
	'info',
	'mail',
	'phone',
	'message-circle'
] as const;
export type HelpIcon = (typeof HELP_ICONS)[number];

export interface HelpLink {
	label: Localized;
	/** `/path` or an https URL. */
	href: string;
}

export interface HelpTopic {
	id: string;
	icon: HelpIcon;
	title: Localized;
	description: Localized;
	href: string;
}

export interface HelpFaqCategory {
	id: string;
	label: Localized;
}

export interface HelpFaq {
	id: string;
	categoryId: string;
	question: Localized;
	answer: Localized;
}

export interface HelpImage {
	/** `isSeoImageUrl` rule: https URL or a root-relative path. */
	url: string;
	alt: Localized;
}

export type HelpBlock =
	| { type: 'heading'; text: Localized }
	| { type: 'paragraph'; text: Localized }
	| { type: 'list'; style: 'bullet' | 'check' | 'cross'; items: Localized[] }
	| { type: 'steps'; items: { title: Localized; description: Localized }[] }
	| { type: 'callout'; tone: 'info' | 'warning'; text: Localized }
	| { type: 'faq'; items: { question: Localized; answer: Localized }[] }
	| { type: 'cards'; items: { icon: HelpIcon; title: Localized; body: Localized }[] }
	/** Live from `site.shipping`; no stored data. */
	| { type: 'shippingRates' }
	| { type: 'cta'; title: Localized; body: Localized; primary: HelpLink; secondary?: HelpLink }
	| { type: 'image'; url: string; alt: Localized; caption: Localized | null };

export interface HelpArticle {
	/** UUID from `newId()`, set on create, never changes. */
	id: string;
	/** Set on create, never changes (see `findLockedSlugs`). */
	slug: string;
	published: boolean;
	icon: HelpIcon;
	title: Localized;
	summary: Localized;
	/** Hero and article cards, and `og:image`. */
	coverImage: HelpImage | null;
	seoTitle: Localized | null;
	/** null = use the title and summary. */
	seoDescription: Localized | null;
	blocks: HelpBlock[];
}

export interface HelpHome {
	hero: { badge: Localized; title: Localized; subtitle: Localized; searchPlaceholder: Localized };
	topics: HelpTopic[];
	faqCategories: HelpFaqCategory[];
	faqs: HelpFaq[];
	/** Contact values (phone, email, WhatsApp) come from `site.contact`, not from here. */
	contact: {
		title: Localized;
		body: Localized;
		showWhatsapp: boolean;
		showEmail: boolean;
		showPhone: boolean;
		primaryCta: HelpLink;
		secondaryCta: HelpLink;
	};
	emptyState: Localized;
}

/**
 * The "Terms & Policies" block of the storefront footer. Shown only when it has a title and at
 * least one link; otherwise the storefront keeps its built-in links.
 */
export interface HelpFooter {
	title: Localized;
	links: HelpLink[];
}

export interface HelpContent {
	home: HelpHome;
	articles: HelpArticle[];
	footer: HelpFooter;
}

/** Limits from the plan's section 3.4. Lengths are per locale. */
export const HELP_LIMITS = {
	topics: 12,
	faqCategories: 10,
	faqs: 60,
	articles: 20,
	blocks: 40,
	/** Items per list, steps, cards and faq block. */
	items: 30,
	/** Titles, labels and questions. */
	shortText: 120,
	/** Paragraphs and answers. */
	longText: 1200,
	/** Summaries, topic and CTA descriptions, contact bodies, captions. */
	summary: 300,
	seoTitle: 70,
	seoDescription: 300,
	href: 500,
	slug: 60,
	id: 40,
	imageUrl: 500,
	imageAlt: 120,
	imageCaption: 300,
	/** Links in the footer's terms block. */
	footerLinks: 8,
	/** Whole JSON body, checked on PUT. */
	payloadBytes: 200 * 1024
} as const;

/** Slugs that would collide with the help routes. */
export const RESERVED_HELP_SLUGS = ['index', 'new', 'help'] as const;
export const HELP_SLUG_PATTERN = /^[a-z0-9-]{1,60}$/;
/** The privacy policy is an article too, but it is served at its own public path. */
export const PRIVACY_POLICY_SLUG = 'privacy-policy';
/** Topic, category and FAQ ids. */
export const HELP_ITEM_ID_PATTERN = /^[a-z0-9-]{1,40}$/;
export const HELP_ARTICLE_ID_PATTERN =
	/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export const EMPTY_HELP: HelpContent = {
	home: {
		hero: {
			badge: { id: '', en: '' },
			title: { id: '', en: '' },
			subtitle: { id: '', en: '' },
			searchPlaceholder: { id: '', en: '' }
		},
		topics: [],
		faqCategories: [],
		faqs: [],
		contact: {
			title: { id: '', en: '' },
			body: { id: '', en: '' },
			showWhatsapp: false,
			showEmail: false,
			showPhone: false,
			// Placeholder hrefs keep the clear-all payload valid; the labels stay empty.
			primaryCta: { label: { id: '', en: '' }, href: '/' },
			secondaryCta: { label: { id: '', en: '' }, href: '/' }
		},
		emptyState: { id: '', en: '' }
	},
	articles: [],
	footer: { title: { id: '', en: '' }, links: [] }
};

/** A fresh deep copy of `EMPTY_HELP`, safe to mutate. */
export function emptyHelp(): HelpContent {
	return structuredClone(EMPTY_HELP);
}

export function emptyLocalized(): Localized {
	return { id: '', en: '' };
}

/**
 * Public path of an article: `/privacy-policy` for the privacy policy, else `/help/<slug>`. Every
 * link, sitemap entry and breadcrumb to an article goes through here.
 */
export function articlePath(slug: string): string {
	return slug === PRIVACY_POLICY_SLUG ? '/privacy-policy' : `/help/${slug}`;
}

/** English when it is filled in, otherwise Indonesian. */
export function localize(text: Localized, locale: HelpLocale): string {
	if (locale === 'en' && text.en.trim() !== '') return text.en;
	return text.id;
}

/**
 * `/path` (not `//`) or an absolute https URL, at most `HELP_LIMITS.href` characters, with no
 * whitespace and no backslash (browsers read `/\host` as `//host`).
 */
export function isHelpHref(href: string): boolean {
	if (href.length === 0 || href.length > HELP_LIMITS.href) return false;
	if (/[\s\\]/.test(href)) return false;
	if (href.startsWith('/')) return !href.startsWith('//');
	try {
		return new URL(href).protocol === 'https:';
	} catch {
		return false;
	}
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Strings are cleaned and capped: control characters become spaces, CRLF becomes LF, and newlines
 * are kept only when `multiline` is set. Non-strings read as ''.
 */
function clean(value: unknown, max: number, multiline = false): string {
	if (typeof value !== 'string') return '';
	const normalized = value
		.replace(/\r\n?/g, '\n')
		.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ' ');
	const flat = multiline ? normalized : normalized.replace(/\n/g, ' ');
	return flat.trim().slice(0, max).trim();
}

/** A translation pair; a missing or non-object value reads as two empty strings. */
function localized(value: unknown, max: number, multiline = false): Localized {
	if (!isRecord(value)) return emptyLocalized();
	return { id: clean(value.id, max, multiline), en: clean(value.en, max, multiline) };
}

/** Localized text that may be absent (SEO overrides, captions). */
function optionalLocalized(value: unknown, max: number, multiline = false): Localized | null {
	if (!isRecord(value)) return null;
	return localized(value, max, multiline);
}

function isNonEmptyLocalized(value: Localized): boolean {
	return value.id.trim() !== '' || value.en.trim() !== '';
}

function imageUrl(value: unknown): string | null {
	if (typeof value !== 'string') return null;
	const url = value.trim();
	return isSeoImageUrl(url) ? url : null;
}

function href(value: unknown): string | null {
	if (typeof value !== 'string') return null;
	const trimmed = value.trim();
	return isHelpHref(trimmed) ? trimmed : null;
}

function link(value: unknown): HelpLink | null {
	if (!isRecord(value)) return null;
	const target = href(value.href);
	if (target === null) return null;
	return { label: localized(value.label, HELP_LIMITS.shortText), href: target };
}

function isIcon(value: unknown): value is HelpIcon {
	return typeof value === 'string' && (HELP_ICONS as readonly string[]).includes(value);
}

function isItemId(value: unknown): value is string {
	return typeof value === 'string' && HELP_ITEM_ID_PATTERN.test(value);
}

/**
 * Maps each raw entry through `parse` (null drops it), keeps the first of each duplicate key and
 * caps the result. Non-arrays read as an empty list.
 */
function list<T>(
	value: unknown,
	max: number,
	parse: (entry: unknown) => T | null,
	key?: (item: T) => string
): T[] {
	if (!Array.isArray(value)) return [];
	const seen = new Set<string>();
	const out: T[] = [];
	for (const entry of value) {
		const item = parse(entry);
		if (item === null) continue;
		if (key) {
			const k = key(item);
			if (seen.has(k)) continue;
			seen.add(k);
		}
		out.push(item);
		if (out.length >= max) break;
	}
	return out;
}

/** Entries of a list that must be objects; anything else is dropped. */
function records(value: unknown, max: number): Record<string, unknown>[] {
	return list(value, max, (entry) => (isRecord(entry) ? entry : null));
}

function sanitizeTopic(value: unknown): HelpTopic | null {
	if (!isRecord(value) || !isItemId(value.id) || !isIcon(value.icon)) return null;
	const target = href(value.href);
	if (target === null) return null;
	return {
		id: value.id,
		icon: value.icon,
		title: localized(value.title, HELP_LIMITS.shortText),
		description: localized(value.description, HELP_LIMITS.summary),
		href: target
	};
}

function sanitizeCategory(value: unknown): HelpFaqCategory | null {
	if (!isRecord(value) || !isItemId(value.id)) return null;
	return { id: value.id, label: localized(value.label, HELP_LIMITS.shortText) };
}

function sanitizeFaq(value: unknown, categoryIds: ReadonlySet<string>): HelpFaq | null {
	if (!isRecord(value) || !isItemId(value.id)) return null;
	if (typeof value.categoryId !== 'string' || !categoryIds.has(value.categoryId)) return null;
	return {
		id: value.id,
		categoryId: value.categoryId,
		question: localized(value.question, HELP_LIMITS.shortText),
		answer: localized(value.answer, HELP_LIMITS.longText, true)
	};
}

function sanitizeFooter(value: unknown): HelpFooter {
	const source = isRecord(value) ? value : {};
	return {
		title: localized(source.title, HELP_LIMITS.shortText),
		links: list(source.links, HELP_LIMITS.footerLinks, link)
	};
}

function sanitizeHome(value: unknown): HelpHome {
	const source = isRecord(value) ? value : {};
	const hero = isRecord(source.hero) ? source.hero : {};
	const contact = isRecord(source.contact) ? source.contact : {};
	const defaults = emptyHelp().home;

	const faqCategories = list(
		source.faqCategories,
		HELP_LIMITS.faqCategories,
		sanitizeCategory,
		(category) => category.id
	);
	const categoryIds = new Set(faqCategories.map((category) => category.id));

	return {
		hero: {
			badge: localized(hero.badge, HELP_LIMITS.shortText),
			title: localized(hero.title, HELP_LIMITS.shortText),
			subtitle: localized(hero.subtitle, HELP_LIMITS.summary),
			searchPlaceholder: localized(hero.searchPlaceholder, HELP_LIMITS.shortText)
		},
		topics: list(source.topics, HELP_LIMITS.topics, sanitizeTopic, (topic) => topic.id),
		faqCategories,
		faqs: list(
			source.faqs,
			HELP_LIMITS.faqs,
			(entry) => sanitizeFaq(entry, categoryIds),
			(faq) => faq.id
		),
		contact: {
			title: localized(contact.title, HELP_LIMITS.shortText),
			body: localized(contact.body, HELP_LIMITS.summary),
			showWhatsapp: contact.showWhatsapp === true,
			showEmail: contact.showEmail === true,
			showPhone: contact.showPhone === true,
			primaryCta: link(contact.primaryCta) ?? defaults.contact.primaryCta,
			secondaryCta: link(contact.secondaryCta) ?? defaults.contact.secondaryCta
		},
		emptyState: localized(source.emptyState, HELP_LIMITS.summary)
	};
}

function sanitizeBlock(value: unknown): HelpBlock | null {
	if (!isRecord(value) || typeof value.type !== 'string') return null;
	const items = (max: number) => records(value.items, max);

	switch (value.type) {
		case 'heading':
			return { type: 'heading', text: localized(value.text, HELP_LIMITS.shortText) };
		case 'paragraph':
			return { type: 'paragraph', text: localized(value.text, HELP_LIMITS.longText, true) };
		case 'list': {
			const style = value.style;
			if (style !== 'bullet' && style !== 'check' && style !== 'cross') return null;
			return {
				type: 'list',
				style,
				items: list(value.items, HELP_LIMITS.items, (entry) =>
					isRecord(entry) ? localized(entry, HELP_LIMITS.summary) : null
				)
			};
		}
		case 'steps':
			return {
				type: 'steps',
				items: items(HELP_LIMITS.items).map((item) => ({
					title: localized(item.title, HELP_LIMITS.shortText),
					description: localized(item.description, HELP_LIMITS.longText, true)
				}))
			};
		case 'callout': {
			const tone = value.tone;
			if (tone !== 'info' && tone !== 'warning') return null;
			return { type: 'callout', tone, text: localized(value.text, HELP_LIMITS.longText, true) };
		}
		case 'faq':
			return {
				type: 'faq',
				items: items(HELP_LIMITS.items).map((item) => ({
					question: localized(item.question, HELP_LIMITS.shortText),
					answer: localized(item.answer, HELP_LIMITS.longText, true)
				}))
			};
		case 'cards':
			return {
				type: 'cards',
				items: items(HELP_LIMITS.items).flatMap((item) =>
					isIcon(item.icon)
						? [
								{
									icon: item.icon,
									title: localized(item.title, HELP_LIMITS.shortText),
									body: localized(item.body, HELP_LIMITS.summary)
								}
							]
						: []
				)
			};
		case 'shippingRates':
			return { type: 'shippingRates' };
		case 'cta': {
			const primary = link(value.primary);
			if (primary === null) return null;
			const secondary = link(value.secondary);
			return {
				type: 'cta',
				title: localized(value.title, HELP_LIMITS.shortText),
				body: localized(value.body, HELP_LIMITS.summary),
				primary,
				...(secondary ? { secondary } : {})
			};
		}
		case 'image': {
			const url = imageUrl(value.url);
			if (url === null) return null;
			return {
				type: 'image',
				url,
				alt: localized(value.alt, HELP_LIMITS.imageAlt),
				caption: optionalLocalized(value.caption, HELP_LIMITS.imageCaption)
			};
		}
		default:
			return null;
	}
}

function sanitizeArticle(value: unknown): HelpArticle | null {
	if (!isRecord(value)) return null;
	if (typeof value.id !== 'string' || !HELP_ARTICLE_ID_PATTERN.test(value.id)) return null;
	if (typeof value.slug !== 'string' || !isHelpSlug(value.slug)) return null;
	if (!isIcon(value.icon)) return null;

	const coverSource = isRecord(value.coverImage) ? value.coverImage : null;
	const coverUrl = coverSource ? imageUrl(coverSource.url) : null;

	return {
		id: value.id,
		slug: value.slug,
		published: value.published === true,
		icon: value.icon,
		title: localized(value.title, HELP_LIMITS.shortText),
		summary: localized(value.summary, HELP_LIMITS.summary),
		coverImage:
			coverSource && coverUrl !== null
				? { url: coverUrl, alt: localized(coverSource.alt, HELP_LIMITS.imageAlt) }
				: null,
		seoTitle: optionalLocalized(value.seoTitle, HELP_LIMITS.seoTitle),
		seoDescription: optionalLocalized(value.seoDescription, HELP_LIMITS.seoDescription),
		blocks: list(value.blocks, HELP_LIMITS.blocks, sanitizeBlock)
	};
}

export function isHelpSlug(value: string): boolean {
	return (
		HELP_SLUG_PATTERN.test(value) && !(RESERVED_HELP_SLUGS as readonly string[]).includes(value)
	);
}

/**
 * Coerces a stored (or submitted) value into a `HelpContent`. Never throws. A non-object gives
 * `EMPTY_HELP`. An invalid topic, category, FAQ, article or block is dropped alone, and nothing is
 * replaced with copy. Missing translations are kept, so drafts keep their gaps.
 */
export function sanitizeHelp(value: unknown): HelpContent {
	if (!isRecord(value)) return emptyHelp();
	const articles = list(
		value.articles,
		HELP_LIMITS.articles,
		sanitizeArticle,
		(article) => article.id
	);
	const slugs = new Set<string>();
	const unique = articles.filter((article) => {
		if (slugs.has(article.slug)) return false;
		slugs.add(article.slug);
		return true;
	});
	return { home: sanitizeHome(value.home), articles: unique, footer: sanitizeFooter(value.footer) };
}

/** Only published articles, for the public payload. */
export function publishedHelp(content: HelpContent): HelpContent {
	return { ...content, articles: content.articles.filter((article) => article.published) };
}

/**
 * Dotted paths of every empty `id` or `en` that blocks publishing. The home is always checked; an
 * article only when `published`. Null optional fields (SEO overrides, cover image, caption, secondary
 * CTA) are skipped.
 */
export function helpMissingTranslations(
	content: HelpContent
): { path: string; locale: HelpLocale }[] {
	const missing: { path: string; locale: HelpLocale }[] = [];
	const check = (path: string, text: Localized) => {
		if (text.id.trim() === '') missing.push({ path: `${path}.id`, locale: 'id' });
		if (text.en.trim() === '') missing.push({ path: `${path}.en`, locale: 'en' });
	};

	const { home, footer } = content;
	// The footer is checked only once it has something in it: an empty footer means "use the
	// built-in links", so it must stay saveable.
	if (isNonEmptyLocalized(footer.title) || footer.links.length > 0) {
		check('footer.title', footer.title);
		footer.links.forEach((link, i) => check(`footer.links.${i}.label`, link.label));
	}
	check('home.hero.badge', home.hero.badge);
	check('home.hero.title', home.hero.title);
	check('home.hero.subtitle', home.hero.subtitle);
	check('home.hero.searchPlaceholder', home.hero.searchPlaceholder);
	home.topics.forEach((topic, i) => {
		check(`home.topics.${i}.title`, topic.title);
		check(`home.topics.${i}.description`, topic.description);
	});
	home.faqCategories.forEach((category, i) =>
		check(`home.faqCategories.${i}.label`, category.label)
	);
	home.faqs.forEach((faq, i) => {
		check(`home.faqs.${i}.question`, faq.question);
		check(`home.faqs.${i}.answer`, faq.answer);
	});
	check('home.contact.title', home.contact.title);
	check('home.contact.body', home.contact.body);
	check('home.contact.primaryCta.label', home.contact.primaryCta.label);
	check('home.contact.secondaryCta.label', home.contact.secondaryCta.label);
	check('home.emptyState', home.emptyState);

	content.articles.forEach((article, a) => {
		if (!article.published) return;
		const base = `articles.${a}`;
		check(`${base}.title`, article.title);
		check(`${base}.summary`, article.summary);
		if (article.coverImage) check(`${base}.coverImage.alt`, article.coverImage.alt);
		if (article.seoTitle) check(`${base}.seoTitle`, article.seoTitle);
		if (article.seoDescription) check(`${base}.seoDescription`, article.seoDescription);
		article.blocks.forEach((block, b) => checkBlock(`${base}.blocks.${b}`, block, check));
	});

	return missing;
}

function checkBlock(
	path: string,
	block: HelpBlock,
	check: (path: string, text: Localized) => void
): void {
	switch (block.type) {
		case 'heading':
		case 'paragraph':
			check(`${path}.text`, block.text);
			return;
		case 'callout':
			check(`${path}.text`, block.text);
			return;
		case 'list':
			block.items.forEach((item, i) => check(`${path}.items.${i}`, item));
			return;
		case 'steps':
			block.items.forEach((item, i) => {
				check(`${path}.items.${i}.title`, item.title);
				check(`${path}.items.${i}.description`, item.description);
			});
			return;
		case 'faq':
			block.items.forEach((item, i) => {
				check(`${path}.items.${i}.question`, item.question);
				check(`${path}.items.${i}.answer`, item.answer);
			});
			return;
		case 'cards':
			block.items.forEach((item, i) => {
				check(`${path}.items.${i}.title`, item.title);
				check(`${path}.items.${i}.body`, item.body);
			});
			return;
		case 'shippingRates':
			return;
		case 'cta':
			check(`${path}.title`, block.title);
			check(`${path}.body`, block.body);
			check(`${path}.primary.label`, block.primary.label);
			if (block.secondary) check(`${path}.secondary.label`, block.secondary.label);
			return;
		case 'image':
			check(`${path}.alt`, block.alt);
			if (block.caption) check(`${path}.caption`, block.caption);
			return;
	}
}

/**
 * True when the content has no items and no text at all. The clear-all save is the one payload
 * allowed to leave every translation empty.
 */
export function isEmptyHelp(content: HelpContent): boolean {
	const { home } = content;
	return (
		content.articles.length === 0 &&
		content.footer.links.length === 0 &&
		!isNonEmptyLocalized(content.footer.title) &&
		home.topics.length === 0 &&
		home.faqCategories.length === 0 &&
		home.faqs.length === 0 &&
		![
			home.hero.badge,
			home.hero.title,
			home.hero.subtitle,
			home.hero.searchPlaceholder,
			home.contact.title,
			home.contact.body,
			home.contact.primaryCta.label,
			home.contact.secondaryCta.label,
			home.emptyState
		].some(isNonEmptyLocalized)
	);
}

/**
 * Stored articles whose `id` is kept but whose `slug` changed. Returns dotted paths in `next`
 * (`articles.N.slug`). Deleting an article and creating a new one with the same slug is allowed,
 * because the new article has a new id.
 */
export function findLockedSlugs(stored: HelpContent, next: HelpContent): string[] {
	const slugById = new Map(stored.articles.map((article) => [article.id, article.slug]));
	return next.articles.flatMap((article, index) => {
		const previous = slugById.get(article.id);
		return previous !== undefined && previous !== article.slug ? [`articles.${index}.slug`] : [];
	});
}
