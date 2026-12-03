# Chapter 2: Orders, payments and returns

This chapter covers the day-to-day work of handling what customers buy: finding orders, moving them through fulfilment, checking bank transfer and QRIS payments, and dealing with returns.

In this chapter

- Orders list
- Order detail: fulfilment, shipping, payments, cancellation and refunds
- Payments: verifying QRIS payment proofs
- Returns list and return detail
- Common questions

---

## Orders list

**Where:** Sidebar > **Orders** · `/admin/orders` · **Who:** Admin or Super Admin.

![Orders list](screenshots/admin-orders.png)

The Orders list shows every order in the store, newest first. Use it to find an order, check whether it has been paid, and see how far fulfilment has progressed.

### What you see

- The **Orders** title and a running total (for example "3 total").
- Filters: **Search**, **Status**, **Payment** and **Fulfillment**.
- Columns: **Order**, **Customer**, **Status**, **Payment**, **Fulfillment**, **Total** and **Placed**.
  - **Payment** and **Fulfillment** appear on wide screens only. On a phone, open the filter button instead.
- The customer's name and email. Orders placed without an account show "Guest".
- Click **Order**, **Total** or **Placed** to sort. Click the same header again to reverse the order.
- 25 orders per page.

> **Tip:** The search box at the top of the screen (next to your name) is not connected to anything yet. Use the **Search** box on each page instead.

### How to find an order

1. Go to **Orders** in the sidebar.
2. Type part of the order number, the customer's name, or the customer's email in **Search** (placeholder "Order number, name or email"). The list updates after a short pause.
3. To narrow the list, choose a value in **Status**, **Payment** or **Fulfillment**.
4. Click the order number to open the order.

Filter options:

| Filter      | Options                                                            |
| ----------- | ------------------------------------------------------------------ |
| Status      | Pending, Paid, Processing, Shipped, Delivered, Cancelled, Refunded |
| Payment     | Pending, Paid, Refunded                                            |
| Fulfillment | Unfulfilled, Partial, Fulfilled                                    |

> **Note:** The **Payment** filter has no "Failed" option. Orders that were cancelled before any money was paid show a failed payment and cannot be found with the Payment filter. To find them, use **Status** set to **Cancelled**.

---

## Order detail

**Where:** Sidebar > **Orders**, then click an order number · `/admin/orders/{id}` · **Who:** Admin or Super Admin.

![Order detail](screenshots/admin-orders-detail.png)

The order page is the single place to see everything about one order: who bought it, what, how it was paid, how it is being shipped, and what has happened to it so far.

### What you see

The page header shows the order number, status badges (order status, payment and fulfilment), and the date it was placed. Two buttons sit at the top: **Back to orders** and **Ship order**.

From top to bottom:

1. **Customer**: name, email and account ID. For guest orders the heading reads "Guest order".
2. **Shipping address** and **Billing address**.
3. **Items**: each product with its SKU, quantity, unit price, line total and item status.
4. **Totals**: subtotal, discount (only if there was one), shipping, tax and grand total.
5. **Fulfillment**: the form for changing the order status, carrier, tracking number and delivery estimate.
6. **Timeline**: every event on the order, newest first, with **Add note** beside it.
7. **KiriminAja pickup**: shown only when the buyer chose KiriminAja for shipping.
8. **Settle payment**: shown only when the order has a bank transfer or iPaymu payment waiting to be settled.
9. **Shipments**: each shipment with its status history, and an **Update status** button for shipments that are not finished yet.
10. **Payments**: payment attempts recorded for this order.
11. **Order notes**: notes the customer wrote at checkout, if any.

### Order statuses and allowed changes

You can only move an order along the paths below. The **Order status** list only offers the options that are allowed from the current status.

| From       | Allowed next status             |
| ---------- | ------------------------------- |
| Pending    | Paid, Cancelled                 |
| Paid       | Processing, Cancelled, Refunded |
| Processing | Shipped, Cancelled, Refunded    |
| Shipped    | Delivered, Refunded             |
| Delivered  | Refunded                        |
| Cancelled  | none (final)                    |
| Refunded   | none (final)                    |

