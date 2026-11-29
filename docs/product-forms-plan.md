# Plan: per-product forms with super-admin form templates

Repo: `/home/ubuntu/Project/Ecommerce-KKN` (SvelteKit 3, Svelte 5, Drizzle, SQLite + Postgres, modular monolith). Read `AGENTS.md` first. No source was modified while writing this plan.

Feature (from the user): the "Formulir akun top-up" section at `/admin/super/settings` moves to a new `/admin/super/forms` page as form **templates**. Each product gets its own forms, and a product can **inherit** a template. Admins attach forms per product on `/admin/products/[id]`. Buyers choose which forms to fill.

---

## 1. Current state

### 1.1 Super settings UI and its API

- Section mount: `src/routes/(admin)/(super)/admin/super/settings/+page.svelte:5` imports `AccountFormEditor`; the layout picker is at `:237-280`; the mount is `:413-415` (`{#if !loading}<AccountFormEditor active={currentLayout === 'topup'} />`).
- Editor component: `src/lib/frontend/components/admin/super/AccountFormEditor.svelte`
  - `MAX_FIELDS = 20` (`:34`), `Draft` row type (`:22-32`), type list (`:46-53`).
  - Auto-id from label via `slug()` (`:58-65`), `toFields()` (`:92-102`), `validate()` (`:104-119`).
  - Load: `GET /api/storefront/site` then reads `topupAccountForm` (`:164-178`).
  - Save: `PUT /api/admin/super/settings` with body `{ topupAccountForm: fields }` (`:180-209`).
  - Row markup (label, id, type select, required switch, placeholder, help, options textarea) is `:216-387`. This is the field editor to extract and reuse.
- Settings write API: `src/routes/api/admin/super/settings/+server.ts`
  - `PUT` (`:13-40`): `requireSuperadmin` → `settingsWriteSchema` (`src/lib/server/http/admin-validation.ts:185`, a bare `z.record(z.string(), z.unknown())`, so any key is accepted) → `content.putSettings` → `auditRequest('settings.update')`.
- Content service: `src/lib/modules/content/application/content-service.ts:171-184` (`putSettings`, `assertPermission(actor,'super:access')`, upserts each key). `deleteSetting` at `:186-192`.
- Storage: `content_site_settings` (`key` PK, `valueJson` JSON, `updatedBy`, `updatedAt`).
  - SQLite: `src/lib/modules/content/infra/sqlite/schema.ts:76-83`.
  - Postgres: `src/lib/modules/content/infra/pg/schema.ts:78`.
  - The key is `topupAccountForm`, one JSON array, no per-row table.

### 1.2 Field type definitions and defaults

- Domain (server, shared shape): `src/lib/modules/storefront/domain/site-settings.ts`
  - `ACCOUNT_FIELD_TYPES` (`:15-23`), `AccountFormField` (`:26-35`), `ACCOUNT_FORM_MAX_FIELDS = 20` (`:37`).
  - `SiteSettings.topupAccountForm` (`:61`).
  - Defaults `User ID` (required) and `Zone ID` (`:107-126`).
  - `accountFieldId()` (`:168-175`) and `sanitizeAccountForm()` (`:182-217`): the canonical normaliser (label required, id `[a-z0-9_]`, dedupe, select falls back to text without options).
  - `resolveSiteSettings` reads key `topupAccountForm` at `:271-273`.
- Client models: `src/lib/frontend/modules/commerce/models.ts:150-181` (`AccountFieldType`, `AccountFormField`, `AccountDetail`, `SiteSettings.topupAccountForm`).
- Client store: `src/lib/frontend/modules/commerce/site.svelte.ts:24` (DEFAULTS `[]`) and `:97` (`accountForm` derived).
- Checkout module copy of the type: `src/lib/modules/checkout/domain/checkout.ts:102-110`. Checkout cannot import storefront (module boundaries), so the type is duplicated there.
- Zod on the buyer request: `src/lib/server/http/customer-validation.ts:45-55`. `accountDetails` is `z.record(z.string().max(40), z.string().max(1000))`. `checkoutSchema` is also used by `src/routes/api/checkout/+server.ts:22`.

### 1.3 Storefront consumers of the form (buyer flow)

- Storefront site API: `src/routes/api/storefront/site/+server.ts` returns `storefront.getSiteSettings()`. `getSiteSettings` is `src/lib/modules/storefront/application/storefront-service.ts:156-157`.
- Cart: `src/routes/cart/+page.svelte:29-37` (top-up: next step `/checkout/account`, shipping label 0).
- Account step: `src/routes/checkout/account/+page.svelte`
  - `fields = site.accountForm` (`:29`).
  - `continueToPayment` validates with `validateAccountForm` and calls `checkout.setAccountDetails(values)` (`:44-55`).
  - `init` redirects to `/checkout/address` if layout is not topup (`:57-68`).
  - Renders the fields (`:125-188`).
- Checkout store: `src/lib/frontend/modules/commerce/checkout.svelte.ts`
  - `accountDetails: Record<string,string>` (`:10`, `:53`), persisted to `sessionStorage` key `shopix.checkout` (`:66-79`), `setAccountDetails` (`:99-102`), `clear()` (`:104-114`).
