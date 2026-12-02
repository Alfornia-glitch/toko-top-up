import { z } from 'zod';
import { STORE_NAME_MAX_LENGTH } from '#modules/storefront/index.ts';
import { THEME_MODES } from '#shared/theme.ts';
import { CONTACT_LIMITS, isContactPhone } from '#shared/contact.ts';
import {
	SEO_LIMITS,
	SEO_ORGANIZATION_TYPES,
	SEO_PAGE_KEYS,
	isSeoImageUrl,
	isSeoOgLocale,
	isSeoTemplate,
	normalizeCanonicalOrigin,
	normalizeRobotsRule,
	normalizeTwitterHandle
} from '#shared/seo.ts';
import { MANUAL_PAYMENT_OPTION_IDS } from '#shared/payment-methods.ts';
import {
	HELP_ARTICLE_ID_PATTERN,
	HELP_ICONS,
	HELP_ITEM_ID_PATTERN,
	HELP_LIMITS,
	helpMissingTranslations,
	isEmptyHelp,
	isHelpHref,
	isHelpSlug,
	type HelpContent
} from '#shared/help.ts';

export const paginationSchema = z.object({
	page: z.coerce.number().int().min(1).default(1),
	pageSize: z.coerce.number().int().min(1).max(100).default(25),
	q: z.string().trim().max(200).optional(),
	status: z.string().trim().max(40).optional(),
	sort: z.string().trim().max(40).optional()
});

export const mediaListSchema = paginationSchema.extend({
	folder: z.string().trim().max(40).optional()
});

export type MediaListQuery = z.infer<typeof mediaListSchema>;

export const orderListSchema = paginationSchema.extend({
	paymentStatus: z.string().trim().max(40).optional(),
	fulfillmentStatus: z.string().trim().max(40).optional()
});

const orderStatus = z.enum([
	'pending',
	'paid',
	'processing',
	'shipped',
	'delivered',
	'cancelled',
	'refunded'
]);

export const orderUpdateSchema = z.object({
	status: orderStatus.optional(),
	paymentStatus: z.enum(['pending', 'paid', 'refunded']).optional(),
	fulfillmentStatus: z.enum(['unfulfilled', 'partial', 'fulfilled']).optional(),
	trackingNumber: z.string().trim().max(200).nullable().optional(),
	carrier: z.string().trim().max(150).nullable().optional(),
	estimatedDeliveryAt: z.string().datetime().nullable().optional(),
	note: z.string().trim().min(1).max(2000).optional()
});

export const orderSettleSchema = z.object({
	paymentId: z.string().min(1).max(100).optional(),
	reference: z.string().trim().max(200).optional().nullable(),
	method: z.enum(['cash', 'bank_transfer', 'other']).optional(),
	note: z.string().trim().max(2000).optional().nullable()
});

export const shipmentCreateSchema = z.object({
	carrier: z.string().trim().min(1).max(150),
	/** Optional: self delivery has no tracking number. */
	trackingNumber: z.string().trim().max(200).optional(),
	/** `processing` = packed, not yet handed over. Defaults to `shipped` on the server. */
	status: z.enum(['processing', 'shipped']).optional()
});

/** Statuses an admin can set on a manual shipment (`pending` is only used when a shipment is created). */
const manualShipmentStatus = z.enum([
	'processing',
	'shipped',
	'in_transit',
	'out_for_delivery',
	'delivered',
	'returned',
	'problem',
	'cancelled'
]);

export const shipmentManualUpdateSchema = z.object({
	status: manualShipmentStatus,
	/** ISO 8601 time the change happened. Defaults to now on the server. */
	at: z.string().datetime().nullable().optional(),
	location: z.string().trim().max(200).nullable().optional(),
	note: z.string().trim().max(2000).nullable().optional(),
	trackingNumber: z.string().trim().max(200).nullable().optional()
});

