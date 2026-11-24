# Payments plan: manual settlement + iPaymu

## Today

`placeOrder` (`src/lib/modules/checkout/application/checkout-service.ts`) records every order as
`status: 'paid'` with a `mock` payment. The `payment` field of the checkout payload is validated, then
dropped. The card form is client-side only. This plan replaces that path.

## Two pipelines

|                                      | Manual ("cash / custom settlement")                                                         | iPaymu                                                                        |
| ------------------------------------ | ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `payment.method` in checkout payload | `manual`                                                                                    | `ipaymu`                                                                      |
| `orders_payments.provider`           | `manual`                                                                                    | `ipaymu`                                                                      |
| Order on placement                   | `status=pending`, `payment_status=pending`, stock reserved, coupon redeemed, cart converted | same                                                                          |
| Then                                 | Admin settles in admin order page (reference + note)                                        | Server creates iPaymu redirect session, client goes to `Data.Url`             |
| Paid by                              | `POST /api/admin/orders/[id]/settle`                                                        | `POST /api/payments/ipaymu/notify` with `status_code=1`                       |
| Failure                              | Admin cancels (existing cancel path releases stock)                                         | `status_code=-2` (expired): payment `failed`, order cancelled, stock released |

Both settle through one idempotent orders-service function `settlePayment(paymentId, {providerRef, paidAt, actor})`:
payment `succeeded` + `paid_at`, order `pending→paid`, `payment_status=paid`, an `orders_events` row.
A second call on an already-succeeded payment is a no-op. Admin `updateOrder(status:'paid')` also
routes through it so the payment row never drifts from the order header.

## Schema (both pg and sqlite trees, keep `check:schema` green)

`orders_payments` gains: `method` text (nullable; e.g. `cash`, `bank_transfer`, iPaymu `via`/`channel`),
`provider_session_id` text, `checkout_url` text, `note` text. `provider_ref` holds the iPaymu `trx_id`
or the manual reference. Generate a migration for each dialect.

## iPaymu client (`src/lib/server/platform/payments/ipaymu.ts`)

- Env (`src/env.ts`, both example env files): `IPAYMU_VA`, `IPAYMU_API_KEY`, `IPAYMU_SANDBOX` (default true),
  `PUBLIC_BASE_URL` fallback to `ORIGIN` / `BETTER_AUTH_URL` for building callback URLs.
- Base: `https://sandbox.ipaymu.com/api/v2` or `https://my.ipaymu.com/api/v2`.
- Request signing: body = `JSON.stringify(payload)` once; `bodyHash = sha256hex(body).toLowerCase()`;
  `signature = hmacSha256hex(key=apiKey, "POST:{va}:{bodyHash}:{apiKey}")`; headers `va`, `signature`,
  `timestamp` (`YYYYMMDDHHmmss`), `Content-Type: application/json`.
- `POST /payment` body: `product[]`, `qty[]`, `price[]`, `description[]`, `returnUrl`, `cancelUrl`,
  `notifyUrl`, `referenceId` (= payment id), `buyerName`, `buyerEmail`, `buyerPhone`, `expired` (24, hours).
  Response `{Status:200, Data:{SessionID, Url}}`.
- Prices are whole IDR. The gateway is offered only when configured **and** the store currency is `IDR`;
  amount = `grand_total_cents / 100`. Line items: one line "Order {orderNumber}" at grand total (avoids
  rounding mismatches with discounts/shipping).
- Exposed to the checkout module through a port in `src/lib/server/adapters/payment-gateway.ts`
  (same pattern as `checkout-settings.ts`), so contract tests use a fake.

## Notify callback (`src/routes/api/payments/ipaymu/notify/+server.ts`)

- **Set the iPaymu dashboard callback content type to `application/json`.** SvelteKit 3 rejects
  form-encoded cross-site POSTs with no `Origin` (CSRF, `csrf.js`) before `handle` runs; JSON bodies
  are not checked.
- Read raw body text. Verify `X-Signature`: normalise (`trx_id`, `status_code`,
  `transaction_status_code`, `paid_off` → int; `is_escrow` → bool; `additional_info` → `[]`), drop
  `signature`, sort keys, JSON-encode with `/` escaped as `\/`, HMAC-SHA256 hex with **VA** as key,
  constant-time compare. Bad signature → 401.
- Look up payment by `reference_id`; check provider `ipaymu` and `total`/`amount` equals expected IDR.
- `status_code` 1 → `settlePayment`; 0 → 200 no-op; -2 → fail + cancel. Always 200 for valid,
  handled-or-duplicate callbacks (iPaymu retries until 200).

## UI

- `/checkout/payment`: replace card/COD/gift tabs with "Cash / manual settlement" and "iPaymu
  (VA, QRIS, e-wallet)" (latter hidden when not available). Response `{orderNumber, redirectUrl?}`:
  go to `redirectUrl` for iPaymu, else order tracking.
- `/checkout/return?order=...` (iPaymu `returnUrl`/`cancelUrl`): shows payment state; the callback is
  the source of truth, not the return visit.
- Admin order detail: "Settle payment" button for pending manual (or stuck iPaymu) payments, with
  reference + note.

## Tests

- Unit: request signing and callback signature verification against fixed vectors.
- Contracts (sqlite + pg): manual checkout leaves order pending; settle marks paid once (idempotent);
  iPaymu checkout with fake gateway stores session/url; gateway failure undoes order and stock;
  expired callback cancels and releases stock.

## Open items

- Store currency is seeded as `USD`; switch to `IDR` before enabling iPaymu.
- iPaymu production needs a static IP + registered domain; Netlify functions have no static egress IP.
  Sandbox works; production may need a proxy with a fixed IP.
- Check-transaction API (`POST /transaction`) response format is not documented publicly; not used
  as a second verification step yet.
- `paid_at` in the callback is parsed as `YYYY-MM-DD HH:mm:ss` in Asia/Jakarta time, and the
  `via`/`channel` value is stored as the method. Both are assumptions to confirm against a live
  sandbox callback.
- Return and cancel URLs keep the `&status=cancelled` marker that checkout already sends and tests
  assert; the return page reads the order state either way.