**Ship order** is greyed out while the order is **Pending**, **Cancelled** or **Refunded**. The button shows the message "Shipments cannot be created while the order is ...".

> **Note:** Saving a status change does not ask for confirmation. Read the consequences in the sections below before you save.

### How to update the status, carrier and tracking number

Use this when you change an order's status by hand, for example to mark it as **Processing** or **Delivered**.

1. Open the order.
2. In **Fulfillment**, choose the new value in **Order status**.
3. If you have them, type the **Carrier** and the **Tracking number**.
4. To set a delivery estimate, pick a date and time in **Estimated delivery**. Leave it empty to clear the estimate.
5. Click **Save fulfillment**.

The timeline records "Status changed from X to Y". The button stays disabled while the chosen change is not allowed.

| Field              | Required | Rules and limits                             | Notes                                                                                                                                                                   |
| ------------------ | -------- | -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Order status       | Yes      | Only allowed next statuses (see table above) | Selecting **Paid** on a Pending order is only possible when the order has a bank transfer or iPaymu payment to settle. QRIS orders are verified from the Payments page. |
| Carrier            | No       | Up to 150 characters                         | Shown on the order header                                                                                                                                               |
| Tracking number    | No       | Up to 200 characters                         | Shown on the order header                                                                                                                                               |
| Estimated delivery | No       | Date and time                                | Empty clears the estimate                                                                                                                                               |

> **Caution:** Choosing **Cancelled** or **Refunded** here has side effects. See "How to cancel an order" and "How to mark an order refunded" below.

### How to ship an order

Use **Ship order** to record that a parcel has left the warehouse, or that it has been packed and is waiting for pickup.

![Ship order dialog](screenshots/admin-orders-detail-ship-dialog.png)

1. Open the order and click **Ship order**.
2. In the **Ship order** dialog, type the **Carrier** (for example "FedEx").
3. Choose a **Status**: **Shipped** (the default) or **Packed**.
4. Optionally type the **Tracking number (optional)**.
5. Click **Create shipment**. Click **Cancel** to close the dialog without saving.

| Field                      | Required | Rules and limits          | Notes                                                                                      |
| -------------------------- | -------- | ------------------------- | ------------------------------------------------------------------------------------------ |
| Carrier                    | Yes      | 1 to 150 characters       | The dialog shows "Carrier is required." if it is empty                                     |
| Status                     | Yes      | **Shipped** or **Packed** | **Shipped** marks the order as fulfilled. **Packed** means the parcel is ready for pickup. |
| Tracking number (optional) | No       | Up to 200 characters      | Leave empty if the carrier has not issued one yet                                          |

> **Caution:** Creating a **Shipped** shipment moves the order straight to **Shipped**, including when the order is still **Paid**. The carrier and tracking number you enter also replace the values already shown on the order header. Check both before you click **Create shipment**.

### How to update a shipment

Use this to record each step of a parcel's journey after it has been shipped by hand.

1. Open the order and find the shipment in the **Shipments** card.
2. Click **Update status** on that shipment. (The button is not shown for shipments that are already finished.)
3. In the **Update shipment status** dialog, choose the **Status**.
4. Optionally set the **Date and time** (leave it empty to use the current time), the **Location**, the **Tracking number (optional)** and a **Note**.
5. Click **Save update**.

Statuses you can choose: **Processing**, **Shipped**, **In transit**, **Out for delivery**, **Delivered**, **Returned**, **Problem** and **Cancelled**.

| Field                      | Required | Rules and limits                 | Notes                                        |
| -------------------------- | -------- | -------------------------------- | -------------------------------------------- |
| Status                     | Yes      | One of the statuses listed above |                                              |
| Date and time              | No       | Defaults to the current time     |                                              |
| Location                   | No       | Up to 200 characters             |                                              |
| Tracking number (optional) | No       |                                  | Updates the tracking number if you change it |
| Note                       | No       | Up to 2000 characters            |                                              |