- Shared client helpers: `src/lib/frontend/modules/commerce/account-form.ts`
  - `validateAccountForm` (`:12-38`), `isAccountFormComplete` (`:41-46`), `accountFormPayload` (`:49-59`), `readAccountDetails` (`:66-87`, parses the order snapshot).
- Payment page: `src/routes/checkout/payment/+page.svelte`
  - Summary derived from `checkout.accountDetails` (`:62-70`).
  - `placeOrder` sends `accountDetails: accountFormPayload(...)` (`:111-127`).
  - `detailsReady` (`:153-156`); summary rendered (`:226-240`).
- Order creation API: `src/routes/api/checkout/+server.ts:34-44` calls `checkout.placeOrder(cartId, parsed.data, actor, { buyerEmail, buyerName })`. QRIS also calls `payments.createPayment` (`:46-52`).

### 1.4 Server checkout and order storage

- Checkout port: `src/lib/modules/checkout/domain/checkout.ts`
  - `CheckoutInput.accountDetails: Record<string,string>` (`:15-24`).
  - `CheckoutSettings.getAccountForm()` (`:92-100`): returns the form only when `storefrontLayout === 'topup'`.
  - `validateAccountDetails(fields, values)` (`:134-164`): required, length (200 / 1000 textarea), email/tel/number regex, select membership. Returns `AccountDetail[]` (`{id,label,value}`).
- Adapter: `src/lib/server/adapters/checkout-settings.ts:19-22` (`getAccountForm`).
- Service: `src/lib/modules/checkout/application/checkout-service.ts`
  - Top-up branch in `placeOrder` (`:252-255`): `destination = accountSnapshot(validateAccountDetails(accountForm, input.accountDetails))`. No address and no shipping on this branch.
  - `accountSnapshot` (`:163-166`) returns `{ type: 'account', accountDetails: details }`.
  - That object is written into `shippingAddress` **and** `billingAddress` (`:371-372`) of `orders.createOrder` (`:359`). Order storage is therefore `orders_orders.shipping_address_json` / `billing_address_json` (`src/lib/modules/orders/infra/sqlite/schema.ts:30-35`, pg equivalent with `jsonb`).
  - Stock reservation and undo are at `:344-354`.
- Other order readers:
  - Buyer order detail: `src/routes/account/orders/[number]/+page.svelte` imports `readAccountDetails` (`:39`), derives it from `order.shippingAddress` (`:54`), renders it (`:394-420`).
  - Admin order detail: `src/routes/(admin)/admin/orders/[id]/+page.svelte` renders the "account details" card when `readAccountDetails(order.shippingAddressJson)` is non-null (`:630-645`), otherwise the address cards.
  - `src/lib/modules/orders/application/orders-service.ts:886-887` passes the JSON through unchanged. Shipping logic (`:599`, `:613`) reads `shipping` inside the same JSON and is unaffected by top-up orders.
- Emails: none. The repo has no mail-sending code (grep for smtp, sendMail, resend, nodemailer returned nothing). Payment flows (iPaymu, QRIS, `src/lib/modules/payments/`) use the buyer name and email only.

### 1.5 Cart and product model

- Cart line `CartItem` has `productId`, `productSlug`, `variantId` (`src/lib/frontend/modules/commerce/models.ts:195-207`, server `src/lib/modules/cart/domain/cart.ts:23-36` for the item; DB table `cart_items` has only `variantId`, `quantity`, `unitPrice`, `src/lib/modules/cart/infra/sqlite/schema.ts:28-41`). So the server can map cart line → product without a cart schema change.
- Public product page: `src/routes/products/[slug]/+page.svelte:145-147` (`addToCart` → `cart.add(variantId, qty)`). No form UI on the product page today.

### 1.6 Admin product edit page

- Route: `src/routes/(admin)/admin/products/[id]/+page.svelte`. `load()` (`:26-79`) fetches `GET /api/admin/products/:id`, `/api/admin/categories`, `/api/admin/brands`, then renders `<ProductForm {product} {categories} {brands} />` (`:97`).
- Form component: `src/lib/frontend/components/admin/catalog/ProductForm.svelte` (704 lines).
  - `AdminProductDetail` type (`:38-61`).
  - Initial state from `product` (`:109-...`).
  - `buildPayload()` (`:228`) builds the **whole** product body (images, options, variants).
  - `handleSubmit` (`:331`) sends `PATCH /api/admin/products/:id` (or POST for new) and then `goto('/admin/products')`.
  - Tabs: `<Tabs.Root>` at `:393`; triggers general / images / options / variants / stock (`:393-407`); variants content at `:679`, root closes `:696`.
- API: `src/routes/api/admin/products/[id]/+server.ts` (GET `:5-12`, PATCH `:14-68`), validated by `productWriteSchema`.
- Domain schema: `src/lib/modules/catalog/modules/products/domain/product.ts:54-76`. `options` and `variants` use `.default([])`, so **omitting them clears them** on update. That matters for any new field.
- Service: `src/lib/modules/catalog/modules/products/application/product-service.ts` `create` (`:110`), `update` (`:149`, `assertPermission(actor,'catalog:write')`).
- Repositories (both providers): `src/lib/modules/catalog/infra/sqlite/repositories/products.ts` `update` (`:251-314`, one synchronous `db.transaction`; SQLite rule in AGENTS.md) and `src/lib/modules/catalog/infra/pg/repositories/products.ts` `update` (`:249`).
- Table: `catalog_products` (`src/lib/modules/catalog/infra/sqlite/schema.ts:50-87`; pg `schema.ts`). It has `specsJson` JSON (`:74`), but no forms column.
- Catalog owns the product aggregate schema (AGENTS.md "Catalog intentionally owns the aggregate schema").

