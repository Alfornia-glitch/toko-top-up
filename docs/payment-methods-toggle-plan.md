# Plan: admin can show or hide checkout payment methods

Repo: `/home/ubuntu/Project/Ecommerce-KKN` (branch `toko-top-up`). Paths below are relative to that root. No source was modified to write this plan.

Feature: a superadmin turns each payment method on or off. A method is shown to the buyer at `/checkout/payment` only when it is enabled by the admin AND available (its provider is configured).

---

## 1. Current state

### 1.1 Methods the buyer can see today

The checkout accepts three top-level methods. Their values are fixed in code, not in the database.

| Method (`payment.method`) | Shown to buyer                                                       | Provider / config                                                                                              | Server accepts it                                                                                       |
| ------------------------- | -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `manual`                  | Always (`src/routes/checkout/payment/+page.svelte:359-379`)          | none; sub-options `cash`, `bank_transfer`, `other` hard-coded at `+page.svelte:47-63`, default `cash` at `:38` | zod enum `src/lib/server/http/customer-validation.ts:61-64`                                             |
| `ipaymu`                  | Only when `data.ipaymuAvailable` (`+page.svelte:95`, `:381-403`)     | env `IPAYMU_VA`, `IPAYMU_API_KEY`, `IPAYMU_SANDBOX` (`src/env.ts:147-158`)                                     | same zod enum; plus gateway check at `src/lib/modules/checkout/application/checkout-service.ts:414-417` |
| `qris`                    | Always (`+page.svelte:405-425`), even when `QRIS_IMAGE_URL` is unset | env `QRIS_IMAGE_URL` (`src/env.ts:76-80`), `PAYMENT_WINDOW_MINUTES` (`:85-88`)                                 | same zod enum; no availability check anywhere                                                           |

Details:

- **Type definitions.** `src/lib/modules/checkout/domain/checkout.ts:7` (`ManualPaymentMethod`), `:13-16` (`CheckoutPaymentInput` with `method: 'manual' | 'ipaymu' | 'qris'`).
- **Provider mapping.** `checkout-service.ts:266-270` maps method to `orders_payments.provider` (`ipaymu`, `qris`, otherwise `manual`). `:464-469` writes `method` only for manual (`manualMethod` or null).
- **Automatic hiding.** iPaymu is hidden automatically when its env vars are missing: `src/lib/server/adapters/payment-gateway.ts:21-35` builds no client, so `isAvailable()` returns false. The runtime wires it at `src/lib/server/runtime.server.ts` (checkout registration, about `:217-230`). QRIS is NOT hidden when `QRIS_IMAGE_URL` is missing: `src/lib/server/payments-config.server.ts:8` passes `null` through, and the buyer's payment page shows a "qris_missing" fallback instead (`src/routes/account/payments/[id]/+page.svelte:247-257`). Manual is never hidden.
- **Currency.** QRIS requires IDR (`src/lib/modules/payments/application/payments-service.ts:221-224`, message key `payment_qris_idr_only`). iPaymu requires IDR through `gateway.isAvailable(currency)`. The checkout page does not hide QRIS for non-IDR stores.

### 1.2 Database

- No table lists methods. The checkout method lives in `orders_payments`:
  - `provider` (`src/lib/modules/orders/infra/pg/schema.ts:118`, sqlite `:116`).
  - `method` (`pg/schema.ts:127`, sqlite `:124`), `provider_session_id`, `checkout_url`, `note`, added by migration `migrations/pg/0003_payment_method_columns.sql` and `migrations/sqlite/0003_payment_method_columns.sql`.
- QRIS also creates a row in a separate table, `payments_orders` (`src/lib/modules/payments/infra/pg/schema.ts:9-30`), with unique-code amounts. Proofs and audit are in `payments_proofs` and `payments_audit_log`.
- **Naming collision.** `customers_payment_methods` (`src/lib/modules/customers/infra/pg/schema.ts:53-70`, served by `src/routes/api/payment-methods/+server.ts`) stores saved cards on the account page (brand, last4). It has nothing to do with checkout. Use a different name for the new setting and API to avoid confusion.

### 1.3 How the payment page gets its data