export const returnListSchema = paginationSchema.extend({
	type: z.enum(['return', 'exchange']).optional()
});

export const returnUpdateSchema = z.object({
	status: z
		.enum(['requested', 'approved', 'rejected', 'received', 'refunded', 'completed'])
		.optional(),
	resolution: z.enum(['original_payment', 'gift_card', 'card']).nullable().optional(),
	refundAmount: z.number().int().min(0).nullable().optional(),
	exchangeVariantId: z.string().trim().max(100).nullable().optional(),
	note: z.string().trim().max(2000).nullable().optional()
});

export const customerListSchema = paginationSchema;

export type OrderListQuery = z.infer<typeof orderListSchema>;
export type OrderUpdateInput = z.infer<typeof orderUpdateSchema>;
export type ShipmentCreateInput = z.infer<typeof shipmentCreateSchema>;
export type ShipmentManualUpdateInput = z.infer<typeof shipmentManualUpdateSchema>;
export type OrderSettleInput = z.infer<typeof orderSettleSchema>;
export type ReturnListQuery = z.infer<typeof returnListSchema>;
export type ReturnUpdateInput = z.infer<typeof returnUpdateSchema>;
export type CustomerListQuery = z.infer<typeof customerListSchema>;

export const reviewListSchema = paginationSchema.extend({
	rating: z.coerce.number().int().min(1).max(5).optional(),
	productId: z.string().trim().max(100).optional()
});

export const reviewUpdateSchema = z.object({
	status: z.enum(['pending', 'approved', 'rejected'])
});

export const couponWriteSchema = z.object({
	code: z.string().trim().min(2).max(64),
	type: z.enum(['percentage', 'fixed']),
	value: z.number().int().min(1),
	minSubtotal: z.number().int().min(0).default(0),
	maxUses: z.number().int().min(1).nullable().optional(),
	startsAt: z.string().datetime().nullable().optional(),
	endsAt: z.string().datetime().nullable().optional(),
	status: z.enum(['active', 'disabled']).default('active'),
	appliesToJson: z.record(z.string(), z.unknown()).nullable().optional()
});

export const giftCardWriteSchema = z.object({
	code: z.string().trim().min(4).max(64).optional(),
	initialAmount: z.number().int().min(1),
	currency: z.string().trim().length(3).default('USD'),
	recipientName: z.string().trim().max(200).nullable().optional(),
	recipientEmail: z.string().trim().email().max(200).nullable().optional(),
	message: z.string().trim().max(1000).nullable().optional(),
	expiresAt: z.string().datetime().nullable().optional()
});

export const giftCardUpdateSchema = z.object({
	status: z.enum(['active', 'redeemed', 'expired', 'disabled']).optional(),
	balance: z.number().int().min(0).optional(),
	recipientName: z.string().trim().max(200).nullable().optional(),
	recipientEmail: z.string().trim().email().max(200).nullable().optional(),
	message: z.string().trim().max(1000).nullable().optional(),
	expiresAt: z.string().datetime().nullable().optional()
});

export const newsletterUpdateSchema = z.object({
	status: z.enum(['subscribed', 'unsubscribed'])
});

export const supportListSchema = paginationSchema.extend({
	priority: z.string().trim().max(20).optional(),
	assignedAdminId: z.string().trim().max(100).optional()
});

export const supportUpdateSchema = z.object({
	status: z.enum(['open', 'pending', 'resolved', 'closed']).optional(),
	priority: z.enum(['low', 'normal', 'high', 'urgent']).optional(),
	assignedAdminId: z.string().trim().max(100).nullable().optional()
});

export const supportMessageSchema = z.object({
	body: z.string().trim().min(1).max(5000),
	attachmentsJson: z.array(z.unknown()).nullable().optional()
});

const dateWindowSchema = {
	startsAt: z.string().datetime().nullable().optional(),
	endsAt: z.string().datetime().nullable().optional()
};