### 1.7 Super-admin navigation

- Sidebar: `src/lib/frontend/components/admin/AdminSidebar.svelte:63-79` (`superNav` array; settings entry at `:77`, theme at `:78`). Active-state logic `:100-104`.
- Super overview quick links: `src/routes/(admin)/(super)/admin/super/+page.svelte:50-...` (`quickLinks`, `Settings` card at `:51-55`).
- Super layout guard: `src/routes/(admin)/(super)/+layout.server.ts` (requires `super:access`); `(super)/+layout.svelte` wraps in `RequireRole role="superadmin"`.
- Labels: `messages/components/{id,en}.json` (sidebar keys, e.g. `components_admin_sidebar_theme` at `en.json:423`); `messages/admin-super/{id,en}.json` (`admin_super_account_form_*` keys, 33 of them, `en.json:160-192`).

### 1.8 Migrations and tooling

- Scripts (`package.json`): `db:push` (dev shortcut: `setup-db.ts` then `db-tool.ts push`), `db:generate` and `db:migrate` (`db-tool.ts` picks `drizzle.pg.config.ts` or `drizzle.sqlite.config.ts` from `DB_PROVIDER`), `check:data` (`scripts/check-data-ownership.ts`: table prefix = module chain, e.g. `catalog_*`), `check:schema` (`scripts/check-schema-parity.ts`: pg vs sqlite), `arch`, `seed`.
- Drizzle configs: `drizzle.sqlite.config.ts` (schema `src/lib/server/db/schema.sqlite.ts`, out `migrations/sqlite`); `drizzle.pg.config.ts` (schema `src/lib/server/db/schema.pg.ts`, out `migrations/pg`, `schemaFilter: ['auth_app','shop']`).
- Existing migrations: `migrations/sqlite/0000..0003` and `migrations/pg/0000..0003` (`0003_payment_method_columns` is latest; `_journal.json` + snapshots in `meta/`).
- One-off data script precedent: `scripts/rename-catalog-tables.ts` (it handles both SQLite and Postgres via `better-sqlite3` and `postgres`).
- Test fixtures touching the form: `test/contracts/checkout/checkout.contract.ts:25, 173-210`, `test/contracts/checkout/settings.ts` (fake `getAccountForm`), `test/contracts/checkout/checkout.sqlite.test.ts:63-73`, `checkout.pg.test.ts:62-72`. Storefront contract only tests the layout key (`test/contracts/storefront/storefront.contract.ts:304-310`).
- Shared module (`src/lib/shared/`, no module imports allowed): `actor, authz, clock, errors, events, ids, pagination, result, slug, theme, theme-presets`. A good home for the form field model.

---

## 2. Data model changes

### 2.1 Tables (owned by `catalog`, following the `catalog_*` prefix rule)

Catalog owns products and can join its own tables. Put both new tables in `src/lib/modules/catalog/infra/{sqlite,pg}/schema.ts` (and re-export from the aggregate, as `catalog` already does).

```
catalog_form_templates
  id            text PK
  name          text NOT NULL            -- unique per store, max 80
  description   text NULL                -- max 200
  fields_json   JSON NOT NULL            -- AccountFormField[] (same shape as today, max 20)
  created_by    text NULL
  created_at, updated_at

catalog_product_forms
  id            text PK
  product_id    text NOT NULL  FK catalog_products.id ON DELETE CASCADE
  template_id   text NULL      FK catalog_form_templates.id ON DELETE RESTRICT
  name          text NOT NULL            -- display name on this product (defaults to template name)
  description   text NULL
  is_default    boolean NOT NULL DEFAULT false  -- preselected choice; at most one per product
  position      integer NOT NULL DEFAULT 0
  fields_json   JSON NULL                -- ONLY for custom forms or detached copies (template_id NULL)
  created_at, updated_at
  index (product_id, position)
```

Rules enforced in the service (not the DB):

- `template_id IS NULL` means the form is custom and `fields_json` must be set.
- `template_id` set means the form is **linked** and `fields_json` must be NULL. Resolved fields are read from the template at read time.
- Max forms per product: suggest 5 (`PRODUCT_FORMS_MAX`). Max fields per form: 20, same as `ACCOUNT_FORM_MAX_FIELDS`.

Do **not** store a JSON list on `catalog_products` (e.g. a `forms_json` column next to `specsJson`). Reasons: (a) template delete integrity needs a DB-level FK (RESTRICT), which a JSON column cannot give; (b) it is simpler to resolve template references in one join.

`content_site_settings.topupAccountForm` stays as a legacy key until the migration (section 3) removes it.

### 2.2 Shared field model