- `src/routes/checkout/payment/+page.server.ts:3-6`: `load` calls `checkout.getPaymentOptions()` and returns `{ ipaymuAvailable }`.
- `src/lib/modules/checkout/application/checkout-service.ts:311-318`: `getPaymentOptions` returns `{ ipaymuAvailable: gateway.isAvailable(currency) }`. This is the only "options" API. It is not a public HTTP endpoint.
- `src/routes/+layout.ts:2` sets `ssr = false`. The buyer page is a client-rendered SPA. Its data still arrives through the `+page.server.ts` load, which is the same mechanism that delivers `ipaymuAvailable` today.
- The buyer submits to `POST /api/checkout` (`src/routes/api/checkout/+server.ts:7-58`). The body is validated by `checkoutSchema` (`customer-validation.ts:45-65`, `payment` is required). Validation errors return 422 `VALIDATION_ERROR`. For `qris` the route calls `payments.createPayment` (`+server.ts:46-52`).

### 1.4 Admin settings today

- **Storage.** Key/value JSON table `content_site_settings` (`src/lib/modules/content/infra/pg/schema.ts:78-84`; sqlite `src/lib/modules/content/infra/sqlite/schema.ts:76`). Keys in use include `shipping`, `currency`, `storefrontLayout`, `storeName`, `logoUrl`, `theme`, `contact`, `social`, `downloads`.
- **Write path.** `src/lib/modules/content/application/content-service.ts:171-184` (`putSettings`) requires `super:access`, upserts each key, audits `updatedBy`. `deleteSetting` at `:186-192`.
- **Read path.** `src/lib/modules/storefront/application/storefront-service.ts:156-157` calls `resolveSiteSettings(listSettings())`. The resolver is `src/lib/modules/storefront/domain/site-settings.ts`: `SiteSettings` interface `:37-50`, defaults `:52-92`, `resolveSiteSettings` `:131-186` with a `switch` over keys at `:150-181`. Unknown keys are ignored. Each key has a sanitizer (`sanitizeStoreName`, `sanitizeLogoUrl`, `sanitizeTheme`).
- **Checkout reads settings through a port.** `src/lib/server/adapters/checkout-settings.ts:6-23` implements `CheckoutSettings` (`checkout/domain/checkout.ts:107-111`) on top of `storefront.getSiteSettings()`.
- **Existing super-admin endpoints.**
  - Generic: `src/routes/api/admin/super/settings/+server.ts:7-40`, GET and PUT, `requireSuperadmin`, body `settingsWriteSchema = z.record(z.string(), z.unknown())` (`src/lib/server/http/admin-validation.ts:185`). No per-key validation. Audit action `settings.update`.
  - Dedicated, with validation and audit: `src/routes/api/admin/super/theme/+server.ts:9-45` (`themeWriteSchema` at `admin-validation.ts:192-197`, audit `settings.theme` with before/after); `src/routes/api/admin/super/store-identity/+server.ts:16-77`.
  - Read-only status: `src/routes/api/admin/super/integrations/+server.ts:5-9` returns `integrationsStatus()` (`src/lib/server/platform/integrations.ts:13-29`, which already reports iPaymu `configured` and a note, and no QRIS entry).
- **Admin UI.**
  - `src/routes/(admin)/(super)/admin/super/settings/+page.svelte`: store identity card (`:66-124`), generic key table (`:126-142`), and a single-key toggle that PUTs one key to the generic endpoint (`:250-267`, `saveLayout`).
  - Dedicated pages: `super/theme/+page.svelte`, `super/integrations/+page.svelte` (payment gateway card with `Badge` at `:123-135`).
  - Navigation: `src/lib/frontend/components/admin/AdminSidebar.svelte:64-100` (`superNav`). Super landing quick links: `src/routes/(admin)/(super)/admin/super/+page.svelte:51-69`.
  - `/admin/payments` (`src/routes/(admin)/admin/payments/`) is the QRIS proof verification queue. It is not a settings page. Avoid "payments" as the label of the new page.
- **Who should control it.** Super admin (`superadmin`, `super:access`). Every checkout-affecting setting (shipping, currency, storefrontLayout, theme, store name) is super-only. The `admin` role handles day-to-day operations (orders, settle, proof review). Recommendation: superadmin only.

### 1.5 Other buyer-facing places that list or use payment methods