export const bannerWriteSchema = z.object({
	key: z.enum(['hero', 'promo', 'cta', 'category']),
	title: z.string().trim().min(1).max(200),
	subtitle: z.string().trim().max(500).nullable().optional(),
	imageUrl: z.string().trim().min(1).max(2000),
	mobileImageUrl: z.string().trim().max(2000).nullable().optional(),
	ctaLabel: z.string().trim().max(100).nullable().optional(),
	ctaUrl: z.string().trim().max(2000).nullable().optional(),
	position: z.number().int().min(0).default(0),
	active: z.boolean().default(true),
	...dateWindowSchema
});

export const announcementWriteSchema = z.object({
	text: z.string().trim().min(1).max(500),
	link: z.string().trim().max(2000).nullable().optional(),
	position: z.number().int().min(0).default(0),
	active: z.boolean().default(true),
	...dateWindowSchema
});

export const testimonialWriteSchema = z.object({
	imageUrl: z.string().trim().min(1).max(2000),
	caption: z.string().trim().max(500).nullable().optional(),
	link: z.string().trim().max(2000).nullable().optional(),
	position: z.number().int().min(0).default(0),
	active: z.boolean().default(true)
});

export const reportRangeSchema = z.object({
	from: z.string().datetime().optional(),
	to: z.string().datetime().optional()
});

export const superUserListSchema = paginationSchema;
export const superRoleSchema = z.object({ role: z.enum(['customer', 'admin', 'superadmin']) });
export const superBanSchema = z.object({
	reason: z.string().trim().min(1).max(500),
	expiresAt: z.string().datetime().nullable().optional()
});
export const settingsWriteSchema = z.record(z.string(), z.unknown());
/** Store name and logo. The logo is a media id from `/api/upload` (folder `store`), never a raw URL. */
export const storeIdentityWriteSchema = z.object({
	storeName: z.string().trim().min(1).max(STORE_NAME_MAX_LENGTH),
	logoMediaId: z.string().trim().min(1).max(100).nullable().optional()
});
/** Store contact details (`PUT /api/admin/super/contact`). Empty strings hide the line on the storefront. */
export const contactWriteSchema = z
	.object({
		address1: z.string().trim().max(CONTACT_LIMITS.address),
		address2: z.string().trim().max(CONTACT_LIMITS.address),
		phone: z
			.string()
			.trim()
			.max(CONTACT_LIMITS.phone)
			.refine(isContactPhone, 'Use digits, spaces and + - ( ) . only'),
		email: z.union([z.literal(''), z.email().max(CONTACT_LIMITS.email)])
	})
	.strict();
/** Unknown tokens and invalid colours are dropped by `sanitizeTheme`; only the shape is checked here. */
export const themeWriteSchema = z.object({
	mode: z.enum(THEME_MODES),
	radius: z.string().trim().max(10),
	light: z.record(z.string(), z.string().max(80)),
	dark: z.record(z.string(), z.string().max(80))
});
const seoText = (max: number) => z.string().max(max);
/** Same rules as `sanitizeSeo`; the route stores the sanitized value, so this only reports errors. */
const seoImageUrl = z
	.string()
	.trim()
	.max(SEO_LIMITS.imageUrl)
	.refine((value) => value === '' || isSeoImageUrl(value), 'Use an https URL or a /path');
const seoPageOverride = z
	.object({
		title: seoText(SEO_LIMITS.title),
		description: seoText(SEO_LIMITS.description),
		imageUrl: seoImageUrl.nullable(),
		noindex: z.boolean()
	})
	.strict();