Move `AccountFieldType`, `AccountFormField`, `ACCOUNT_FIELD_TYPES`, `accountFieldId`, `sanitizeAccountForm` and the email/phone/number validators out of `src/lib/modules/storefront/domain/site-settings.ts` into `src/lib/shared/account-form.ts`. Both catalog (template validation) and checkout (value validation) can import `shared`. Keep `validateAccountDetails` in `checkout/domain/checkout.ts`, importing the shared type. Remove the duplicate type in checkout (`:102-110`) and `models.ts`'s copy should come from the shared module too (or stay as a client mirror, as now).

### 2.3 Semantics of "inherit"

Recommendation: **live link with fork-on-edit**.

- A product form with `template_id` set is live-linked. Editing the template changes every linked product's form at once. This gives one place to fix a typo or add a field for a game or service.
- Editing a linked form on the product page is a **fork**: the UI calls "Detach and customize", which copies the template fields into `fields_json` and sets `template_id = NULL`. Detaching is one-way.
- Deleting a template with links is refused (`RESTRICT`, and the service returns a 409 listing the product names). The super admin must detach or unlink first. A "force detach all" action is optional and not recommended for v1.
- Snapshots protect history. Orders copy field labels and values at placement, so template edits never change past orders (section 5.4).

Copy-on-attach (no link) would be simpler to reason about but turns "inherit" into "duplicate", and every template fix would need manual edits to N products. Live link matches the user's wording.

### 2.4 Buyer choice semantics (decided: Option B, pick exactly one)

- A product's forms are **alternatives**. For example, "Login via Moonton" vs "Login via Google" vs "User ID + Zone ID".
- If a product has one or more forms, the buyer must pick **exactly one** and fill all its required fields. Field-level `required` keeps working inside the chosen form.
- If a product has a single form, it is auto-selected and no picker is shown.
- If a product has no forms, no account data is needed for that product.
- The preselected choice is the form flagged `is_default`, else the lowest `position`. The service enforces at most one `is_default` per product.
- The server rejects zero or more than one form per product, and rejects a form that does not belong to that product.
- A `choice_group` column is not needed: one group per product is implied.

---

## 3. Migration of existing data

1. Schema change (both providers):
   - Add the two tables to `catalog/infra/sqlite/schema.ts` and `catalog/infra/pg/schema.ts`.
   - `pnpm run db:generate` (writes `migrations/sqlite` when `DB_PROVIDER=sqlite`, `migrations/pg` for postgres).
   - `pnpm run db:migrate` (`db:push` is only the dev shortcut; AGENTS.md says production uses generate + migrate).
   - Run `pnpm run check:schema` to confirm parity.
2. Data script `scripts/migrate-topup-forms.ts` (pattern: `scripts/rename-catalog-tables.ts`), idempotent, run once per environment after step 1:
   - Read `content_site_settings` key `topupAccountForm` (fall back to the defaults from `site-settings.ts:107-126` when absent).
   - If there is no template named "Default top-up account" yet, insert `catalog_form_templates` from it. Keep the name as a constant so re-runs find it.
   - If `storefrontLayout === 'topup'`, attach the template as a linked form (`is_default = true`, `position = 0`) to every product that is not archived. If the layout is `regular`, attach to none; the admin can attach later. (Open question 9.2.)
   - Delete the `topupAccountForm` row (or keep it and mark deprecated; see 9.4).
   - Re-run safe: skip attach when a linked form already exists.
3. Existing orders are **not rewritten**. Their snapshot `{ type: 'account', accountDetails: [{id,label,value}] }` in `shipping_address_json` / `billing_address_json` stays valid. Readers (`readAccountDetails`) keep accepting this legacy shape and render it as one unnamed group, titled with the existing `m.admin_ops_order_account_details()` / `checkout_account_card_title()`.
4. New orders write a versioned snapshot (section 5.4). Readers accept both shapes, so there is no flag day.
5. Backward compatibility of checkout payloads: the old client sends `accountDetails: {field: value}`. Accept it for one release by mapping it to the default template's first product form only if the cart contains a product with that linked template. Otherwise reject with 422. (Optional; the deploy can ship client and server together, so this can be skipped.)

---

## 4. Server changes (file by file)

### 4.1 Shared

- NEW `src/lib/shared/account-form.ts`: field types, `AccountFormField`, `ACCOUNT_FORM_MAX_FIELDS`, `accountFieldId`, `sanitizeAccountForm`, `validateAccountDetails` (moved from checkout domain, pure functions only).
- `src/lib/shared/index.ts`: export the new helpers (or import by path, as `theme.ts` does).

### 4.2 Catalog module (`src/lib/modules/catalog/`)