- **Pay-again ("Complete payment").** `src/routes/account/orders/[number]/+page.svelte:173-176` shows the button for any order with `status === 'pending' && paymentStatus === 'pending'`. It links to `/account/payments/{orderId}`. That page calls `GET /api/payments/{id}` (`src/routes/account/payments/[id]/+page.svelte:76`), which calls `getMyPayment` → `ownPayment` (`payments-service.ts:141-148`), which looks up `payments_orders` only. Manual and iPaymu orders have no such row, so the buyer gets "not found" (`+page.svelte:85`). Pay-again works only for QRIS orders. This is an existing gap, and it matters for this feature.
- **No server gate on QRIS payments.** `POST /api/payments` (`src/routes/api/payments/+server.ts:9-27`) calls `createPayment` (`payments-service.ts:210-245`), which checks order status, IDR and amount, but NOT that the order was placed with QRIS. A buyer with a manual or iPaymu order can open a QRIS payment for it.
- **iPaymu resume.** `orders_payments.checkout_url` is stored (`checkout-service.ts:492-497`) but never read by any frontend file. There is no way to resume an unpaid iPaymu session.
- **Callback.** `src/routes/api/payments/ipaymu/notify/+server.ts:12-19` settles paid iPaymu orders. It must not depend on the toggle.
- **Footer.** `src/lib/frontend/components/layouts/regular/SiteFooter.svelte:553-572` shows a static "Secure Payment" badge, not a per-method list. Nothing on product pages, the cart, or the topup footer lists methods (grep for `payment` in those files finds nothing).
- **Public site settings.** `GET /api/storefront/site` (`src/routes/api/storefront/site/+server.ts:4-7`) returns `SiteSettings`. It is CDN-cached (`src/lib/server/http/cdn-cache.ts`), and admin writes purge the cache (`src/hooks.server.ts:113-118`). Whatever is added to `SiteSettings` becomes public.
- **Help page** links to `/account/payment` (`src/routes/help/+page.svelte:52`). That page is saved cards, not checkout.

### 1.6 Tests that exist

- `test/contracts/checkout/checkout.contract.ts:550-670` `describe('payment methods')`: manual pending order, iPaymu session stored (`:574-620`), iPaymu refused when unavailable before reserving (`:622-636`), gateway failure compensation (`:637-670`).
- Fakes: `test/contracts/checkout/settings.ts:12-27` (`CheckoutSettings` fake), `test/contracts/checkout/gateway.ts` (`createFakePaymentGateway({available, failure})`). Wired in `checkout.sqlite.test.ts:73` and `checkout.pg.test.ts:72`.
- Payments contracts: `test/contracts/payments/payments.contract.ts`, `payments.sqlite.test.ts`, `payments.pg.test.ts`, `collision.sqlite.test.ts`, `ipaymu-notify.sqlite.test.ts`.
- Settings resolver: `test/shared/theme.test.ts:81-85` already calls `resolveSiteSettings`. Add cases beside it.

---

## 2. Proposed design

### 2.1 Storage: one site setting, `paymentMethods`

Store it in `content_site_settings` under key `paymentMethods`:

```json
{ "manual": { "enabled": true }, "qris": { "enabled": false }, "ipaymu": { "enabled": true } }
```

Semantics: a missing key, or a missing method id, means enabled. Unknown ids are dropped by the sanitizer.

Why this and not a new table:

- No DDL. A new table needs migrations `0005` in both `migrations/pg` and `migrations/sqlite`, plus `check:schema` parity and `check:data` table-prefix rules. The key/value store needs none of that.
- It is a singleton of three booleans. It does not need relations, history or pagination. The audit log already records the before and after.
- It follows the pattern of `theme`, `storefrontLayout` and `shipping`, which are all super-only settings read through `resolveSiteSettings`.

Why a map and not an `enabledPaymentMethods: string[]` list: with a list you cannot tell "not configured yet" from "explicitly disabled" without a second key. A map with default-true keeps "no row" identical to today and lets a new method default to on.

Manual sub-options (`cash`, `bank_transfer`, `other`) are out of scope for phase 1. See open question Q3.

### 2.2 Offered = enabled AND available

```
offered(method) = enabled(method) AND available(method)

manual  : available = true                          (always)
qris    : available = QRIS_IMAGE_URL is set AND currency === 'IDR'
ipaymu  : available = gateway.isAvailable(currency)  (existing: VA + API key set, IDR)
```