How the order follows the shipment:

- **Processing**, **Shipped**, **In transit** and **Out for delivery** move the order forward to **Shipped** (or **Processing**). They never move it backward.
- **Delivered** moves the order to **Delivered**.
- **Returned**, **Problem** and **Cancelled** are recorded on the shipment, but the order status does not change.
- Once a shipment is **Delivered**, **Returned** or **Cancelled**, it is final and can no longer be updated.
- Shipments booked through a courier integration (KiriminAja) are updated by the courier, not by hand.

### How to settle a bank transfer payment

Use this when a customer has paid by bank transfer or iPaymu and you have confirmed the money arrived. The **Settle payment** card appears only when the order has such a payment waiting.

1. Open the order and find the **Settle payment** card. It shows the method the buyer chose.
2. In **Reference**, type the bank transfer reference or receipt number.
3. Optionally type an internal **Note**.
4. Click **Settle payment**.

Effects:

- The payment becomes **Succeeded**.
- If the order was **Pending**, it becomes **Paid**. The timeline shows "Payment settled via ... (ref ...)".
- Settling an order that is already **Cancelled** or **Refunded** is refused.
- QRIS payments cannot be settled here. Verify them on the Payments page (see below).

| Field     | Required    | Rules and limits      | Notes                                                                                      |
| --------- | ----------- | --------------------- | ------------------------------------------------------------------------------------------ |
| Reference | Recommended | Up to 200 characters  | Bank transfer reference or receipt number. Placeholder: "Bank transfer ref or receipt no." |
| Note      | No          | Up to 2000 characters | Internal only. Placeholder: "Internal note (optional)"                                     |

> **Caution:** **Settle payment** has no confirmation step. Only press it after you have checked the money in your bank account. If the sale is recorded in accounting (automatic posting turned on), settling also records the sale.

### How to add an internal note

Use notes to record phone calls, special requests or anything the team should know about this order.

1. Open the order and scroll to the **Timeline**.
2. Type in the **Write an internal note** box.
3. Click **Add note**.

The note is added to the timeline. It does not change the order status. Notes are internal and are not shown to the customer.

| Field | Required | Rules and limits      |
| ----- | -------- | --------------------- |
| Note  | Yes      | Up to 2000 characters |

### How to cancel an order

Cancel an order when the customer asks for it, when stock cannot be supplied, or when a payment never arrived and will not arrive.

1. Open the order.
2. In **Fulfillment**, choose **Cancelled** in **Order status**.
3. Click **Save fulfillment**.

What happens:

- The order becomes **Cancelled**. This is final.
- The payment status becomes **Refunded** if money had already been paid, otherwise **Failed**.
- Any payment still waiting is marked **Failed**.
- Stock is put back for every item in the order.
- The timeline shows "Order cancelled: Cancelled by admin".

> **Caution:** Cancelling an order does not send money back to the customer. If the customer had paid, refund them yourself and record the refund (see the next section). There is no confirmation step.

> **Caution:** A cancelled order cannot be reopened from this panel. Plan the cancellation before you save it.

### How to mark an order refunded

Use **Refunded** when you have already returned the customer's money outside the system.

1. Open the order.
2. In **Fulfillment**, choose **Refunded** in **Order status**.
3. Click **Save fulfillment**.

What happens:

- The order becomes **Refunded**. This is final.
- The payment status becomes **Refunded**.
- The timeline records the change, and the sale is reversed in accounting if automatic posting is on.

> **Caution:** This panel does not send money to the customer. Pay the refund through your bank or payment provider first, then mark the order **Refunded** to keep the records right.

> **Caution:** Refunding an order does not put its stock back. If the goods come back to the warehouse, add the stock with an adjustment on the Inventory page (see Chapter 3).

### KiriminAja pickup

This card appears only when the buyer chose a KiriminAja shipping service at checkout.

