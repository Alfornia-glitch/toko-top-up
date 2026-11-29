# orders

Orders, their items, timeline events, shipments, payments and return requests, for customers and the admin back office.

## Public API

- `index.ts`: DTOs (`Order`, `AdminOrderDetail`, `CustomerOrderDetail`, `CreateOrderInput`, …) and `ORDER_TRANSITIONS`.
- `server.ts`: `createOrdersServices({ ..., users })` returning `{ orders, returns }`.

## Owned tables

- `orders_orders` — `user_id` and `coupon_id` are plain ids, not foreign keys.
- `orders_items` — `variant_id` and `product_id` are plain ids; the name, SKU, image and price are snapshots, so history survives product changes.
- `orders_events`, `orders_shipments`, `orders_payments` — cascade with their order; `actor_user_id` is a plain id.
- `orders_returns`, `orders_return_images` — return and exchange requests; `user_id`, `exchange_variant_id` and `resolved_by` are plain ids. They cascade with their order and order item.

## Ports

- `OrdersUserDirectory` — read-only lookup of user names and emails (and search by name or email). The module does not own user accounts, so the runtime supplies the adapter (`src/lib/server/adapters/orders-users.ts`).
- `OrderStock` — releases a cancelled order's reserved stock when a payment fails. Stock belongs to catalog, so the runtime supplies the adapter (`src/lib/server/adapters/order-stock.ts`).

## Service-to-service API

- `createOrder` — used by checkout. Inserts the order, items, a `placed` event and the payment in one transaction and returns the generated order number.
- `cancelOrder` — compensation used by checkout when a later step fails. Marks the order cancelled; a succeeded payment becomes `refunded`, a pending one becomes `failed`. Idempotent. Stock is not released here; checkout releases it.
- `attachPaymentSession` — stores a gateway session id and checkout URL on a payment.

## Payments

- `settlePayment(paymentId, { providerRef?, method?, note?, paidAt?, actor })` — the admin confirms a pending payment. The payment succeeds, a pending order moves to paid, and the payment status becomes paid, all in one transaction. Settling an already succeeded payment changes nothing.
- `failPayment(paymentId, { reason, actor })` — the payment fails and its pending order is cancelled, releasing stock through `OrderStock`. A cancelled order is returned unchanged.
- `updateOrder` with `status: 'paid'` on a pending order settles its pending payment, so the payment row and the order header agree.
- `listPaymentsForOrder`, `getPaymentById` — admin reads.

## Returns

- `returns` service: customers request a return for an item of their own order; admins review, approve and resolve it. Status changes follow `RETURNS_TRANSITIONS`, and every update writes a `return_update` event to the order timeline in the same transaction.

## Events

- Emits and consumes none.

## Permissions

- Admin operations (`listOrders`, `getOrder`, `updateOrder`, `createShipment`, `settlePayment`, `failPayment`, `listPaymentsForOrder`, `getPaymentById`) require `admin:access`.
- `listMyOrders` and `getMyOrder` act on the calling actor's own orders; another user's order reads as not found.
- Status changes follow `ORDER_TRANSITIONS`; shipping is refused for pending, cancelled and refunded orders.

## Allowed dependencies

- `shared` only.