Put the combiner in the checkout domain as a pure function, `resolvePaymentOffers(enabled, availability)`, so it can be unit tested without a database.

Defaults: with no `paymentMethods` row, all methods are enabled. The result equals today's behaviour except for one intended change: QRIS is hidden when `QRIS_IMAGE_URL` is missing or the store is not IDR. See Q1.

### 2.3 Shared constants

Put `PAYMENT_METHOD_IDS = ['manual', 'qris', 'ipaymu'] as const`, the `PaymentMethodId` type, and the labels' keys in `src/lib/shared/payment-methods.ts`, exported from `src/lib/shared/index.ts`. The admin page, the buyer page, the zod schemas and the resolver all need them. `src/lib/shared` is the only place both client and server can import without crossing module boundaries (AGENTS.md "Modular monolith": `shared/` never imports modules). This mirrors `src/lib/shared/theme.ts`, which the resolver already imports.

---

## 3. Server changes, file by file

1. **`src/lib/shared/payment-methods.ts`** (new), exported from `src/lib/shared/index.ts`. Constants and type from 2.3.

2. **`src/lib/modules/storefront/domain/site-settings.ts`**
   - Add `paymentMethods: Record<PaymentMethodId, { enabled: boolean }>` to `SiteSettings` (`:37-50`) and to the defaults (`:52-92`, all enabled).
   - Add `sanitizePaymentMethods(value): Record<...> | undefined`. It accepts only a plain object, keeps only known ids, and keeps only boolean `enabled`. Missing ids default to true.
   - Add `case 'paymentMethods'` to the switch (`:150-181`) and copy the default in the initial object (`:131-144`).
   - Export the new names from `src/lib/modules/storefront/index.ts`, following the pattern used for `STORE_LOGO_*`.

3. **`src/lib/modules/checkout/domain/checkout.ts`**
   - Change `PaymentOptions` (`:53-56`) from `{ ipaymuAvailable }` to `{ methods: Array<{ id: PaymentMethodId; enabled: boolean; available: boolean; offered: boolean }> }`.
   - Add `resolvePaymentOffers` (pure).
   - Extend `CheckoutSettings` (`:107-111`) with `getPaymentMethods(): Promise<Record<PaymentMethodId, { enabled: boolean }>>`.
   - No new imports from storefront. The module stays behind its port.

4. **`src/lib/server/adapters/checkout-settings.ts`** (`:6-23`). Implement `getPaymentMethods()` from `storefront.getSiteSettings()`, the same way `getCurrency` is implemented.

5. **`src/lib/modules/checkout/application/checkout-service.ts`**
   - `CheckoutDependencies` (`:40-52`): add `qrisAvailable: boolean` (or a `paymentAvailability` port object). The runtime computes it from `QRIS_IMAGE_URL`.
   - `getPaymentOptions` (`:311-318`): compute the methods with `resolvePaymentOffers` and return them.
   - `placeOrder` (`:414-417`): replace the iPaymu-only check with a check that `payment.method` is offered. It must run before `reserve` (`:433`), as the current check does. Throw `UnprocessableError('This payment method is not available', { messageKey: 'payment_method_unavailable', details: { method } })`. Nothing is reserved, so no compensation is needed.
   - `CheckoutService` interface (`:92-93`): update the doc comment.

6. **`src/lib/modules/payments/application/payments-service.ts`**
   - `createPayment` (`:210-245`): before creating a new row, require that the order was placed with QRIS (`orders_payments.provider === 'qris'`) and that QRIS is offered. Otherwise throw `UnprocessableError` with `messageKey: 'payment_method_unavailable'`. This also closes the gap in 1.5.
   - Requires the order to expose its payment provider. `getMyOrder` returns `CustomerOrderDetail` (`src/lib/modules/orders/domain/orders.ts`, around `:150-165`). Check whether it includes `payments`; if not, add `provider` to it. This needs a note in the PR.
   - Injected `isOffered(method)` callback in `PaymentsDependencies` (`:52-61`), wired in `src/lib/server/runtime.server.ts` (payments registration, about `:236-244`). Keep the callback so the payments module does not import storefront.
   - Existing `payments_orders` rows stay readable and payable when the method is later disabled. `createPayment` returns the existing view (`:233-236`) before the new check. Put the offer check after that early return, so disabling QRIS does not strand a buyer who already has a QR payment.

