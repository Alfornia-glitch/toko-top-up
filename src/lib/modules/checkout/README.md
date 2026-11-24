# checkout

Orchestrates turning a cart into a paid order. It owns no tables.

## Public API

- `index.ts`: `CheckoutInput`, `PlacedOrder`, `CheckoutSettings`, `ShippingMethod`.
- `server.ts`: `createCheckoutServices({ cart, catalog, customers, marketing, orders, settings })` returning `{ checkout }`.

## The flow (`placeOrder`)

1. Validate: the cart is not empty, the address belongs to the buyer, the shipping method exists, every item is still available in the requested quantity, and the gateway (for `ipaymu`) is available in the store currency.
2. Reserve stock with `catalog.inventory.reserve` (a guarded decrement, so concurrent buyers cannot oversell).
3. Create the order as `pending` with its items, a `placed` event and a `pending` payment (`manual` with the chosen method, or `ipaymu`) with `orders.createOrder` (one transaction).
4. For `ipaymu`, open the gateway session outside any transaction and store its id and checkout URL on the payment. The buyer is sent to that URL.
5. Redeem the coupon, when a discount applies, with `marketing.redeemCoupon`.
6. Mark the cart converted.

Manual orders stay pending until an admin settles them (`orders.settlePayment`). Gateway orders are settled by the gateway callback.

There is no cross-module transaction. Instead, a failure in steps 3 to 5 cancels the order (`orders.cancelOrder`) and releases the reserved stock. The cart and the coupon are untouched until the order is fully placed. A crash between steps can still leave reserved stock or an uncounted redemption; the movements are recorded against the order id so they can be reconciled.

## Ports

- `CheckoutSettings` — shipping methods and the default currency come from site settings, so the runtime supplies the adapter (`src/lib/server/adapters/checkout-settings.ts`).
- `PaymentGateway` — opens a redirect session and reports whether it is available. Injected through `createCheckoutServices`; the runtime supplies a stub that reports unavailable until iPaymu is configured (`src/lib/server/adapters/payment-gateway.ts`).
- `publicBaseUrl` — the public origin used to build the gateway's return, cancel and notify URLs.

## Dependencies on other modules

- `cart`, `catalog` (products, inventory), `customers`, `marketing`, `orders` services.

## Events

- Emits and consumes none (inventory emits its own adjusted events).

## Allowed dependencies

- `shared` and the public entries of the modules above.