- `infra/{sqlite,pg}/schema.ts`: add `formTemplates`, `productForms` tables plus relations.
- `infra/{sqlite,pg}/repositories/`: NEW `form-templates.ts` (list, get, insert, update, delete-if-unreferenced, count references) and `product-forms.ts` (list by product ids, replace product forms in a transaction). Follow the sync-transaction rule for SQLite (AGENTS.md): no `await` inside `db.transaction`.
- `modules/form-templates/` (NEW, nested under catalog, imported only by catalog's parent): `domain/form-template.ts` (zod `formTemplateWriteSchema`: name, description, fields via `sanitizeAccountForm`-compatible schema), `application/form-template-service.ts` (`list` requires `admin:access` or `catalog:read`; `create`, `update`, `delete` require `super:access`), `index.ts`, `server.ts`.
- `modules/products/domain/product.ts:54-76`: add optional `forms` to `productWriteSchema`:
  - `forms: z.array(productFormSchema).max(5).optional()`.
  - `undefined` means "leave forms unchanged". This is deliberately different from `options`/`variants` (which clear when omitted), because `ProductForm.svelte` may PATCH without forms during rollout.
  - Item shape: `{ id?, templateId?: string|null, name, description?, isDefault, position, fields? }` (refine: at most one `isDefault`); validate `fields` when `templateId` is null (use the shared sanitizer or a zod mirror).
- `modules/products/application/product-service.ts` `update` (`:149`) and `create` (`:110`): pass `forms` to the repository in the same transaction as the product write. Verify every `templateId` exists (404 or 422 otherwise) and that the caller can read the template.
- `infra/{sqlite,pg}/repositories/products.ts`: `findDetail` (both providers, `productSelection` at sqlite `:31-52`) returns `forms` with the resolved template fields joined in. `update` (sqlite `:251-314`) replaces `catalog_product_forms` rows for the product when `input.forms !== undefined`.
- Public read: `modules/browse/` (`browse-service.ts`, `domain/browse.ts`, `PublicProductDetail` at `domain/browse.ts:131`) adds `forms: PublicProductForm[]` (resolved, no internal ids beyond the product form id). `loadProductParts` (`domain/browse.ts:184-186`) is the place.
- Product-forms port for checkout: add `getProductForms(productIds: string[]): Promise<Result<Map<productId, ResolvedProductForm[]>>>` to `modules/products/server.ts` (exported through `catalog/server.ts`). Checkout already depends on `catalog.products`, so no new dependency.

### 4.3 Storefront module

- `modules/storefront/domain/site-settings.ts`: remove `topupAccountForm` from `SiteSettings`, `defaultSettings`, and `resolveSiteSettings` (`:61`, `:107-126`, `:239-241`, `:271-273`). Import the field type from `shared`. Keep `storefrontLayout`.
- `storefront-service.ts`: no change other than the type.

### 4.4 Checkout module

- `domain/checkout.ts`:
  - `CheckoutInput.accountDetails` (`:19-20`) becomes `forms?: Array<{ productFormId: string; values: Record<string,string> }>`. Keep `accountDetails` only if the legacy path is kept (section 3.5).
  - Remove `CheckoutSettings.getAccountForm` (`:92-100`) and the local `AccountFormField` type (`:102-110`).
- `application/checkout-service.ts`:
  - Replace the top-up branch (`:252-255`). Cart-based resolution: collect `current.items.map(i => i.productId)`, call `catalog.products.getProductForms(...)`.
  - For each cart product that has forms: exactly one submitted entry must reference one of that product's forms (none → 422 `account_form_choice_required`; two or more → 422 `account_form_choice_multiple`). A `productFormId` that does not belong to the product → 422 `account_form_unknown`. The chosen form's values go through `validateAccountDetails(form.fields, values)`.
  - Decide the "account branch" per cart: if any product has forms, use the details branch (no address, as today for topup). Open question 9.3 covers whether the address branch also needs to run.
  - `accountSnapshot` (`:163-166`) becomes `{ type: 'account', version: 2, forms: [{ productId, productFormId, templateId, name, details: AccountDetail[] }] }`. Keep `version` so readers can tell the shapes apart.
  - Write it to both `shippingAddress` and `billingAddress` (`:371-372`), as today, so existing readers keep working.
- `src/lib/server/adapters/checkout-settings.ts:19-22`: drop `getAccountForm`.
- `src/lib/server/http/customer-validation.ts:45-55`: `checkoutSchema` gets `forms: z.array(z.object({ productId: z.string().min(1).max(100), productFormId: z.string().min(1).max(100), values: z.record(z.string().max(40), z.string().max(1000)) })).max(50).optional().nullable()`, with one entry per product that has forms. Remove `accountDetails`.

### 4.5 Super settings

- `src/routes/api/admin/super/settings/+server.ts`: no route change. After the migration, `topupAccountForm` is no longer written by the UI. Optionally reject that key with 422 so it cannot come back by accident. `settingsWriteSchema` (`admin-validation.ts:185`) can stay permissive.

### 4.6 New super-only and admin routes

- NEW `src/routes/api/admin/super/form-templates/+server.ts`: `GET` list + `POST` create (superadmin via `requireSuperadmin`, `auditRequest('form_template.create')`).
- NEW `src/routes/api/admin/form-templates/+server.ts`: read-only `GET` for regular admins (product editor). **[Review fix]** It cannot live under `/api/admin/super/*`: `adminScope()` in `src/lib/server/http/access.ts:45-47` marks every `/api/admin/super/` path as super-only, so a normal admin would get 403.
- NEW `src/routes/api/admin/super/form-templates/[id]/+server.ts`: `PUT` and `DELETE` (superadmin, audited). `DELETE` returns 409 with the referencing products when `RESTRICT` triggers.
- Pattern to copy: `src/routes/api/admin/super/settings/+server.ts` (`requireSuperadmin`, `auditRequest`, `Response.json`).
- `src/routes/api/admin/products/[id]/+server.ts`: no route change needed, since PATCH already validates `productWriteSchema`. GET returns the new `forms`.

### 4.7 Orders

- No schema change. `orders-service.ts` passes the JSON through (`:886-887`). Only `readAccountDetails` changes (client, section 5.4).

---

## 5. UI changes (file by file)

### 5.1 New super page: `/admin/super/forms`

- NEW `src/routes/(admin)/(super)/admin/super/forms/+page.svelte`:
  - List of templates in a `DataTable` (name, field count, linked-product count, updated). Add button opens a dialog (same pattern as `settings/+page.svelte` dialogs `:44-55`) or links to `forms/[id]` (choose one; `forms/[id]/+page.svelte` is cleaner for the field editor).
  - Each row: edit, delete (AlertDialog, disabled when linked-product count > 0, with the reason).
- NEW `src/routes/(admin)/(super)/admin/super/forms/[id]/+page.svelte` (optional): template editor.
- NEW shared component `src/lib/frontend/components/admin/forms/FormFieldsEditor.svelte`: extract the row editor from `AccountFormEditor.svelte` (`Draft` type `:22-32`, `slug()` `:58-65`, `toFields` `:92-102`, `validate` `:104-119`, row markup `:216-387`). Props: `fields` (bindable), `max`. Used by both the template editor and the product custom-form editor.
- DELETE `src/lib/frontend/components/admin/super/AccountFormEditor.svelte` after the extraction (its load/save are replaced by the template page).
- `src/routes/(admin)/(super)/admin/super/settings/+page.svelte`:
  - Remove the import (`:5`) and the mount (`:413-415`).
  - Keep the layout picker (`:237-280`). Its description text (`admin_super_settings_layout_topup_desc`) should point to product forms.
- `src/lib/frontend/components/admin/AdminSidebar.svelte:63-79`: add `{ label: () => m.components_admin_sidebar_forms(), href: '/admin/super/forms', icon: FileText }` (or `ClipboardList`) right after the Settings entry (`:77`). Import the icon from `@lucide/svelte`.
- `src/routes/(admin)/(super)/admin/super/+page.svelte:50-55`: add a quick-link card for Forms.
- Messages: NEW keys in `messages/admin-super/{id,en}.json` (for example `admin_super_forms_title`, `..._desc`, `..._new`, `..._in_use`) and `messages/components/{id,en}.json` (`components_admin_sidebar_forms`). Keep the existing `admin_super_account_form_*` keys and reuse them in `FormFieldsEditor`. Edit only these area files.

### 5.2 Product edit page: forms tab

- `src/lib/frontend/components/admin/catalog/ProductForm.svelte`:
  - Add a `forms` tab trigger after `variants` (`:393-407`) and a `Tabs.Content value="forms"` before `</Tabs.Root>` (`:696`).
  - Tab UI: ordered list of alternative forms (move up/down, "default" radio, name; helper text says the buyer picks one). Actions: "Attach template" (select from `GET /api/admin/form-templates`), "Custom form" (uses `FormFieldsEditor`), "Detach and customize" for linked forms, "Remove".
  - `buildPayload()` (`:228`): add `forms` (send only when the tab was touched, or always; see 4.2, `undefined` means unchanged).
  - `AdminProductDetail` type (`:38-61`): add `forms`.
- `src/routes/(admin)/admin/products/[id]/+page.svelte`: no load change if `GET /api/admin/products/:id` returns `forms` (one request). The template list is fetched by the component.
- NEW `src/lib/frontend/components/admin/catalog/ProductFormsField.svelte` to keep ProductForm.svelte from growing (it is already 704 lines). Mirror `ProductImagesField.svelte` / `ProductOptionsEditor.svelte`.

### 5.3 Buyer side

- `src/lib/frontend/modules/commerce/site.svelte.ts:24, 97`: remove `topupAccountForm`. Add a per-product lookup from the cart.
- `src/lib/frontend/modules/commerce/models.ts:150-181`: remove `topupAccountForm`; add `PublicProductForm` (product form id, name, description, required, fields) and `forms` on the product detail model.
- `src/lib/frontend/modules/commerce/checkout.svelte.ts:10, 53, 99-114`: replace `accountDetails: Record<string,string>` with `formValues: Record<productFormId, Record<string,string>>` and `chosenForm: Record<productId, productFormId>`. `readDetails` (`:20-25`) must reject the old flat shape (clear it, do not crash). Bump `STORAGE_KEY` to `shopix.checkout.v2` so stale sessions are dropped.
- `src/routes/checkout/account/+page.svelte`:
  - `fields = site.accountForm` (`:29`) becomes the list of forms from the cart's products (fetched from `GET /api/storefront/products/:slug` per product or one call to a new `GET /api/cart/forms` that returns forms for the cart's products; the second is preferred).
  - Render one section per cart product that has forms. Show a radio/segmented picker of the form names (hidden when there is only one), preselected with the default form, then the chosen form's fields. Values are kept per `productFormId`, so switching back and forth does not lose input.
  - `continueToPayment` (`:44-55`) validates only the chosen form of each product with `validateAccountForm` (`account-form.ts:12-38`).
  - `init` (`:57-68`): skip to address/payment when no cart product has forms, instead of checking `storefrontLayout`. Open question 9.3.