7. **`src/lib/server/adapters/payment-availability.ts`** (new, or inline in `runtime.server.ts`). Returns `{ qris: Boolean(QRIS_IMAGE_URL) && currency IDR }` and passes the iPaymu gateway. Use it from the checkout dependencies, the payments dependencies and the admin route, so all three agree.

8. **`src/lib/server/platform/integrations.ts`** (`:13-29`). Add `qris: { configured: Boolean(QRIS_IMAGE_URL), note }` next to `paymentGateway`. Import `QRIS_IMAGE_URL` from `$app/env/private`. Used by the admin page badges.

9. **`src/lib/server/http/admin-validation.ts`** (near `:185-197`). Add

   ```ts
   export const paymentMethodsWriteSchema = z
   	.object({
   		manual: z.object({ enabled: z.boolean() }).optional(),
   		qris: z.object({ enabled: z.boolean() }).optional(),
   		ipaymu: z.object({ enabled: z.boolean() }).optional()
   	})
   	.strict();
   ```

   Build the ids from `PAYMENT_METHOD_IDS` so there is one list.

10. **New route `src/routes/api/admin/super/payment-options/+server.ts`** (name chosen to avoid colliding with the saved-cards `/api/payment-methods`).
    - `GET` (`requireSuperadmin`): `[{ id, label key, enabled, available, configured, note }]`, using the same availability as checkout.
    - `PUT` (`requireSuperadmin`, same shape as `api/admin/super/theme/+server.ts:9-45`):
      1. parse with `paymentMethodsWriteSchema`, 422 `VALIDATION_ERROR` on failure;
      2. merge with the stored value so a partial body works;
      3. compute `resolvePaymentOffers`. If none would be offered, return 422 with `messageKey: 'payment_methods_none_enabled'`, and write nothing;
      4. `content.putSettings({ paymentMethods: merged }, actor)`;
      5. `auditRequest(event, userId, { action: 'settings.payment_methods', entityType: 'site_settings', before, after })`.
    - Check that `errorBody` in `src/lib/server/http/customer-response.ts` (or the admin equivalent) passes `messageKey` through, so the UI can translate it.

11. **`src/routes/checkout/payment/+page.server.ts`** (`:3-6`). Return `{ paymentMethods: options.value.methods }` (or `[]` on error). Replace `ipaymuAvailable`.

12. **`src/routes/api/checkout/+server.ts`.** No change needed. The 422 from the service flows through `customerErrorResponse`. Optionally map the `payment_method_unavailable` code in the client to a retry.

13. **`src/routes/api/storefront/site/+server.ts`.** Do NOT add the toggles to the public payload in phase 1. The checkout page gets them from its own load. If they are added later, the CDN cache is already purged on admin writes (`hooks.server.ts:113-118`).

14. **Generic settings endpoint** (`src/routes/api/admin/super/settings/+server.ts:13-40`). A superadmin could PUT a malformed `paymentMethods` value through the generic editor. The resolver sanitizer (step 2) keeps reads safe. Optionally reject reserved keys (`paymentMethods`) in the generic PUT and point to the new route (Q6).

15. **Audit.** Action `settings.payment_methods`, with before and after, as in the theme route.

---

## 4. Admin UI

- **Location.** A dedicated page at `src/routes/(admin)/(super)/admin/super/payment-options/+page.svelte`, with a `superNav` entry in `AdminSidebar.svelte:64-100` (near Integrations) and a quick link on `super/+page.svelte:51-69`. Reasons: it matches the pattern of `theme` and `integrations`; the generic settings page (`settings/+page.svelte`) is a raw key table, and a toggle there would be easy to break. Label it "Metode pembayaran" / "Payment methods" so it is not confused with `/admin/payments` (the proof queue).
- **Rows.** One row per method (`manual`, `qris`, `ipaymu`):
  - name and description (reuse the existing `checkout_payment_*` keys from `messages/account/*.json`);
  - provider badge using the `Badge` pattern from `super/integrations/+page.svelte:123-135`: "Configured" / "Not configured". For manual, always "Always available";
  - `Switch` from `src/lib/frontend/components/ui/switch` (shadcn, per AGENTS.md; do not hand-write it);
  - when not configured, a hint: "Set QRIS_IMAGE_URL to offer QRIS" or "Set IPAYMU_VA and IPAYMU_API_KEY to offer iPaymu". The switch can still be turned on, but the hint says it has no effect until configured.
