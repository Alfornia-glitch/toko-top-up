# Plan: redesign /help and make its content editable by superadmin

Repo: `/home/ubuntu/Project/Ecommerce-KKN` (branch `toko-top-up`). Paths below are relative to that root. No source was modified to write this plan.

Feature: the help center (`/help`, `/help/shipping`, `/help/purchase-protection`) becomes content-driven. A superadmin edits the home copy, topics, FAQs and articles in Indonesian and English at `/admin/super/help`. The storefront gets a mobile-first redesign and keeps every existing URL.

---

## 1. Current state

### 1.1 Help pages

| Route                       | File                                               | Renders                                                                                                                                  | Data today                                            |
| --------------------------- | -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| `/help`                     | `src/routes/help/+page.svelte`                     | Hero and search (`:118-141`), topic list mobile (`:153-179`) and grid desktop (`:180-206`), FAQ accordion (`:218-260`), CTA (`:262-290`) | Hard-coded `topics` (`:25-62`) and `faqs` (`:64-100`) |
| `/help/shipping`            | `src/routes/help/shipping/+page.svelte`            | Breadcrumb (`:73-87`), hero (`:89-108`), live rates table from `site.shipping` (`:143-206`), 8 FAQs (`:17-58`), CTA (`:254-280`)         | FAQs hard-coded, rates from the site store            |
| `/help/purchase-protection` | `src/routes/help/purchase-protection/+page.svelte` | Hero, 6 benefits (`:20-51`), covered (`:53-59`) and not-covered (`:61-67`) lists, 4 steps (`:69-86`), CTA (`:232-245`)                   | All hard-coded                                        |

- Each `+page.ts` is two lines, `export const prerender = true;` at line 2. The root `src/routes/+layout.ts:2` sets `ssr = false`, and `:3` sets `prerender = false`. The pages are client-rendered SPA shells. Their only server output is the `<head>` from `seoHandle`.
- Copy: 117 keys with prefixes `storefront_help_`, `storefront_shipping_`, `storefront_pp_` in `messages/storefront/en.json` (lines 95-340) and `id.json` (lines 86-322).
- Content bug: `storefront_help_faq_shipping_cost_a` promises free standard shipping over Rp500,000 (`messages/storefront/en.json:108`, `id.json:99`). The default `standard` method (`src/lib/modules/storefront/domain/site-settings.ts:64-72`, `price: 0` at `:69`) has no threshold, and no code applies one. The starter content leaves this FAQ out (3.5), so the superadmin writes the answer.

### 1.2 Links into help

| Location                                                                      | Link                                                                                           |
| ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `src/lib/frontend/components/layouts/regular/SiteFooter.svelte:323-329`       | `/help/purchase-protection`, `/help` (hard-coded; `navigation.regular.ts:36` has a label only) |
| `src/lib/frontend/content/navigation.topup.ts:37`                             | `/help` (header)                                                                               |
| `src/lib/frontend/content/navigation.topup.ts:66`, `:78`                      | `/help`, `/help/purchase-protection` (footer, used by `layouts/topup/SiteFooter.svelte:5`)     |
| `src/lib/frontend/modules/commerce/components/TopupProductContent.svelte:315` | `/help`                                                                                        |

`CustomerServiceButton.svelte` has no help link and is not affected.

### 1.3 SEO and sitemap

- `src/lib/shared/seo.ts:8-16` `SEO_PAGE_KEYS` lists `/help`, `/help/shipping`, `/help/purchase-protection` (`:12-14`).
- `src/lib/frontend/modules/seo/seo.ts`: `PAGE_COPY` help entries `:87-98`; `DYNAMIC_SEO_ROUTES` `:106` (products and categories only); `metaForRoute` `:206` returns noindex for any route id not in `SEO_PAGE_KEYS`.
- `src/lib/server/http/seo.ts`: `dynamicMeta` `:39-60`; `resolvePageSeo` `:70-89` (`cacheable` at `:87`).
- `src/hooks.server.ts:101-127` `seoHandle`.
- `src/lib/server/http/seo-files.ts:43-52` `renderSitemap`. Catalog paths come from `src/routes/sitemap.xml/+server.ts:26-31`.
- `src/lib/shared/seo.ts:262-263`: `sanitizeSeo` rebuilds `pages` from `SEO_PAGE_KEYS`, so stored overrides for removed keys are dropped silently.
- Super SEO page labels the help keys at `src/routes/(admin)/(super)/admin/super/seo/+page.svelte:37-39`.
- Tests: `test/frontend/seo.test.ts:99`, `:115`, `:192`; `test/server/seo-files.test.ts:68`.

### 1.4 Storage and read path

- Key/value table `content_site_settings`: `src/lib/modules/content/infra/pg/schema.ts:78-85` (jsonb), `src/lib/modules/content/infra/sqlite/schema.ts:76-82`.
- Write: `src/lib/modules/content/application/content-service.ts:171-184` `putSettings` (requires `super:access`, upserts, records `updatedBy`).
- Read: `src/lib/modules/storefront/application/storefront-service.ts:164` calls `resolveSiteSettings`, defined at `src/lib/modules/storefront/domain/site-settings.ts:135-194` (defaults `:55-96`, key switch `:155-190`).
- Public: `src/routes/api/storefront/site/+server.ts:4-7`. The session is skipped for public storefront GETs (`src/hooks.server.ts:86-91`).
- CDN: `src/lib/server/http/cdn-cache.ts:20-22` (`isStorefrontRead`), `:25-28` (`isAdminWrite`), `:31-47` (`purgeStorefrontCache`). `src/hooks.server.ts:137-144` `cdnCacheHandle` caches reads and purges after admin writes.

### 1.5 Superadmin pattern to copy (SEO, commit `0a91aa2`)