1. In the **KiriminAja pickup** card, open **Pickup schedule** and choose a slot. Only open slots are listed.
2. Click **Book pickup**. If you do not choose a slot, the system uses the first open one.
3. To cancel a booked pickup, click **Cancel pickup**, type a **Cancellation reason** (5 to 200 characters) in the **Cancel KiriminAja pickup** dialog, and confirm.

If the card says "No schedule available", there is no open pickup slot right now. Try again later.

### Timeline and records

The **Timeline** lists order events, newest first: status changes, shipments, payments, verified payments, notes and return updates. It is the main history of an order.

Changes to orders, payments, returns, products, stock and customers are recorded in the timeline or payment history, not in the audit log. The audit log covers support replies and ticket changes, and review decisions. Super Admins can view the audit log.

---

## Payments

**Where:** Sidebar > **Payments** · `/admin/payments` · **Who:** Admin or Super Admin.

![Payments queue](screenshots/admin-payments.png)

Payments is the queue for **QRIS** payments. A QRIS payment uses a unique amount (the order total plus a small code), so the bank transfer can be matched to the right order. The customer uploads a screenshot of the transfer, called a proof. You compare the proof with your bank's account statement and approve or reject it.

This queue is separate from the payments shown on an order page. Bank transfer and iPaymu payments are settled from the order (see "How to settle a bank transfer payment" above).

### What you see

- The **Payments** title, a running total, and the description "Verify QRIS payment proofs against the bank mutation, oldest first."
- A **Status** filter. It defaults to **Awaiting verification**. Options: **Awaiting verification**, **Awaiting payment**, **Rejected**, **Paid**, **Expired** and **All statuses**.
- Columns: **Order**, **Customer**, **Total** (in IDR), **Status**, **Uploaded** (when the latest proof arrived) and **Age** (time since upload, or since the payment was created if no proof has arrived). **Uploaded** and **Age** appear on wide screens only.
- Oldest first, so the longest-waiting payment is at the top. 25 per page.

### QRIS payment statuses

| Status shown in the UI | What it means                                                   | What happens next                                                                                                       |
| ---------------------- | --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Awaiting payment       | Customer has been given an amount to pay and a 30-minute window | Customer uploads a proof (moves to **Awaiting verification**), or the window runs out (moves to **Expired**)            |
| Awaiting verification  | Proof has been uploaded and needs your check                    | You approve (moves to **Paid**) or reject (moves to **Rejected**). It never expires on its own.                         |
| Rejected               | You rejected the proof                                          | Customer can upload a new proof (moves back to **Awaiting verification**) or the window runs out (moves to **Expired**) |
| Paid                   | You approved the payment                                        | Final                                                                                                                   |
| Expired                | The window ran out before a proof was accepted                  | Final. The order is cancelled.                                                                                          |

| From                         | To                    | Who causes it                                        |
| ---------------------------- | --------------------- | ---------------------------------------------------- |
| Awaiting payment             | Awaiting verification | Customer uploads a proof                             |
| Rejected                     | Awaiting verification | Customer uploads a new proof                         |
| Awaiting verification        | Paid                  | You, with **Approve payment**                        |
| Awaiting verification        | Rejected              | You, with **Reject proof**                           |
| Awaiting payment or Rejected | Expired               | Time runs out (the system checks this automatically) |

> **Caution:** When a payment expires, the system cancels the order with the reason "Payment window expired" and puts its stock back. This happens automatically, without a message to you.

### How to approve a QRIS payment

![Payment review](screenshots/admin-payments-detail.png)

1. In the list, click the **Order** of the payment you want to check. The **Payment review** page opens.
2. Look at the **Proof** image on the left. If the image did not load, the page says "The proof image could not be loaded."
3. On the right, read the **Order** card. It shows the total with the unique code, for example "Base Rp 1.000.000 + code 123".
4. Open your bank's mutation (account statement) and find a credit for this exact amount.
5. Tick **I checked the bank mutation for this exact amount (Rp ...)**. The **Approve payment** button is disabled until you do.
6. Click **Approve payment**.