- **Guard.** If the switch the admin is about to turn off is the last offered method, disable it and show `admin_super_payment_options_last_warning`. The server also refuses (step 10.3), so the UI guard is only UX.
- **Save.** One Save button, dirty tracking, PUT the whole map. Show the same `errorMessage()` pattern used by `super/settings/+page.svelte`.
- **Accessibility.** Each switch has a label and an `aria-describedby` hint pointing at its status line.

---

## 5. Buyer UI: `src/routes/checkout/payment/+page.svelte`

- Replace `ipaymuAvailable` (`:95`) with `offers = data.paymentMethods` and a `offered(id)` helper.
- Initial `mode` (`:37`, currently `'manual'`): set it to the first offered method in the order manual, qris, ipaymu. If none is offered, leave it empty.
- `selectMode` (`:97-101`): generalise the guard to any non-offered method (currently only iPaymu).
- Wrap each radio block (manual `:359-379`, iPaymu `:381-403` already conditional, QRIS `:405-425`) in `{#if offered('...')}`. Wrap the manual sub-options (`:428-454`) in the manual check.
- Empty state: if no method is offered, show an alert (`checkout_payment_none_available`) and disable the place-order button. Do not allow a submit.
- Stale selection: in the `catch` of `placeOrder` (`:171-185`), if the error code is `payment_method_unavailable` (422), call `invalidateAll()` from `$app/navigation` to reload `data`, reset `mode` to the first offered method, and show `errors_payment_method_unavailable`. This handles an admin turning a method off after the page loaded.
- `paymentPayload()` (`:122-126`) and the `redirectUrl` / QRIS redirects (`:161-169`) do not change.
- `missingStep()` (`:104-120`) does not change.

---

## 6. Existing orders and pending payments

- **Already-created QRIS payments** (`payments_orders` rows): stay viewable and payable (`getMyPayment` does not check toggles, and should not). Recommended: keep it that way.
- **Pending QRIS orders with no payment row yet** (the buyer went back before the QR was opened): a new payment is refused when QRIS is off (step 3.6). The order is not cancelled automatically. The admin can cancel it, or the buyer can order again. Open question Q5.
- **Pending iPaymu orders**: the notify callback (`src/routes/api/payments/ipaymu/notify/+server.ts:12-19`) must keep settling them, whatever the toggle. Gating it would strand paid buyers. There is no resume UI today, so disabling iPaymu only affects new orders.
- **Pending manual orders**: the admin settles them on the order page regardless of the toggle.
- **Disabling a method never cancels or changes an existing order.**
- **Pay-again button** (`account/orders/[number]/+page.svelte:173-176`): today it is broken for manual and iPaymu orders (see 1.5). Recommended in this change: show the button only when the order's provider is `qris` and QRIS is offered. Fixing the link itself (a real "pay" path for iPaymu via `checkout_url`) is a separate task (Q4).

---

## 7. i18n

Base locale is Indonesian (`id`). Add both `id` and `en` (AGENTS.md "Internationalisation"). Run `pnpm run i18n:compile` after editing.

- Buyer (`messages/account/{id,en}.json`, where `checkout_payment_*` lives): `checkout_payment_none_available`.
- Errors (`messages/errors/{id,en}.json`, keys become `errors_<code>` per `src/lib/frontend/i18n/errors.ts`): `errors_payment_method_unavailable`, `errors_payment_methods_none_enabled`.
- Admin (`messages/admin-super/{id,en}.json`): `admin_super_payment_options_title`, `_subtitle`, `_configured`, `_not_configured`, `_always_available`, `_hint_qris`, `_hint_ipaymu`, `_last_warning`, `_saved`, `_save_failed`, `_load_failed`.
- Sidebar and quick link (`messages/components/{id,en}.json`): `components_admin_sidebar_payment_options`, and a quick-link key in the admin-super bundle.

---

## 8. Tests

Unit (pure functions):

- `resolvePaymentOffers`: enabled x available matrix, IDR vs non-IDR for QRIS, missing map means all on.
- `sanitizePaymentMethods` and `resolveSiteSettings` with `paymentMethods`: unknown ids dropped, non-boolean ignored, missing key gives all on. Add beside `test/shared/theme.test.ts:81-85`.