- `src/routes/api/admin/super/seo/+server.ts`: GET `:10-16`; PUT `:19-61` with `requireSuperadmin` (`:20`), 400 `invalid_json_body` (`:23-31`), zod `safeParse` with `details` by dotted path and 400 `VALIDATION_ERROR` (`:33-45`), `putSettings` (`:51`), `auditRequest` action `settings.seo` with before and after (`:53-58`).
- Schemas in `src/lib/server/http/admin-validation.ts`: `settingsWriteSchema` `:222`, `themeWriteSchema` `:229`, `seoWriteSchema` `:251`, `paymentMethodsWriteSchema` `:318`.
- Shared module `src/lib/shared/seo.ts` (`SEO_LIMITS` `:25-38`, `SEO_SETTING_KEY` `:20`). Modules are imported by subpath (`#shared/seo.ts`).
- Reserved keys: the generic PUT `src/routes/api/admin/super/settings/+server.ts:33-47` rejects `paymentMethods` and `seo` with 422. `help` must be added there.
- UI: `src/routes/(admin)/(super)/admin/super/seo/+page.svelte` (724 lines). Draft and saved JSON for dirty state (`:43-44`, `:57`), `clone` (`:65`), `load` (`:104`), `save` (`:129`), `ConfirmDialog` (`:717`).
- Navigation: `src/lib/frontend/components/admin/AdminSidebar.svelte:72-100` (`superNav`, SEO entry at `:93`). Quick links: `src/routes/(admin)/(super)/admin/super/+page.svelte:52`.
- Audit labels: `messages/labels/en.json:98` has `settings_update` only. There are no `settings_seo` or `settings_theme` labels, so those actions show a fallback string.

### 1.6 Other facts

- No markdown or sanitiser dependency. The two `{@html}` uses are JSON-LD (`src/lib/frontend/components/Seo.svelte:40`) and theme CSS (`src/routes/+layout.svelte:69`). Neither renders user text.
- `docs/i18n.md` is stale. `project.inlang/settings.json` also loads `admin-ops`, `admin-catalog`, `admin-super` and `admin-accounting`. Super SEO strings live in `messages/admin-super/` (for example `admin_super_seo_title`, `en.json:375`).
- Locale helper: `src/lib/frontend/i18n/locale.ts:14` `currentLocale()`.
- Tests: `test/shared/seo.test.ts`, `test/server/payment-methods-validation.test.ts` (schema test model), `test/frontend/i18n.test.ts`. E2E: `e2e/smoke.spec.ts:3-6` (one test). `pnpm run verify` (`package.json:37`) does not run e2e.

### 1.7 Image upload and URL validation

- Picker: `src/lib/frontend/components/admin/MediaPicker.svelte`. Props `folder` (default `products`) and `onSelect` at `:22-30`. The listing reads `/api/admin/media?folder=` (`:47`). Upload compresses the file (`:70`), adds `folder` (`:71`) and posts to `/api/upload` (`:73`). The file input accepts `image/*` (`:147`).
- SEO editor: `src/routes/(admin)/(super)/admin/super/seo/+page.svelte:715` mounts `<MediaPicker folder="seo" onSelect={pickImage} />`. `pickImage` (`:176-179`) stores only `asset.url`.
- Folder rule: `ADMIN_FOLDERS` (`src/lib/server/platform/storage/index.ts:10-22`) is the only list an admin or superadmin can upload to (`canUploadToFolder`, `:45`, enforced at `src/routes/api/upload/+server.ts:45-47`). `seo` is not in that list, so uploads from the SEO picker are refused with `upload_folder_forbidden`. This is an existing bug. This plan does not fix it (Q11). The help editor uses `folder="media"`, which is in the list.
- Limits: 5 MiB, `image/jpeg|png|webp|avif|gif` (`src/lib/server/platform/storage/rules.ts:1-8`).
- URL validator: `isSeoImageUrl` (`src/lib/shared/seo.ts:131-140`) accepts an https URL or a root path that is not `//`, with no whitespace, up to `SEO_LIMITS.imageUrl` = 500 (`:35`). The SEO schema uses it at `src/lib/server/http/admin-validation.ts:236-241`. It does not check the host, so any https host passes.
- Article ids: `newId()` (`src/lib/shared/ids.ts:1-3`) wraps `crypto.randomUUID()`.
- Meta: product and category meta use `imageUrl ?? seo.defaultImageUrl` (`src/lib/frontend/modules/seo/seo.ts:307`), and `og:image` is emitted at `:363`. `dynamicMeta` (`src/lib/server/http/seo.ts:39-60`) handles products and categories only, so article meta is new code.

---

## 2. Goals and non-goals

Goals:

1. A superadmin edits the home page, FAQs and each article in both locales, with no deploy. Only superadmin can edit (`requireSuperadmin`, `src/lib/server/http/access.ts:24`, `super:access` in `content-service.ts`).
2. Mobile-first redesign with the existing tokens and `data-name` hooks.
3. Existing URLs keep working: `/help`, `/help/shipping`, `/help/purchase-protection`. The last two serve their articles once those exist (5.6).
4. Each article has its own SEO title, description and cover image.
5. Server validation, sanitising on read, and no `{@html}` for content.
6. Only superadmin-authored content is shown. No help copy is hard-coded in code (3.5).

Non-goals (v1): rich HTML editor; per-article version history or scheduling (an unpublished article is the only draft state); topic images; galleries (one cover and inline image blocks per article); machine translation or a translation workflow (published content needs both locales, 3.2); search beyond the client-side filter; search analytics.

---

## 3. Data model

### 3.1 Storage

One site-settings key, `help`, holding one JSON value. No migration. It is written with the existing `putSettings`.

Help is not added to `SiteSettings`. Every page reads `/api/storefront/site`, so a ~50 KB payload there would slow every request. Help gets its own read method (`getHelpContent`, beside `getSiteSettings` at `storefront-service.ts:164`) and its own endpoint.

### 3.2 Types (`src/lib/shared/help.ts`)