- `src/lib/frontend/modules/commerce/account-form.ts`:
  - `validateAccountForm` / `isAccountFormComplete` / `accountFormPayload` (`:12-59`): take a form list, return errors keyed by `productFormId:fieldId`.
  - `readAccountDetails` (`:66-87`): accept the legacy shape (`accountDetails`) and the v2 shape (`forms`). Return a list of groups: `{ name: string | null; details: AccountDetail[] }[]`. Legacy becomes one group with `name: null`.
- `src/routes/checkout/payment/+page.svelte`:
  - `accountDetails` derived (`:62-70`) becomes grouped by form (name header per group).
  - `placeOrder` (`:111-127`) sends `forms: [...]` with one `{productId, productFormId, values}` per product (the chosen form only) instead of `accountDetails`.
  - `detailsReady` (`:153-156`) checks that every product with forms has a chosen, valid form.
  - Summary render (`:226-240`) iterates groups.
- `src/routes/cart/+page.svelte:29-37`: `isTopup` and `nextStep` need to follow the same "has product forms" rule as the account page.
- `src/routes/checkout/address/+page.svelte:308`: same rule (redirect to account step when the cart needs it).
- `src/lib/frontend/components/...` product detail `src/routes/products/[slug]/+page.svelte`: optional small line "Membutuhkan N data akun saat checkout" (copy from `messages`). No selection UI here in v1.