Contracts (`test/contracts/checkout/checkout.contract.ts`, `payment methods` block at `:550`; run in both sqlite and pg):

- Disabled `manual`, `qris` or `ipaymu`: `placeOrder` returns `UNPROCESSABLE` with `messageKey: 'payment_method_unavailable'`, and stock is unchanged, following the pattern at `:622-636`.
- Nothing offered: `getPaymentOptions` returns no offered methods. `placeOrder` for any method fails.
- Update the fake in `test/contracts/checkout/settings.ts:12-27` with `getPaymentMethods`. Add a `qrisAvailable` option to the context built at `checkout.sqlite.test.ts:73` and `checkout.pg.test.ts:72`.

Payments contracts (`test/contracts/payments/payments.contract.ts`, sqlite and pg):

- `createPayment` for an order placed with `manual` or `ipaymu` is refused (this is a new check; existing behaviour is that it succeeds).
- `createPayment` with QRIS disabled is refused for a new order. An existing payment is still returned.
- `getMyPayment` still works for an existing payment when QRIS is disabled.

Route-level (super only, 401/403 without super):

- GET and PUT of `/api/admin/super/payment-options`. PUT with all disabled returns 422 and writes nothing. PUT writes an audit row.

Browser (manual, after `pnpm run dev`):

- Each toggle combination on `/checkout/payment`: the right radios appear, the default is the first offered method, and a stale selection recovers.

---

## 9. Verification (AGENTS.md)

1. `pnpm run check` (0 errors, 0 warnings).
2. `pnpm run lint` and `pnpm run format`.
3. `pnpm run arch` (dependency-cruiser: checkout must not import storefront; payments must not import storefront or checkout).
4. `pnpm run check:data` and `pnpm run check:schema`. Expect no schema change, so both should be unchanged. If a `payments_orders` or `orders_payments` change is needed for the order provider, it is a read, not a DDL change.
5. `pnpm run test:sqlite` and `pnpm run test:pg` (with `TEST_DATABASE_URL`).
6. `pnpm run build` (log must end with `✔ done`), then `pnpm run preview` and smoke the new admin route and `/checkout/payment` (both have `+page.svelte`, so they should return 200 with the SPA shell).
7. Browser check of the toggle matrix on `/checkout/payment` (see section 8). The React prototype has no payment-method screen, so there is nothing to compare against there.

---

## 10. Open questions

- **Q1. Hide QRIS when `QRIS_IMAGE_URL` is unset or the store is not IDR?** Recommended: yes. Today the buyer can choose QRIS and reach a "QR missing" page. This is the one behaviour change for stores that have not configured QRIS. Alternative: keep QRIS visible and only let the admin toggle it.
- **Q2. Can the admin disable `manual`?** Recommended: yes, with the "at least one offered" guard. Manual is the only method that needs no provider.
- **Q3. Toggle the manual sub-options (`cash`, `bank_transfer`, `other`)?** Recommended: phase 2. The three sub-options are also hard-coded in `ManualPaymentMethod` (`checkout.ts:7`), the zod enum (`customer-validation.ts:63`) and the page (`+page.svelte:47-63`).
- **Q4. Fix pay-again for manual and iPaymu orders in this change?** Recommended: only hide the button for non-QRIS orders here. A real iPaymu resume (use `orders_payments.checkout_url`) is a separate task.
- **Q5. Pending QRIS orders with no payment row when QRIS is disabled**: leave them pending, or let an admin cancel them? Lazy expiry (`payments-service.ts:130-139`) only runs on `payments_orders` rows, so an order that never got a payment row is not expired by that path. Worth checking whether the order itself has any expiry; if not, it is a pre-existing gap for a separate ticket.
- **Q6. Block `paymentMethods` in the generic settings endpoint** (`api/admin/super/settings/+server.ts`), so the only write path is the validated route? Recommended: yes.
- **Q7. Role.** Confirm superadmin only (recommended), not `admin`.
- **Q8. Should the setting be visible in the public `/api/storefront/site` payload?** Recommended: no in phase 1 (2.1 and step 13).

---

## 11. Suggested order of work

1. Shared constants (3.1) and the resolver (3.2) with unit tests.
2. Checkout domain, adapter and service (3.3-3.5), contract tests.
3. Payments guard (3.6-3.7), payments contract tests.
4. Admin route and validation (3.8-3.10), route tests.
5. Admin page, sidebar, i18n (4, 7).
6. Buyer page (5), browser check.
7. Verification (9).