/** Full SEO settings (`PUT /api/admin/super/seo`). Empty strings mean "use the default". */
export const seoWriteSchema = z
	.object({
		titleTemplate: z
			.string()
			.trim()
			.max(SEO_LIMITS.template)
			.refine((value) => isSeoTemplate(value, '%s'), 'The template must contain %s'),
		homeTitle: z.string().trim().max(SEO_LIMITS.title),
		defaultDescription: z.string().trim().max(SEO_LIMITS.description),
		keywords: z.string().trim().max(SEO_LIMITS.keywords),
		defaultImageUrl: seoImageUrl.nullable(),
		twitterHandle: z
			.string()
			.trim()
			.refine((value) => normalizeTwitterHandle(value) !== null, 'Invalid Twitter handle'),
		ogLocale: z.string().trim().refine(isSeoOgLocale, 'Use a locale such as id_ID'),
		canonicalOrigin: z
			.string()
			.trim()
			.refine((value) => normalizeCanonicalOrigin(value) !== null, 'Use an https origin'),
		noindexSite: z.boolean(),
		googleSiteVerification: z.string().trim().max(SEO_LIMITS.verification),
		bingSiteVerification: z.string().trim().max(SEO_LIMITS.verification),
		organizationType: z.enum(SEO_ORGANIZATION_TYPES),
		productTitleTemplate: z
			.string()
			.trim()
			.max(SEO_LIMITS.template)
			.refine((value) => isSeoTemplate(value, '%product%'), 'The template must contain %product%'),
		categoryTitleTemplate: z
			.string()
			.trim()
			.max(SEO_LIMITS.template)
			.refine(
				(value) => isSeoTemplate(value, '%category%'),
				'The template must contain %category%'
			),
		robotsDisallow: z
			.array(
				z
					.string()
					.trim()
					.refine((value) => normalizeRobotsRule(value) !== null, 'Use a path starting with /')
			)
			.max(SEO_LIMITS.robotsRules),
		pages: z
			.object(
				Object.fromEntries(SEO_PAGE_KEYS.map((key) => [key, seoPageOverride])) as Record<
					(typeof SEO_PAGE_KEYS)[number],
					typeof seoPageOverride
				>
			)
			.strict()
	})
	.strict();

/** Help content (`PUT /api/admin/super/help`). Same limits as `sanitizeHelp`; the route stores the sanitized value. */
const helpLocalized = (max: number) =>
	z.object({ id: z.string().max(max), en: z.string().max(max) }).strict();
const helpIcon = z.enum(HELP_ICONS);
const helpItemId = z
	.string()
	.regex(HELP_ITEM_ID_PATTERN, 'Use 1 to 40 lowercase letters, digits or dashes');
const helpHref = z
	.string()
	.trim()
	.max(HELP_LIMITS.href)
	.refine(isHelpHref, 'Use a /path or an https URL');
const helpLink = z.object({ label: helpLocalized(HELP_LIMITS.shortText), href: helpHref }).strict();
const helpImageUrl = z
	.string()
	.trim()
	.max(HELP_LIMITS.imageUrl)
	.refine(isSeoImageUrl, 'Use an https URL or a /path');
const helpImage = z
	.object({ url: helpImageUrl, alt: helpLocalized(HELP_LIMITS.imageAlt) })
	.strict();