```ts
export const HELP_SETTING_KEY = 'help';
export interface Localized {
	id: string;
	en: string;
} // id and en both required for published content; localize() falls back to id defensively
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
	href: string;
} // "/path" or https URL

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
	url: string; // isSeoImageUrl rule, see 3.4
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
	| { type: 'shippingRates' } // live from site.shipping, no stored data
	| { type: 'cta'; title: Localized; body: Localized; primary: HelpLink; secondary?: HelpLink }
	| { type: 'image'; url: string; alt: Localized; caption: Localized | null };

export interface HelpArticle {
	id: string; // UUID from newId(), set on create, never changes
	slug: string; // set on create, never changes (3.4, 4.2)
	published: boolean;
	icon: HelpIcon;
	title: Localized;
	summary: Localized;
	coverImage: HelpImage | null; // hero and article cards, og:image
	seoTitle: Localized | null;
	seoDescription: Localized | null; // null = use title / summary
	blocks: HelpBlock[];
}
export interface HelpHome {
	hero: { badge: Localized; title: Localized; subtitle: Localized; searchPlaceholder: Localized };
	topics: HelpTopic[];
	faqCategories: HelpFaqCategory[];
	faqs: HelpFaq[];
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
export interface HelpContent {
	home: HelpHome;
	articles: HelpArticle[];
}
```

Contact values (phone, email, WhatsApp) are not stored here. They come from `site.contact` (`site-settings.ts:39`), so there is one source.

Exports: `EMPTY_HELP`, `sanitizeHelp(unknown): HelpContent`, `localize(text, locale)`, `helpMissingTranslations(content): { path: string; locale: 'id' | 'en' }[]`, `HELP_LIMITS`, `RESERVED_HELP_SLUGS`. `helpMissingTranslations` is shared by `helpWriteSchema` (publish rule) and the editor (counts and hints), so both report the same paths.

### 3.3 Inline syntax (`src/lib/shared/help-inline.ts`)

`parseInline(text)` returns tokens: `text`, `strong` for `**bold**`, and `link` for `[label](url)`. A URL must be a root path (starts with `/`, not `//`) or `https:`. Anything else stays text. No nesting. External `https:` links render with `target="_blank" rel="noopener noreferrer nofollow"`. `InlineText.svelte` renders the tokens as Svelte nodes.

### 3.4 Limits

| Field                                     | Limit                                                                                         | Reason                               |
| ----------------------------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------ |
| `topics`                                  | 12                                                                                            | Grid stays 2 to 3 columns            |
| `faqCategories`                           | 10                                                                                            | Tabs fit one scrolling row           |
| `faqs`                                    | 60                                                                                            | Keeps the JSON value small           |
| `articles`                                | 20                                                                                            | Editor and sitemap size              |
| `blocks` per article                      | 40                                                                                            | Editor readability                   |
| `items` per list, steps, cards, faq block | 30                                                                                            | Layout                               |
| Short text (titles, labels, questions)    | 120 chars per locale                                                                          | Mobile wrapping                      |
| Paragraph and answer                      | 1,200 chars per locale                                                                        | Readability                          |
| Summary, SEO title, SEO description       | 300, 70, 300 chars                                                                            | `SEO_LIMITS` (`shared/seo.ts:25-38`) |
| `href`                                    | 500 chars, `/path` or `https:`                                                                | Blocks `javascript:` and `//`        |
| `slug`                                    | `^[a-z0-9-]{1,60}$`, not reserved (`index`, `new`, `help`); immutable after create (4.2)      | Clean URLs                           |
| `id` (topic, category, FAQ)               | `^[a-z0-9-]{1,40}$`, unique per list                                                          | Stable keys                          |
| Article `id`                              | UUID format (`^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$`), set on create | Identity for the slug lock (4.2)     |
| Image `url`                               | 500 chars, `isSeoImageUrl` (`shared/seo.ts:131`): https or `/path`, not `//`                  | Same rule as SEO images              |
| Image `alt`                               | 120 chars per locale, required for published content                                          | Accessibility, mobile wrapping       |
| Image `caption`                           | 300 chars per locale, optional                                                                | Matches summary length               |
| Cover image                               | One per article, optional                                                                     | Hero and article cards               |
| Whole JSON                                | 200 KB, checked on PUT                                                                        | Real content is ~50 KB               |

`sanitizeHelp` never throws. A non-object input gives `EMPTY_HELP`. An invalid topic, FAQ, category or article (bad shape, bad href, bad slug or id) is dropped alone. Nothing is replaced with stored or hard-coded copy. Unknown keys are dropped. A missing `en` is kept on read: drafts keep their gaps for the editor, and the publish rule below stops them from going public.

Publish rules (D4), enforced in `helpWriteSchema` through `helpMissingTranslations`:

- Every `Localized` field on the home (hero, topics, categories, FAQs, contact) must have a non-empty `id` and `en` to save.
- An article with `published: true` needs every `Localized` field of the article and of its blocks (including image `alt` and `caption` when set) filled in both locales. An unpublished article may be saved with gaps.
- Each gap is reported at its dotted path, for example `articles.1.summary.en`, and the editor shows the same paths.

### 3.5 Empty state and starter content

There is no hard-coded help copy in code (D1).

- `EMPTY_HELP` is a literal in `help.ts`: empty hero strings, and no topics, categories, FAQs or articles. It is what `sanitizeHelp` returns for non-object input, and what "Clear all content" saves.
- `HELP_STARTER` is a literal in `src/lib/frontend/components/admin/super/help/starter.ts`. It is admin-only and never imported by the storefront. It copies the current `id` and `en` text from `messages/storefront/{id,en}.json` (`storefront_help_*`, `storefront_shipping_*`, `storefront_pp_*`) and holds the `shipping` and `purchase-protection` articles.
- The shipping-cost FAQ is left out of the starter, in both the home FAQs and the shipping article: `storefront_help_faq_shipping_cost_q` and `_a` (`messages/storefront/en.json:107-108`, `id.json:98-99`). The superadmin writes it (Q1). A blank answer would block save (3.2), so the starter omits the item rather than blanking it.
- "Import starter content" loads `HELP_STARTER` into the unsaved draft, behind a ConfirmDialog. Each imported article gets a fresh `id` from `newId()`. Nothing is saved until the superadmin presses Save.

---

## 4. Storage and API

### 4.1 Endpoints