### 5.4 Order display (both sides)

- Buyer `src/routes/account/orders/[number]/+page.svelte:39, 54, 394-420`: render groups (name as sub-heading, then dl) instead of one dl.
- Admin `src/routes/(admin)/admin/orders/[id]/+page.svelte:630-645`: same grouped rendering. Keep the legacy branch so old orders render.
- Snapshot shape written on new orders:

```json
{
	"type": "account",
	"version": 2,
	"forms": [
		{
			"productId": "...",
			"productFormId": "...",
			"templateId": "... or null",
			"name": "Akun game",
			"details": [{ "id": "user_id", "label": "User ID", "value": "12345" }]
		}
	]
}
```

The `name` and field `label`s are copied at placement, so later template edits do not change old orders. This is the "snapshot of field labels" the brief asked for.

---

## 6. Validation and security

- Authorization:
  - Template create, update, delete: superadmin only. Server check `requireSuperadmin` on the route and `assertPermission(actor,'super:access')` in the service (matches `content-service.ts:173`).
  - Template read: any admin with `admin:access` (or `catalog:read`), so the product editor can list them.
  - Product forms (attach, detach, reorder): `catalog:write` (same as `products.update`).
  - Buyer submit: `requireUser` (already on `api/checkout`).
- Server-side resolution, never trust the client:
  - The server loads the cart's products and their forms from the DB at `placeOrder`. The client only sends `productFormId` plus values.
  - Reject `productFormId`s that do not belong to the cart's products (422).
  - Not exactly one form per product that has forms → 422 with a message key.
  - Values validated by `validateAccountDetails` per form (length, email, tel, number, select membership). Unknown field keys are dropped (existing behavior).
  - Max forms per request (10) and per field value (1000, existing).
- Template fields are sanitised on write (`sanitizeAccountForm` or the zod mirror), so the stored `fields_json` never holds an invalid id or select without options.
- Snapshot is written server side from the DB rows, not from client labels. Keep `productFormId` and `templateId` in the snapshot for traceability.
- Race: a template can change between page load and placement. The server validates against the current DB state. If the chosen form was removed or a product gained forms after the buyer loaded the page, the response is 422 "form changed, please reload"; the client re-fetches `cart/forms` (the checkout store keeps values by `productFormId`, so unchanged forms keep their values).
- Delete RESTRICT: enforce in the DB (FK RESTRICT) and in the service (count linked forms before delete, return 409 with product names).
- Audit: `auditRequest` for template create, update, delete and for product form changes (settings pattern, `src/routes/api/admin/super/settings/+server.ts:34-38`).
- Keep the existing rule that `/api/storefront/site` no longer returns form data (its consumers are the account page and the old editor only).
- Output escaping: labels and values are rendered as text by Svelte. No `{@html}`.

---

## 7. Verification steps

Per AGENTS.md:

1. `pnpm run db:generate` (set `DB_PROVIDER=sqlite` and `DB_PROVIDER=postgres` in turn), then `pnpm run db:migrate` on a copy of the local SQLite DB (`SQLITE_PATH`, default `./data/ecommerce.sqlite`).
2. `pnpm run check:schema` (pg/sqlite parity), `pnpm run check:data` (table prefixes `catalog_*`), `pnpm run arch` (module boundaries: the form-template submodule must not be imported from outside catalog; `#shared/account-form.ts` must not import modules).
3. Run the data migration script on a copy; re-run it to prove idempotence.
4. `pnpm run i18n:compile` (runs inside `check`), `pnpm run check` (0 errors, 0 warnings), `pnpm run lint`, `pnpm run format:check`.
5. Tests: `pnpm run test:sqlite`; `pnpm run test:pg` with `TEST_DATABASE_URL` set. Update fixtures in `test/contracts/checkout/*` (fake settings now needs product forms through a fake catalog port) and add contract cases: no form chosen for a product → 422; two forms for one product → 422; form of another product → 422; single-form product accepted; product without forms needs no entry; snapshot v2 shape; legacy order still reads; template delete while linked → 409; `topupAccountForm` key no longer read.
6. `pnpm run build` (log must end with `✔ done`), `pnpm run preview`, smoke-test: `/admin/super/forms` (200 SPA shell), `/admin/super/settings` (form section gone), `/admin/products/<id>` (forms tab).
7. Manual end-to-end on the dev server (`pnpm run dev`): as superadmin create a template, attach to product A as linked and to product B with two alternative forms (one linked, one custom); as a buyer with A and B in the cart, switch between alternative forms, submit one, then verify the order detail (buyer and admin) shows grouped values, and that editing the template does not change the placed order.
8. `pnpm run verify` runs the whole chain (format, lint, check, arch, check:data, check:schema, test).

---

## 8. Suggested order of work

1. `shared/account-form.ts` extraction (pure refactor, tests stay green).
2. Schema and migrations for `catalog_form_templates` and `catalog_product_forms`, both providers, plus parity check.
3. Catalog services and repositories: templates CRUD (super), product forms in `productWriteSchema` and `findDetail`, `getProductForms` port.
4. Checkout: new input and snapshot v2, remove `getAccountForm`; update contract tests.
5. Data migration script, run on a DB copy.
6. Super `/admin/super/forms` page with extracted `FormFieldsEditor`; remove the settings section; sidebar and overview links.
7. Product edit page forms tab.
8. Buyer account step (per-form sections, optional toggles), payment summary, cart/address redirects.
9. Order display (buyer and admin) with legacy fallback.
10. Verification and cleanup (delete `AccountFormEditor.svelte`, dead `topupAccountForm` code and messages).

---

## 9. Open questions

1. ~~Buyer choice model~~ **Decided: Option B.** Exactly one form per product, picked by the buyer (§2.4).
2. **Migration default**: attach the legacy "Default top-up account" template to all active products only when the store layout is `topup` (recommended), or to all products regardless?
3. **Storefront layout**: does `storefrontLayout = 'topup'` keep controlling the shell (no address, no shipping, account step), or should the account step appear for any store whenever a cart product has forms (more general, but then a regular store with forms also needs an address step)? Recommendation: keep the layout for v1 and make the account step depend on "cart has forms" only inside topup stores.
4. **Legacy key**: delete `content_site_settings.topupAccountForm` after the migration, or keep it read-only for one release as a fallback?
5. **Template delete**: block while linked (recommended), or detach all linked forms automatically (copy them into each product first)?
6. **Limits**: 5 forms per product and 20 fields per form (as now)? Confirm.
7. **Attach permission**: may any admin with `catalog:write` attach any template, or only superadmins?
8. **Language**: UI copy is Indonesian first (`id`). Confirm the picker wording, e.g. "Pilih metode data akun".

---

## 10. Review notes (Opus check of the Haiku draft)

I checked the main claims against the code: the `AccountFormEditor.svelte` location, the top-up branch of `checkout-service.ts:251-255`, the `options`/`variants` `.default([])` in `product.ts`, `CartItem.productId` on the server, the existing checkout → catalog dependency, and the `src/lib/shared/` contents. All of them hold. Corrections and additions:

1. **Template read route (fixed above, §4.6).** `/api/admin/super/*` is super-only through `adminScope()`, so the admin-readable list moves to `/api/admin/form-templates`.
2. **Mixed carts.** On this branch a store can sell physical goods (KiriminAja) and top-up products. The account-vs-address choice in `placeOrder` should therefore not be all-or-nothing per store. Rule: validate product forms whenever any cart product has forms. Require the address and shipping step when any cart product is physical (has `weightGrams`, or a non-topup layout). Both steps can run in the same order. Store the snapshot under a new `accountDetails` key inside the destination JSON, next to the address, instead of overwriting `shippingAddress` with a non-address object. Readers then check `destination.accountDetails`, while legacy `{type:'account'}` orders keep the old reader path. This answers open question 9.3 better than "keep layout for v1".
3. **Per-line, not per-product.** If the same product is in the cart twice (for example diamonds for two different accounts), per-product forms cannot tell the lines apart. For v1, treat values as per product and document the limit. Keying by `cartItemId` would fix it later.
4. ~~Ambiguity~~ resolved as Option B (pick exactly one per product). Original note: It can mean (a) the buyer toggles optional forms or picks one of several forms (the draft assumes this), or (b) the admin picks which template fields or forms apply to each product. The design supports (b) anyway through attach/detach/custom. Confirm (a) with the user, toggle vs pick-one.
5. **Simplify the migration.** Skip the backward-compatible flat `accountDetails` payload (§3.5). Client and server deploy together, and bumping the sessionStorage key already drops stale state.
6. **Snapshot keeps `productName`.** Add `productName` to each v2 form group so admins can tell which product a value set belongs to without a lookup.
7. **Order of work.** Steps 1-2 (shared extraction plus schema) can ship as one PR. Steps 3-10 depend on them.