const helpSteps = z.array(
	z
		.object({
			title: helpLocalized(HELP_LIMITS.shortText),
			description: helpLocalized(HELP_LIMITS.longText)
		})
		.strict()
);
const helpBlock = z.discriminatedUnion('type', [
	z.object({ type: z.literal('heading'), text: helpLocalized(HELP_LIMITS.shortText) }).strict(),
	z.object({ type: z.literal('paragraph'), text: helpLocalized(HELP_LIMITS.longText) }).strict(),
	z
		.object({
			type: z.literal('list'),
			style: z.enum(['bullet', 'check', 'cross']),
			items: z.array(helpLocalized(HELP_LIMITS.summary)).max(HELP_LIMITS.items)
		})
		.strict(),
	z.object({ type: z.literal('steps'), items: helpSteps.max(HELP_LIMITS.items) }).strict(),
	z
		.object({
			type: z.literal('callout'),
			tone: z.enum(['info', 'warning']),
			text: helpLocalized(HELP_LIMITS.longText)
		})
		.strict(),
	z
		.object({
			type: z.literal('faq'),
			items: z
				.array(
					z
						.object({
							question: helpLocalized(HELP_LIMITS.shortText),
							answer: helpLocalized(HELP_LIMITS.longText)
						})
						.strict()
				)
				.max(HELP_LIMITS.items)
		})
		.strict(),
	z
		.object({
			type: z.literal('cards'),
			items: z
				.array(
					z
						.object({
							icon: helpIcon,
							title: helpLocalized(HELP_LIMITS.shortText),
							body: helpLocalized(HELP_LIMITS.summary)
						})
						.strict()
				)
				.max(HELP_LIMITS.items)
		})
		.strict(),
	z.object({ type: z.literal('shippingRates') }).strict(),
	z
		.object({
			type: z.literal('cta'),
			title: helpLocalized(HELP_LIMITS.shortText),
			body: helpLocalized(HELP_LIMITS.summary),
			primary: helpLink,
			secondary: helpLink.optional()
		})
		.strict(),
	z
		.object({
			type: z.literal('image'),
			url: helpImageUrl,
			alt: helpLocalized(HELP_LIMITS.imageAlt),
			caption: helpLocalized(HELP_LIMITS.imageCaption).nullable()
		})
		.strict()
]);
const helpArticle = z
	.object({
		id: z.string().regex(HELP_ARTICLE_ID_PATTERN, 'Invalid article id'),
		slug: z
			.string()
			.refine(
				isHelpSlug,
				'Use 1 to 60 lowercase letters, digits or dashes; not index, new or help'
			),
		published: z.boolean(),
		icon: helpIcon,
		title: helpLocalized(HELP_LIMITS.shortText),
		summary: helpLocalized(HELP_LIMITS.summary),
		coverImage: helpImage.nullable(),
		seoTitle: helpLocalized(HELP_LIMITS.seoTitle).nullable(),
		seoDescription: helpLocalized(HELP_LIMITS.seoDescription).nullable(),
		blocks: z.array(helpBlock).max(HELP_LIMITS.blocks)
	})
	.strict();
const helpFooter = z
	.object({
		title: helpLocalized(HELP_LIMITS.shortText),
		links: z.array(helpLink).max(HELP_LIMITS.footerLinks)
	})
	.strict();
const helpHome = z
	.object({
		hero: z
			.object({
				badge: helpLocalized(HELP_LIMITS.shortText),
				title: helpLocalized(HELP_LIMITS.shortText),
				subtitle: helpLocalized(HELP_LIMITS.summary),
				searchPlaceholder: helpLocalized(HELP_LIMITS.shortText)
			})
			.strict(),
		topics: z
			.array(
				z
					.object({
						id: helpItemId,
						icon: helpIcon,
						title: helpLocalized(HELP_LIMITS.shortText),
						description: helpLocalized(HELP_LIMITS.summary),
						href: helpHref
					})
					.strict()
			)
			.max(HELP_LIMITS.topics),
		faqCategories: z
			.array(z.object({ id: helpItemId, label: helpLocalized(HELP_LIMITS.shortText) }).strict())
			.max(HELP_LIMITS.faqCategories),
		faqs: z
			.array(
				z
					.object({
						id: helpItemId,
						categoryId: z.string(),
						question: helpLocalized(HELP_LIMITS.shortText),
						answer: helpLocalized(HELP_LIMITS.longText)
					})
					.strict()
			)
			.max(HELP_LIMITS.faqs),
		contact: z
			.object({
				title: helpLocalized(HELP_LIMITS.shortText),
				body: helpLocalized(HELP_LIMITS.summary),
				showWhatsapp: z.boolean(),
				showEmail: z.boolean(),
				showPhone: z.boolean(),
				primaryCta: helpLink,
				secondaryCta: helpLink
			})
			.strict(),
		emptyState: helpLocalized(HELP_LIMITS.summary)
	})
	.strict();