| Method | Path                                   | Auth                                         | Body                                                   | Responses                                                                                                                                                                                                                                                                                                                                           |
| ------ | -------------------------------------- | -------------------------------------------- | ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/api/storefront/help` (new)           | Public, no session (`hooks.server.ts:86-91`) | none                                                   | 200 `{ data }`, published articles only. CDN headers come from `cdnCacheHandle` automatically (`hooks.server.ts:131`, `isStorefrontRead`), so the route sets none                                                                                                                                                                                   |
| GET    | `/api/admin/super/help` (new)          | `requireSuperadmin` (`access.ts:24`)         | none                                                   | 200 `{ data }`, all articles. 401 from `hooks.server.ts:175-181`, 403 from `:187-190`                                                                                                                                                                                                                                                               |
| PUT    | `/api/admin/super/help` (new)          | `requireSuperadmin`                          | full `HelpContent`, `helpWriteSchema` with `.strict()` | 200 `{ data }`. 400 `invalid_json_body`. 400 `VALIDATION_ERROR` with `details` by dotted path (for example `articles.2.blocks.0.text.en`, or `articles.0.title.en` for a published article with no English). For a stored article `id` with a changed slug, 400 `VALIDATION_ERROR` with `articles.N.slug`: `help_slug_locked`. 401 and 403 as above |
| PUT    | `/api/admin/super/settings` (existing) | `requireSuperadmin`                          | any record                                             | 422 `help_reserved` when key `help` is present                                                                                                                                                                                                                                                                                                      |

Status choice: help returns 400 for validation, matching `/api/admin/super/seo`. The generic route returns 422 for reserved keys. See Risks.

### 4.2 Write flow

1. `requireSuperadmin`.
2. Parse JSON (400 `invalid_json_body`).
3. `helpWriteSchema.safeParse`: shape, limits, `.strict()`, slug and id rules, image URLs, and the publish rules (3.4). On failure, build `details` as in `seo/+server.ts:35-40`.
4. Cross-field checks zod cannot express: unique slugs and ids, every `categoryId` exists, list limits. Failures go into `details`.
5. Slug lock (D5): read the stored content. For each article whose `id` already exists in storage with a different `slug`, add `articles.N.slug` with `help_slug_locked`. The client cannot rename a slug, and deleting an article and creating a new one with the same slug is allowed. Unknown ids are new articles, so their slug only has to be unique.
6. `before = (await getHelpContent()).value`; `after = sanitizeHelp(parsed.data)`.
7. `putSettings({ help: after }, actor)`.
8. `auditRequest` with `action: 'settings.help'`, `entityType: 'site_settings'`, `before`, `after`.
9. Return `{ data: after }`. `cdnCacheHandle` purges because the path is under `/api/admin/`.

"Clear all content" in the editor is a PUT of `EMPTY_HELP` through this same flow (D1). It needs no DELETE endpoint (Q3).

### 4.3 Read flow

`getHelpContent()` reads `listSettings()` and runs `sanitizeHelp`. The public route filters to `published: true`. The admin GET returns everything, including drafts with missing translations. The public payload has both locales, so one CDN entry serves both languages.

---

## 5. Storefront redesign

### 5.1 Principles

- Phone first. Tap targets at least 44px (`min-h-11`). Gutter `px-4 md:px-8`, max width `max-w-[1280px]` as today.
- Reuse shadcn components (`Card`, `Collapsible`, `Tabs`, `Badge`, `Button`, `Input`, `Skeleton`, `Breadcrumb`) and the tokens in `src/routes/layout.css`. Keep `data-name`.
- A `Skeleton` shows while `load` fetches content. Search filters topics, FAQs and articles on the client.
- Empty state: the page shows only chrome copy and `site.contact` values when no content exists (5.6). No help text is hard-coded.

### 5.2 `/help` mobile (375px)

```
+------------------------------------------+
| SiteHeader                               |
|  [ Help center ]                         |
|  How can we help?                        |
|  [ Search help                     ]     |
|  Browse topics                           |
|  +--------------------------------------+|
|  | (icon) Shipping & delivery        > ||
|  | (icon) Purchase protection        > ||
|  | (icon) Returns & refunds          > ||
|  +--------------------------------------+|
|  Frequently asked questions              |
|  [Shipping][Returns][Payments]  (scroll) |
|  +--------------------------------------+|
|  | How much does shipping cost?      v ||
|  +--------------------------------------+|
|  Popular articles                        |
|  +--------------------------------------+|
|  | Still need help?  WhatsApp, email,   ||
|  | phone (from site.contact)            ||
|  | [Contact support]  [Track order]     ||
|  +--------------------------------------+|
| SiteFooter                               |
+------------------------------------------+
```

### 5.3 `/help` desktop (1280px)

```
+----------------------------------------------------------------------+
| SiteHeader                                                           |
|                 [ Help center ]  How can we help?                    |
|            [ Search help ..................................... ]      |
|  Browse topics                                                       |
|  +-------------+  +-------------+  +-------------+                   |
|  | (icon) Title|  | (icon) Title|  | (icon) Title|  3-column grid    |
|  | [Learn more]|  | [Learn more]|  | [Learn more]|                   |
|  +-------------+  +-------------+  +-------------+                   |
|  FAQ  [Shipping][Returns][Payments][Account]   | Still need help?    |
|  Q1 ............................ v            | WhatsApp / email /  |
|  Q2 ............................ v            | phone  [Contact]    |
|  Popular articles: [Shipping] [Protection]                           |
| SiteFooter                                                           |
+----------------------------------------------------------------------+
```

Behaviour: a topic `href` may point to an article or to an existing account page. FAQ tabs filter by `categoryId`. Search overrides the tab and searches all categories. The page emits `FAQPage` JSON-LD for published FAQs through `<Seo>` (`src/lib/frontend/components/Seo.svelte`).

### 5.4 Article page `/help/[slug]`

```
Mobile (375px)                              Desktop (1280px)
+----------------------------------+        +--------------------------------------------+
| SiteHeader                       |        | SiteHeader                                 |
| Home > Help > Shipping           |        | Home > Help > Shipping                     |
| (icon) Shipping & delivery       |        | (icon) Shipping & delivery   summary       |
| Cover image (16:9), then summary          |        |--------------------------------------------|
| ## Delivery options  (heading)   |        | paragraph        | Related articles        |
| paragraph block                  |        | shippingRates    | - Purchase protection   |
| +------------------------------+ |        | (live table)     | - Back to help          |
| | Standard  Free   5-7 days    | |        | list / steps     |                         |
| | Express   Rp2.000  0-1 days  | |        | callout          |                         |
| +------------------------------+ |        | FAQ block (Collapsible) |                  |
| bullet / check / cross list      |        | cards (3 across) | CTA + buttons           |
| 1. step title / description       |        +--------------------------------------------+
| [ callout: info ]                |        | SiteFooter                                 |
| cards (1 column), CTA block      |        +--------------------------------------------+
| Related articles                 |
| SiteFooter                       |
+----------------------------------+
```

Images (D6): the `image` block and the cover render in a fixed `aspect-[16/9]` box, so the layout does not move while the image loads. The image is `<img loading="lazy" decoding="async">`, with `alt` picked by the current locale (`alt.id` or `alt.en`) and the caption below it. The cover sits above the title in both layouts. Topics have no image in v1.

Unknown or unpublished slug: `load` throws 404, and `seoHandle` sends noindex meta (section 7). Like the other `DYNAMIC_SEO_ROUTES` (`seo.ts:105`), the article page also renders its own `<Seo>` from loaded data, so the head follows a client-side locale switch.

### 5.5 Components (`src/lib/frontend/components/help/`)

| Component                | Role                                                                                   |
| ------------------------ | -------------------------------------------------------------------------------------- |
| `HelpBlocks.svelte`      | Renders `HelpBlock[]` with a `switch` on `type`                                        |
| `InlineText.svelte`      | Renders `parseInline` tokens as nodes                                                  |
| `HelpTopicCard.svelte`   | Mobile row and desktop card for a topic                                                |
| `HelpArticleCard.svelte` | Article card for the "Popular articles" row: cover (when set), title, summary          |
| `HelpImage.svelte`       | Fixed-ratio image box, lazy and async decoding, alt and caption for the current locale |

### 5.6 Empty and missing content

- `/help` with no `help` row, or an empty home (`EMPTY_HELP`): the page shows `SiteHeader`, the chrome heading, the message "Help center is being prepared" (new key `storefront_help_empty_title`), one short line (new key `storefront_help_empty_body`), and the contact card built from `site.contact`. Search, topics, FAQs and the articles row are hidden, and no `FAQPage` JSON-LD is emitted.
- `/help/shipping` and `/help/purchase-protection` before the superadmin has created and published those articles: `load` throws 404 and the not-found UI shows, with noindex. Q10 asks whether a redirect is wanted instead.
- Storefront pages never show mixed languages. Published content has both locales (3.4), so `localize()` falls back to `id` only defensively.

---

## 6. Superadmin editor

### 6.1 Wireframe (`/admin/super/help`)

```
+-------------------------------------------------------------------+
| Help content                  [Import starter] [Clear all] [View page] [ Save ]        |
| Unsaved changes. 4 fields missing a translation (EN 3, ID 1)                                                   |
| [ Home ]  [ FAQ ]  [ Articles ]                                   |
| Hero: Badge / Title / Subtitle / Search placeholder               |
|   each field:  [ ID: ............ ]  [ EN: ............ ]          |
|   Missing one side shows "Missing EN" or "Missing ID" under the field
|   (stacks vertically below 768px)                                 |
| Topics (3)                                     [+ Add topic]      |
|   1 (truck)  Title ID/EN   href /help/shipping  [up][down][del]   |
| Categories (4)                                 [+ Add category]   |
| Questions (7)                                  [+ Add question]   |
|   Category [shipping v]  Q ID/EN  A ID/EN       [up][down][del]   |
| Articles (2)                                   [+ New article]    |
|   shipping  published [x]  Shipping & delivery        [Edit]      |
| ARTICLE EDIT: shipping                                            |
|   Slug [shipping] (read only after save: delete the article to change its URL)  Icon [truck v]  Publish [x] (disabled: "Missing EN in 2 fields") |
|   Cover image [thumb] [Choose] [Remove], alt ID/EN
|   Title, summary, SEO title, SEO description (ID/EN each)        |
|   Blocks (6)                                   [+ Add block v]    |
|   1 heading     ID/EN                                 [up][down][del]
|   3 shippingRates (live, not editable)                 [up][down][del]
+-------------------------------------------------------------------+
```

The editor follows the SEO page: draft and saved JSON for dirty state, load on mount, save shows `details` inline. `ConfirmDialog` guards "Import starter content" (draft only, never saved by itself), "Clear all content" (PUT of `EMPTY_HELP`) and article delete. Reordering uses up and down buttons, so it works with the keyboard and on touch without a new dependency.

Translation gaps (D4): each `LocalizedField` shows "Missing EN" or "Missing ID" under the input. The header counts gaps per locale, using `helpMissingTranslations`. The publish Switch stays disabled while an article has gaps, and the reason is shown beside it. Saving an unpublished article with gaps is allowed.

Slug (D5): the slug input is editable only for an article not yet saved (its `id` is not in stored content). Afterwards it is read only, with the hint "delete the article to change its URL".

Images (D6): `HelpImageField` wraps `MediaPicker` with `folder="media"` (section 1.7) and shows a thumbnail, the alt text (required when published, 120 chars) and the caption (optional, 300 chars). The superadmin types the alt text. The picker only fills the URL.

### 6.2 Components (`src/lib/frontend/components/admin/super/help/`)

| Component                   | Role                                                                                                               |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `LocalizedField.svelte`     | ID and EN inputs for `Localized`, with a character counter                                                         |
| `HelpHomeEditor.svelte`     | Hero, topics (icon `Select` from `HELP_ICONS`, href check), categories, FAQs. Import starter and Clear all buttons |
| `HelpArticlesEditor.svelte` | Article list, create (slug rule check, slug read only after save), delete (ConfirmDialog)                          |
| `HelpArticleEditor.svelte`  | Article metadata, cover image, publish gating and block list                                                       |
| `HelpBlockEditor.svelte`    | One block form, switched on `type`, with move and delete. Image blocks use `HelpImageField`                        |
| `HelpImageField.svelte`     | `MediaPicker` button (folder `media`), thumbnail, alt and caption fields                                           |
| `starter.ts`                | `HELP_STARTER` literal for "Import starter content". Admin-only, not imported by the storefront                    |

Page: `src/routes/(admin)/(super)/admin/super/help/+page.svelte`, using the shadcn `Tabs`, `Select`, `Switch`, `Textarea`, `Input`, `Field`, `Card` and `Button`.

---

## 7. SEO and sitemap

- Keep `/help` in `SEO_PAGE_KEYS`. Remove `/help/shipping` and `/help/purchase-protection` (`src/lib/shared/seo.ts:13-14`), their `PAGE_COPY` entries (`seo.ts:91-98`), and their super SEO labels (`+page.svelte:38-39`). `sanitizeSeo` drops stored overrides for them (`:262-263`). Their saved overrides are dropped with no migration (D3).
- Add `/help/[slug]` to `DYNAMIC_SEO_ROUTES` (`seo.ts:106`). `dynamicMeta` (`src/lib/server/http/seo.ts:39-60`, products and categories only today) gets a new branch that loads the article from `getHelpContent()`:
  - Title: `applyTemplate(seo.titleTemplate, { '%s': seoTitle || title, '%site%': siteName })`.
  - Description: `seoDescription || summary`, then the site default, then the translated default.
  - Image (D6): `coverImage.url`, else `seo.defaultImageUrl`. This is the same rule as product and category meta (`src/lib/frontend/modules/seo/seo.ts:307`), and it feeds `og:image` (`:363`).
  - Unknown or unpublished slug returns `null`, so `notFound` (noindex) applies.
- The request locale picks the text (`paraglideHandle`, `hooks.server.ts:24-30`).
- Caching: the head depends on locale, so article shells are `cacheable: false` in v1. The landing page's `vary` approach (`hooks.server.ts:111-115`) is the path if caching is wanted later.
- Sitemap: `src/routes/sitemap.xml/+server.ts:26-31` adds published `/help/<slug>` paths. `renderSitemap` already accepts extra paths.
- Structured data: `FAQPage` on `/help`, `BreadcrumbList` on articles.

---

## 8. i18n changes

Follow `docs/i18n.md`: keys in both `id` and `en`, same order, keep `$schema`.

| Area          | Change                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `storefront`  | Remove the 117 help keys, except `storefront_pp_contact_support`, which `src/routes/privacy-policy/+page.svelte:448` also uses. Remove `storefront_seo_help_*`, `storefront_seo_shipping_*`, `storefront_seo_protection_*` (`en.json:288-293`). Keep chrome: search placeholder and label, "Browse topics", "Learn more", "No results", "Frequently asked questions", "Back to help", "Loading", plus the new `storefront_help_empty_title` and `storefront_help_empty_body` (5.6) |
| `common`      | Keep `common_home`, `common_shipping`, `common_free` (used elsewhere)                                                                                                                                                                                                                                                                                                                                                                                                              |
| `admin-super` | New `admin_super_help_*` keys: tabs, labels, block names, buttons, validation text (missing EN/ID, slug locked), image labels, Import starter and Clear all dialogs                                                                                                                                                                                                                                                                                                                |
| `components`  | `components_admin_sidebar_help`                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `labels`      | `labels_audit_action_settings_help`, plus `settings_seo` and `settings_theme` (missing today)                                                                                                                                                                                                                                                                                                                                                                                      |

Content text is not a message. It is chosen with `localize(text, currentLocale())`, falling back to `id` only defensively. Published content always has both locales (D4). Prices in the rates block use `formatMoney`. Optional in the same PR: fix the area table in `docs/i18n.md`.

---

## 9. File-by-file change list

### 9.1 New

| Path                                                                                                 | Purpose                                                                                            |
| ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `src/lib/shared/help.ts`                                                                             | Types, limits, `EMPTY_HELP`, `sanitizeHelp`, `localize`, `helpMissingTranslations`, reserved slugs |
| `src/lib/shared/help-inline.ts`                                                                      | `parseInline`                                                                                      |
| `src/routes/api/storefront/help/+server.ts`                                                          | Public GET                                                                                         |
| `src/routes/api/admin/super/help/+server.ts`                                                         | Superadmin GET and PUT                                                                             |
| `src/routes/help/[slug]/+page.svelte`, `+page.ts`                                                    | Article page; `load` with `prerender = false`, 404 for unknown or unpublished                      |
| `src/routes/(admin)/(super)/admin/super/help/+page.svelte`                                           | Editor                                                                                             |
| `src/lib/frontend/components/help/*.svelte`                                                          | Block, inline and topic components (5.5)                                                           |
| `src/lib/frontend/components/admin/super/help/*.svelte`                                              | Editor components (6.2)                                                                            |
| `src/lib/frontend/components/admin/super/help/starter.ts`                                            | `HELP_STARTER` literal for the Import button, admin-only (3.5)                                     |
| `test/shared/help.test.ts`, `test/shared/help-inline.test.ts`, `test/server/help-validation.test.ts` | Unit tests                                                                                         |

### 9.2 Modified

| Path                                                                                                     | Change                                                                                                               |
| -------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `src/routes/help/+page.svelte`                                                                           | Rewrite (section 5), reads `data.content`                                                                            |
| `src/routes/help/+page.ts`                                                                               | Two-line `prerender` file becomes a `load`                                                                           |
| `src/lib/shared/seo.ts`                                                                                  | Remove two subpage keys (`:13-14`)                                                                                   |
| `src/lib/frontend/modules/seo/seo.ts`                                                                    | Remove `PAGE_COPY` help entries (`:91-98`); add `/help/[slug]` to `DYNAMIC_SEO_ROUTES` (`:106`); article meta helper |
| `src/lib/server/http/seo.ts`                                                                             | `dynamicMeta` handles articles (`:39-60`); `cacheable` false (`:87`)                                                 |
| `src/routes/sitemap.xml/+server.ts`                                                                      | Published article paths (`:26-31`)                                                                                   |
| `src/routes/(admin)/(super)/admin/super/seo/+page.svelte`                                                | Remove two `pageLabels` (`:38-39`)                                                                                   |
| `src/lib/server/http/admin-validation.ts`                                                                | `helpWriteSchema` after `:251`                                                                                       |
| `src/lib/modules/storefront/application/storefront-service.ts`                                           | `getHelpContent()` beside `:164`                                                                                     |
| `src/routes/api/admin/super/settings/+server.ts`                                                         | Reserved key `help` after `:47`                                                                                      |
| `src/lib/frontend/components/admin/AdminSidebar.svelte`                                                  | Help entry after SEO (`:93`)                                                                                         |
| `src/routes/(admin)/(super)/admin/super/+page.svelte`                                                    | Quick link in `quickLinks` (`:52`)                                                                                   |
| `messages/storefront`, `messages/admin-super`, `messages/components`, `messages/labels` (`{id,en}.json`) | Section 8                                                                                                            |
| `test/frontend/seo.test.ts`, `test/server/seo-files.test.ts`, `test/shared/seo.test.ts`                  | Article and sitemap cases                                                                                            |
| `e2e/smoke.spec.ts`                                                                                      | `/help` and `/help/shipping` smoke tests                                                                             |

### 9.3 Deleted

`src/routes/help/shipping/+page.svelte`, `+page.ts`; `src/routes/help/purchase-protection/+page.svelte`, `+page.ts`. The URLs stay. The `shipping` and `purchase-protection` articles come from `HELP_STARTER`: the superadmin imports the starter, writes the shipping-cost FAQ and saves. There is no seeding in code (D1).

Not changed: `SiteFooter.svelte`, `navigation.*.ts`, `TopupProductContent.svelte`, `hooks.server.ts`, `cdn-cache.ts`, `content-service.ts`, `site-settings.ts`, `MediaPicker.svelte`, `src/lib/shared/ids.ts`. `isSeoImageUrl` is reused as is.

---

## 10. Implementation steps

Each step can be verified alone.

1. **Shared model.** `help.ts` (types, `EMPTY_HELP`, `sanitizeHelp`, `localize`, `helpMissingTranslations`) and `help-inline.ts`, with unit tests. Verify: `pnpm run test`.
2. **Write path.** `helpWriteSchema` (publish rules, image rules), slug lock, admin GET and PUT, reserved key, audit. Verify: 401, 403, 400 `details`, 400 `help_slug_locked`, 422 reserved, PUT then GET round trip, Clear all (PUT of `EMPTY_HELP`).
3. **Read path.** `getHelpContent` and `GET /api/storefront/help`. Verify: returns `EMPTY_HELP` when no row exists, and unpublished articles are absent.
4. **Editor.** Home tab, Articles tab, image fields, Import starter, Clear all, missing-translation hints, slug lock hint. Verify: save, reload, a bad href gives an inline error, Import changes only the draft, Clear all persists an empty value, unpublished article gives 404 on the storefront. This step ships with step 5.
5. **Storefront.** `/help` loads content and gets the redesign (mobile first, then desktop) and the empty state (5.6). Add `help/[slug]` with image blocks and cover. Delete the two subroutes. Verify at 375px and 1280px in both locales. `/help/shipping` shows the starter text once imported, without the shipping-cost FAQ until the superadmin writes it.
6. **Article SEO.** Dynamic meta with cover as `og:image`, sitemap, removed keys, `cacheable: false`. Verify with `view-source`.
7. **Navigation and labels.** Sidebar, quick link, audit labels.
8. **i18n cleanup.** After steps 4 and 5: grep each removed key, then delete it from both files.
9. **Tests and checks.** Section 11 and 12.

Steps 1 to 3 have no UI change. Steps 4 and 5 are one release and must not go out before the superadmin has imported and saved the starter content. Otherwise `/help/shipping` and `/help/purchase-protection` show not-found, and the footer and header links (1.2) lead there. Step 6 (og:image from the cover) can follow in a later release. Covers still show on the page in step 5.

---

## 11. Tests

- **Unit (`test/shared`)**
  - `sanitizeHelp`: non-object input gives `EMPTY_HELP`; an invalid topic, FAQ, category or article is dropped alone, and nothing is substituted; `javascript:` and `//` hrefs drop the item; a missing `en` is kept; unknown keys dropped; topics cut to 12.
  - `localize`: `en` when set; `id` when `en` is empty (defensive path only).
  - `helpMissingTranslations`: each empty `id` or `en` is listed with its dotted path, for the home and for articles and blocks, and the same list drives the editor counts.
  - Slug and id rules: valid, too long, uppercase, reserved. Article `id` must match the UUID format.
  - Image URL: `https:` and `/path` accepted; `//host`, `javascript:`, whitespace and more than 500 chars rejected. Alt 120 and caption 300 limits.
  - `parseInline`: `**bold**` and `[x](/account)` become tokens; `[x](javascript:...)`, `[x](//evil)` and unbalanced markers stay text.
- **Server (`test/server`)**
  - `helpWriteSchema` (model: `payment-methods-validation.test.ts`): accepts `EMPTY_HELP` and `HELP_STARTER` (generated ids, shipping-cost FAQ omitted); rejects extra keys, unknown block types, 61 FAQs, duplicate slugs with the dotted path.
  - Publish rule: `published: true` with an empty `en` title, block text or image alt is rejected at its dotted path; the same article with `published: false` is accepted. A home hero or FAQ with an empty `id` or `en` is rejected at its path.
  - Slug lock (D5): a PUT that changes the slug of a stored article `id` gives 400 `help_slug_locked` at `articles.N.slug`. A new `id` with a new slug is accepted, deleting an article and creating one with the same slug is accepted, and a PUT of `EMPTY_HELP` (Clear all) is accepted.
  - API, if the harness can call handlers: 401 without session, 403 for `admin`, 400 with `details`, 422 `help_reserved`, `settings.help` audit entry. Otherwise, cover these in the manual checks.
  - `seo-files.test.ts`: sitemap includes a published slug and omits an unpublished one.
- **Frontend (`test/frontend/seo.test.ts`)**: article meta uses `seoTitle` over `title`, `summary` for description, `coverImage.url` for `og:image` (else `defaultImageUrl`), template applied, unknown slug noindex; `DYNAMIC_SEO_ROUTES` includes `/help/[slug]`.
- **Starter (`test/frontend` or `test/shared`)**: importing `HELP_STARTER` returns a new object with fresh article ids and does not touch the stored value.
- **E2E (`e2e/smoke.spec.ts`, not in `verify`)**: `/help` shows a heading and topic links when content exists, and the empty state when it does not; `/help/shipping` shows an `h1` after the starter is saved; `/help/does-not-exist` shows not-found UI.

---

## 12. Verification

1. `pnpm run verify`: `format:check`, `lint`, `check` (0 errors, 0 warnings), `arch` (`shared/` must not import modules), `check:data`, `check:schema`, `test`.
2. `pnpm run build`. The log must end with `✔ done`.
3. `pnpm run preview`: `/help`, `/help/shipping`, `/help/purchase-protection` return 200; `/api/storefront/help` returns JSON; `/api/admin/super/help` returns 401 without a session.
4. `pnpm run test:e2e` (needs browsers).

Manual:

- 375px: no horizontal scroll on `/help`, `/help/shipping`, an article; tap targets at least 44px.
- 1280px: topic grid, FAQ tabs, contact card.
- EN toggle: every string and field switches. Published content has both locales, so English shows English only.
- Empty state: with no help content, `/help` shows the empty state (5.6). Import starter changes the draft only, and a reload without saving discards it. Clear all persists an empty value.
- Editor: slug is read only after save. Publish is disabled with a reason while an article has gaps. Image upload from the help editor works for superadmin (folder `media`).
- Edit an FAQ, save, reload: change appears in both locales after the cache window.
- Unpublish `shipping`: not-found UI; sitemap no longer lists it.
- `view-source:` on an article: title and description come from the article.
- Audit log shows `settings.help` with before and after.
- Netlify only: purge clears the CDN, so changes appear without waiting.

---

## 13. Risks and open questions

### 13.1 Risks

| Risk                                                           | Mitigation                                                                                                                                                                  |
| -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Help payload grows the settings row                            | Limits (3.4), 200 KB cap on PUT. Help is not in `/api/storefront/site`                                                                                                      |
| CDN staleness for 300s                                         | Admin writes purge on Netlify (`cdn-cache.ts:31-47`). Locally there is no purge. Tell the editor "may take a few minutes"                                                   |
| Losing `prerender` on `/help`                                  | The pages were already SPA shells, so the body was never in the HTML. Only `<head>` came from prerender, and `seoHandle` still sends it. No crawlable-content regression    |
| Existing `/help/*` links                                       | `help/[slug]` matches `shipping` and `purchase-protection`, so no redirect. Unknown slugs return the SPA shell (200) with noindex meta                                      |
| Locale-dependent head cached on CDN                            | `cacheable: false` for article routes                                                                                                                                       |
| Old SEO overrides for the two removed paths are dropped        | Decided (D3, Q4): dropped with no migration. Note it in the release notes                                                                                                   |
| Shipping and purchase-protection URLs show not-found at launch | Steps 4 and 5 ship together. Import and save the starter content first, or in the same release. Footer and header links (1.2) lead to these URLs. Q10 asks about a redirect |
| Slug lock blocks renames; deleting an article changes its URL  | Editor hint, and ConfirmDialog on delete. SEO and inbound links break on delete, as intended (D5)                                                                           |
| Image URL validator accepts any https host                     | The editor only writes `MediaPicker` URLs. A stricter origin check is a follow-up (1.7)                                                                                     |
| SEO picker uploads to `seo`, which the server refuses          | Existing bug (1.7), not fixed here (Q11). Help uses `media`                                                                                                                 |
| Last write wins on concurrent edits                            | Same as SEO editor. A version check is a follow-up                                                                                                                          |
| Status codes differ (400 help and SEO, 422 generic settings)   | Follow the SEO pattern, leave the generic route alone, document it                                                                                                          |
| Inline syntax abuse                                            | Parser makes text, strong and link tokens only; URLs checked; no `{@html}`                                                                                                  |
| Missing EN or ID copy                                          | Published content needs both locales (D4), enforced by `helpWriteSchema`. Drafts stay unpublished. `localize()` falls back to `id` only defensively. The editor counts gaps |

### 13.2 Open questions

- Q1: Decided. The shipping-cost FAQ is left out of `HELP_STARTER`, and the superadmin writes the answer (3.5).
- Q2: Decided. Superadmin only (`super:access`); the `admin` role gets no help editing.
- Q3: Decided. "Clear all content" PUTs `EMPTY_HELP`; no DELETE endpoint.
- Q4: Decided. The old `seo.pages` overrides for the two removed paths are dropped, with no migration (D3).
- Q5: Decided. Contact details come only from `site.contact`.
- Q6: Decided. Both locales are required before publish. Drafts may have gaps, and the home needs both locales to save (D4).
- Q7: Decided. Images are in v1: one cover per article, and `image` blocks, using the `MediaPicker` and `isSeoImageUrl` rules (1.7, 3.4). Topics have no image.
- Q8: Decided. The slug is locked after create. Changing it means deleting the article and creating a new one (D5).
- Q9: Decided. Empty `/help` shows only the contact card.
- Q10: Decided. Missing articles show not-found, no redirect.
- Q11: Decided. Fixed separately: `seo` added to `ADMIN_FOLDERS`.