Effects:

- The payment becomes **Paid**.
- The proof is marked approved.
- The order becomes **Paid** (if it was **Pending**), and the timeline shows "Payment settled via ... ".
- The action is safe to repeat. Approving an already paid payment does nothing more.

### How to reject a QRIS payment

Reject a proof when the amount does not match, the image cannot be read, or you cannot find the transfer in the bank mutation.

1. Open the payment on the **Payment review** page.
2. In **Reject reason**, choose one of: **Wrong amount**, **Proof unreadable**, **No matching mutation** or **Other**.
3. Optionally type a **Note (optional, shown to the customer)**, up to 500 characters.
4. Click **Reject proof**.

Effects:

- The payment becomes **Rejected** and the proof is marked rejected.
- The order timeline shows "Payment proof rejected (reason). Please upload a new proof."
- The customer can upload a new proof, up to 5 per hour, before the window runs out.

> **Caution:** **Reject proof** has no checkbox and no confirmation. Check the bank mutation before you press it.

### Payment review audit log

At the bottom of the **Payment review** page, the **Audit log** lists each step: **Created**, **Proof uploaded**, **Approved**, **Rejected** and **Expired**, with notes and the reason for rejections. It shows "No activity yet." until something happens.

### Common errors

- "Payment state changed, reload and try again": someone else changed the payment at the same time. Reload the page and check the status again.
- "Cannot approve a payment that is ..." or "Cannot reject a payment that is ...": the payment is no longer in a state that allows this (for example it has already expired).

---

## Returns list

**Where:** Sidebar > **Returns** · `/admin/returns` · **Who:** Admin or Super Admin.

![Returns list](screenshots/admin-returns.png)

Returns lists return and exchange requests that customers have made. Customers create these requests from their account. You cannot create one from this panel.

### What you see

- The **Returns** title, a running total, and the description "Track return and exchange requests through resolution."
- Filters: **Search** (placeholder "Order number, email or product"), **Status** (**Requested**, **Approved**, **Rejected**, **Received**, **Refunded**, **Completed**) and **Type** (**All types**, **Return**, **Exchange**).
- Columns: **Return** (`#` followed by the first 8 characters of the request ID), **Order**, **Product** (wide screens), **Customer** (email, or "Guest"), **Type** (wide screens), **Status**, **Refund** (amount, or a dash) and **Created** (wide screens).
- Newest first. 25 per page. The list has no sort controls.

### How to open a return

1. Use **Status** or **Type** to narrow the list, or type in **Search**.
2. Click the **Return** number. The return detail page opens.

---

## Return detail

**Where:** Sidebar > **Returns**, then click a return number · `/admin/returns/{id}` · **Who:** Admin or Super Admin.

![Return detail](screenshots/admin-returns-detail.png)

The return detail page shows what the customer asked for, why, and what you have decided. It also holds the resolution (how the customer is made whole) and the buttons that move the request forward.

### What you see

- The heading "Return #" or "Exchange #" with the request ID, the status and the type.
- **Request**: current status, type, resolution, refund amount, resolved date and time, who resolved it, and when it was last updated.
- **Customer** and **Order**: who asked, the order number, the order item and when it was requested.
- **Item**: the product, SKU, quantity and unit price.
- **Reason**: the reason the customer gave, and their note. For exchanges, the replacement variant also appears here.
- **Evidence**: photos the customer attached. Click one to see it full size.
- **Pickup address**, if the customer gave one.
- **Resolution**: the form for the resolution, refund amount and internal note.
- **Actions**: the buttons for the next steps.

### Return statuses and allowed changes

| From      | Allowed next status |
| --------- | ------------------- |
| Requested | Approved, Rejected  |
| Approved  | Received, Rejected  |
| Received  | Refunded, Completed |
| Refunded  | Completed           |
| Rejected  | none (final)        |
| Completed | none (final)        |

The **Actions** card shows only the buttons that are allowed from the current status:

| Current status        | Buttons                                                      |
| --------------------- | ------------------------------------------------------------ |
| Requested             | **Approve**, **Reject**                                      |
| Approved              | **Mark received**, **Reject**                                |
| Received              | **Refund**, **Complete**                                     |
| Refunded              | **Complete**                                                 |
| Rejected or Completed | none. The page says "This return has reached a final state." |

### How to review and approve a return request

1. Open the return from the list.
2. Read the **Reason** and the customer's note.
3. Look at the **Item** and any **Evidence** photos.
4. If the request is valid, click **Approve**. The status becomes **Approved**.
5. If it is not valid, click **Reject**. The status becomes **Rejected** and the request is closed.

> **Caution:** Neither button asks for confirmation. **Reject** closes the request for good.

### How to record a received return

1. Once the customer's item has reached you, open the return.
2. Click **Mark received**. The status becomes **Received**.

Receiving the item does not change stock. Add the item back to stock on the Inventory page if it is resaleable (see Chapter 3).

### How to set the resolution and refund

Use the **Resolution** form to record how the customer will be compensated. It does not send money by itself.

1. Choose a value in **Resolution**: **No resolution**, **Original payment method**, **Gift card** or **Card**.
2. In **Refund amount**, type the amount. The helper text says "Amount in order currency." for returns and "Amount in store currency." for exchanges. Enter a valid number only.
3. For exchanges, type the **Exchange variant ID** (placeholder "Variant ID") of the replacement product. Type it exactly as it appears in the catalog.
4. Optionally type an **Internal note** (up to 2000 characters).
5. Click **Save details** to store these values. Saving does not change the status. The hint says "Saving details does not change the return status."

To finish a refund, click **Refund**. The page asks you to enter a refund amount first if the field is empty ("Enter a refund amount before marking this return as refunded."). Then click **Complete** when the case is closed. **Complete** does not ask for an amount; it uses the amount already saved.

### Return status table, reference

| Status    | Meaning                                     |
| --------- | ------------------------------------------- |
| Requested | Customer has asked for a return or exchange |
| Approved  | You have accepted the request               |
| Rejected  | You have declined the request (final)       |
| Received  | The item is back with you                   |
| Refunded  | You have refunded the customer              |
| Completed | The case is closed (final)                  |

> **Caution:** Refunding does not send money back through the payment provider. Pay the customer yourself, then record it here.

> **Caution:** **Received**, **Refunded** and **Completed** do not change stock. Restock the item on the Inventory page if it should go back on sale.

> **Caution:** When automatic posting is turned on in accounting, a refund journal is recorded at **Refunded** or **Completed**, but only if a refund amount has been saved. Pressing **Complete** after saving an amount posts that journal too. Check the amount before you complete the return.

> **Note:** Every status change is written to the order timeline ("Return ... moved from X to Y").

---

## Common questions

**Why is the Payment filter missing "Failed"?**
Orders cancelled before any money was paid are recorded with a failed payment, but the Payment filter only offers **Pending**, **Paid** and **Refunded**. To find those orders, set **Status** to **Cancelled**.

**Why is the Ship order button greyed out?**
Shipments cannot be created while an order is **Pending**, **Cancelled** or **Refunded**. For a **Pending** order, settle or verify the payment first, so the order becomes **Paid**.

**A customer says they paid by bank transfer, but the order is still Pending. What do I do?**
Check your bank statement. If the money has arrived, open the order and use the **Settle payment** card with the bank's reference number. For QRIS payments, check the **Payments** page instead.

**Can I undo a cancellation or a refund?**
No. **Cancelled** and **Refunded** are final statuses, and this panel cannot reopen them. If the order should still go ahead, speak to a Super Admin before you cancel. If the customer still wants the goods, ask them to place a new order.

**Why did the order jump straight to Shipped?**
A **Shipped** shipment moves the order straight to **Shipped**, even from **Paid**. The system does not require a **Processing** step first. Check that the order is really on its way before you create a **Shipped** shipment, because the order is marked fulfilled at once.