/**
 * Whole help content. Shape and limits are checked by zod; `superRefine` adds the cross-field rules
 * (unique ids and slugs, FAQ categories that exist) and the publish rule (every missing translation
 * is reported at its dotted path). The clear-all payload (`isEmptyHelp`) skips the translation rule.
 */
export const helpWriteSchema = z
	.object({
		home: helpHome,
		articles: z.array(helpArticle).max(HELP_LIMITS.articles),
		footer: helpFooter
	})
	.strict()
	.superRefine((content, ctx) => {
		const add = (path: (string | number)[], message: string) =>
			ctx.addIssue({ code: z.ZodIssueCode.custom, path, message });
		const requireUnique = (items: { id: string }[], list: string) => {
			const seen = new Set<string>();
			items.forEach((item, i) => {
				if (seen.has(item.id)) add([...list.split('.'), i, 'id'], 'Duplicate id');
				seen.add(item.id);
			});
		};

		const { home, articles } = content;
		requireUnique(home.topics, 'home.topics');
		requireUnique(home.faqCategories, 'home.faqCategories');
		requireUnique(home.faqs, 'home.faqs');

		const categoryIds = new Set(home.faqCategories.map((category) => category.id));
		home.faqs.forEach((faq, i) => {
			if (!categoryIds.has(faq.categoryId)) {
				add(['home', 'faqs', i, 'categoryId'], 'Unknown FAQ category');
			}
		});

		const articleIds = new Set<string>();
		const slugs = new Set<string>();
		articles.forEach((article, i) => {
			if (articleIds.has(article.id)) add(['articles', i, 'id'], 'Duplicate id');
			articleIds.add(article.id);
			if (slugs.has(article.slug)) add(['articles', i, 'slug'], 'Duplicate slug');
			slugs.add(article.slug);
		});

		if (!isEmptyHelp(content as HelpContent)) {
			for (const { path } of helpMissingTranslations(content as HelpContent)) {
				add(path.split('.'), 'help_translation_missing');
			}
		}
	});

/**
 * Checkout payment toggles. Only the flags sent change (the route merges them over the stored value);
 * unknown ids are rejected here, so the stored shape only ever holds known keys.
 */
const enabledFlag = z.boolean().optional();
const manualOptionsSchema = z.object(
	Object.fromEntries(MANUAL_PAYMENT_OPTION_IDS.map((id) => [id, enabledFlag])) as Record<
		(typeof MANUAL_PAYMENT_OPTION_IDS)[number],
		typeof enabledFlag
	>
);
export const paymentMethodsWriteSchema = z
	.object({
		manual: z
			.object({ enabled: enabledFlag, options: manualOptionsSchema.strict().optional() })
			.strict()
			.optional(),
		qris: z.object({ enabled: enabledFlag }).strict().optional(),
		ipaymu: z.object({ enabled: enabledFlag }).strict().optional()
	})
	.strict();
export const dangerActionSchema = z.object({
	action: z.enum(['purge_archived_products', 'purge_old_audit_logs']),
	confirm: z.literal('DELETE')
});

export type ReviewListQuery = z.infer<typeof reviewListSchema>;
export type CouponWriteInput = z.infer<typeof couponWriteSchema>;
export type GiftCardWriteInput = z.infer<typeof giftCardWriteSchema>;
export type GiftCardUpdateInput = z.infer<typeof giftCardUpdateSchema>;
export type SupportListQuery = z.infer<typeof supportListSchema>;
export type SupportUpdateInput = z.infer<typeof supportUpdateSchema>;
export type BannerWriteInput = z.infer<typeof bannerWriteSchema>;
export type AnnouncementWriteInput = z.infer<typeof announcementWriteSchema>;
export type TestimonialWriteInput = z.infer<typeof testimonialWriteSchema>;
