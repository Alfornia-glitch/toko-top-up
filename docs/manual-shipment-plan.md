# Manual / self shipment with manual status updates — plan

Goal: an admin can ship an order by hand (the store's own courier, a pickup at the store, or any courier without
an integration) and then move that shipment through its statuses by hand until the package arrives. The customer
sees the same status history they see for KiriminAja shipments.

## What already exists (do not rebuild)

- Checkout flat shipping methods (`SiteShippingMethod` in site settings). Any of them is effectively a manual
  shipment, so checkout needs no changes.
- `ordersService.createShipment` inserts a `provider: 'manual'` shipment, always as `shipped`, and requires a
  tracking number (`shipmentCreateSchema`).
- `applyShipmentUpdate` (courier webhook) updates a shipment's status, appends to `eventsJson`, and moves the order
  forward through `progressedOrderStatus`.
- Customer tracking (`getMyTracking`) only returns `histories` for a live KiriminAja shipment.

## Changes

### Domain (`src/lib/modules/orders/domain/orders.ts`)

1. `ShipmentStatus` gains `in_transit` and `out_for_delivery`. Both move the order to `shipped`.
2. `MANUAL_PROVIDER = 'manual'`, `FINAL_SHIPMENT_STATUSES = ['delivered', 'returned', 'cancelled']`.
3. `ShipmentCreateInput.trackingNumber` becomes optional (self delivery has none). Store `''` when it is missing.
4. New `ManualShipmentUpdateInput { status: ShipmentStatus; note?; location?; trackingNumber?; at? }`.
5. A shipment event is `{ at, status, awb, note, location?, actorUserId? }`. Add `readShipmentEvents(eventsJson)`,
   which parses it defensively into `ShipmentTrackingEntry`-like rows (`{ at, status, code: null, note, location }`).

### Service (`orders-service.ts`)

1. Extract the shared part of `applyShipmentUpdate` into a private `applyStatus(order, shipment, status, { at, awb,
note, location, actorId, source: 'courier' | 'manual' })`, used by both the webhook and the new method. The event
   message is "Courier update: …" for the webhook, as now, and "Shipment update: …" for manual updates.
2. `createShipment` accepts `status` `processing` (packed, not yet handed over) or `shipped` (the default). It
   records a first event in `eventsJson`.
3. New `updateManualShipment(orderId, shipmentId, input, actor)`, admin only:
   - 404 if the shipment does not belong to the order.
   - 409 `shipment_not_manual` for provider shipments, because the courier webhook owns those.
   - 409 `shipment_final` when the shipment is already delivered, returned or cancelled.
   - A repeated status with no new note, location or tracking number is a no-op.
   - Sets `shippedAt` the first time it reaches shipped, in transit or out for delivery, and `deliveredAt` when
     delivered.
   - The order moves forward through `progressedOrderStatus`. It must be shippable (not pending, cancelled or
     refunded).
   - Returns `AdminOrderDetail`.
4. `getMyTracking`: when there is no live provider shipment, use the newest non-cancelled manual shipment and return
   `live: false` plus `status`, `courier` (carrier), `awb` (tracking number or null) and `histories` from its events.
   Also add `note` and `location` to the history entries (optional fields).

### HTTP

- `shipmentCreateSchema`: optional `trackingNumber`, optional `status: 'processing' | 'shipped'`.
- New `shipmentManualUpdateSchema`.
- New `PATCH /api/admin/orders/[id]/shipments/[shipmentId]/+server.ts` (`requireAdmin`), written in the same style as
  the existing POST.

### Admin UI (`src/routes/(admin)/admin/orders/[id]/+page.svelte`)

- The "Ship" dialog gets a status select ("Packed" or "Shipped"), and the tracking number becomes optional.
- In the Shipments card, each manual shipment shows its event timeline. If it is not final, an "Update status" button
  opens a dialog with status, an optional date and time (defaults to now), location, note and tracking number.
- `StatusBadge` gets labels for `in_transit` and `out_for_delivery`.

### Customer UI

- `account/order-tracking` and `account/orders/[number]` render `histories` whenever they are not empty, not only
  when `live` is true, with the note and location.

### i18n

All new strings go in `messages/<area>/{id,en}.json`, with Indonesian first. Run `pnpm run i18n:compile`.

### Tests

Add these to `test/server/shipping/orders-shipments.test.ts`:

- creating a shipment as `processing` keeps the order `processing`
- the manual update path: in_transit, then out_for_delivery, then delivered moves the order to delivered and records
  events
- updates to a provider shipment are rejected
- updates after the final status are rejected
- `getMyTracking` returns the manual history

No schema change: `status` is a text column and the events live in `events_json`.

## Verification

`pnpm run verify` and `pnpm run build` (with the placeholder env vars).