---

## 12. Review notes (Opus check of the Haiku draft)

I checked the main claims against the code. They hold: the zod enum `customer-validation.ts:61-64`, the iPaymu-only guard in `placeOrder` (`checkout-service.ts:414-417`), `{ ipaymuAvailable }` as the only option the payment page gets, and the early return for an existing payment in `createPayment` (`payments-service.ts:233-239`). Notes:

1. **The `createPayment` provider check (3.6) is required, not optional.** Without it, a buyer can bypass a disabled QRIS: place a `manual` order, then `POST /api/payments` to open a QR anyway. Keep it in this change. `POST /api/checkout` calls `createPayment` right after a QRIS `placeOrder` (`api/checkout/+server.ts:46-52`), so the order's provider is already `qris` there and the check passes.
2. **Order of checks in `createPayment`:** existing payment → return it (even when QRIS is now off), then provider must be `qris`, then QRIS must be offered. That is what 3.6 says. Keep this order, or buyers with a QR already open get stranded.
3. **Checkout `payment` default.** `placeOrder` falls back to `{ method: 'manual' }` when `input.payment` is missing (`:413`). The HTTP schema requires `payment`, but the service default bypasses the toggle for internal callers. Run the offer check on the resolved `payment`, after the default, so `manual` off is enforced too.
4. **Admin guard and configuration drift.** The "at least one offered" rule on PUT can't stop env changes later. For example, iPaymu is the only one enabled and its keys are then removed. The buyer empty state (§5) covers this, so keep both. The admin page should also show a warning banner when the current state offers nothing.
5. **Scope trim.** Q3 (manual sub-options) and the iPaymu resume (Q4) stay out. Hiding the broken pay-again button for non-QRIS orders is a one-line change, so do it here.
6. **Decisions to confirm with the user:** Q1 (hide QRIS when unconfigured, a behaviour change), Q2 (allow disabling manual), Q7 (superadmin only).

---

## 13. Decisions (user, 2026-12-01). These override the recommendations above.

- **Q1: QRIS stays visible and only the admin toggle hides it.** The `QRIS_IMAGE_URL` and IDR check is NOT part of "offered". Offered means:
  - `manual`: enabled.
  - `qris`: enabled.
  - `ipaymu`: enabled AND the gateway is available (as today).
  - The admin page may still show a "not configured" badge for QRIS as information.
- **Q2: the admin can disable `manual`.** Keep the "at least one offered" guard on save.
- **Q3: the manual sub-options (`cash`, `bank_transfer`, `other`) are in scope.** Each has its own toggle, stored in the same setting, e.g. `{ manual: { enabled, options: { cash, bank_transfer, other } }, qris: { enabled }, ipaymu: { enabled } }`, or in an equivalent flat shape.
  - Manual counts as offered only when it is enabled and at least one sub-option is enabled.
  - The buyer page shows only the enabled sub-options and defaults to the first one.
  - The server rejects a disabled sub-option with 422 `payment_method_unavailable`.
- **Q4: fix pay-again in this change.** The customer order page's "Complete payment" button depends on the provider of a pending order:
  - `qris`: keep `/account/payments/{orderId}`.
  - `ipaymu`: link to the stored `orders_payments.checkout_url`, exposed on the customer order detail as e.g. `paymentUrl`. Hide the button when there is no URL.
  - `manual`: link to `/account/order-tracking?order={orderNumber}`, which shows the manual payment instructions.
  - Pay-again ignores the toggles. Existing orders can always be paid.
- **Q5: the admin cancels pending orders by hand.** No auto-cancel. Check that the admin order page can already move a `pending` order to `cancelled` (`ORDER_TRANSITIONS.pending` includes `cancelled`); add it only if it is missing.
- **Q6: the generic `PUT /api/admin/super/settings` rejects the `paymentMethods` key.** The only way to write it is the validated route.
- **Q7: superadmin only.**
- **Q8: the setting is not in the public `/api/storefront/site` payload.**
- **The top-up product page also follows the toggles.** It renders `PaymentMethodPicker` and `src/routes/products/[slug]/+page.server.ts` loads `ipaymuAvailable`, so both switch to the same offered-methods data the checkout payment page uses.
