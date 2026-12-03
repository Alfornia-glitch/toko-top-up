# Chapter 4: Customers, support and reviews

This chapter covers the people side of the store: looking up customers and their orders, answering support tickets, and moderating product reviews before they appear on the storefront.

In this chapter

- Customers list
- Customer detail
- Support tickets list
- Support ticket detail: replies, status, priority and assignment
- Reviews moderation
- Common questions

---

## Customers list

**Where:** Sidebar > **Customers** · `/admin/customers` · **Who:** Admin or Super Admin.

![Customers list](screenshots/admin-customers.png)

The Customers list shows the people who have registered an account on the store. Use it to look someone up and see how much they have bought.

Only customer accounts appear here. Admin and Super Admin accounts are not listed.

### What you see

- The **Customers** title, the subtitle "Browse registered customers and their activity." and a **Refresh** button.
- A **Search** box (placeholder "Search by name or email") with a **Search** button.
- Columns: **Customer** (avatar and name), **Email**, **Orders** (number of orders), **Total spent** and **Joined** (sign-up date). Each row has a **View** button.
- Click **Customer**, **Email** or **Joined** to sort.
- 25 customers per page. If nothing matches, the page says "No customers match the current search."

> **Caution:** **Orders** and **Total spent** count every order, including orders that were cancelled, refunded or are still **Pending**. Guest orders (placed without an account) are not counted at all. Do not use these figures as sales totals without checking the order list.

### How to find a customer

1. Go to **Customers**.
2. Type part of the name or the email address in **Search**, then click **Search**.
3. Click **View** on the row to open the customer's page.

---

## Customer detail

**Where:** Customers list, then **View** · `/admin/customers/{id}` · **Who:** Admin or Super Admin.

![Customer detail](screenshots/admin-customers-detail.png)

The customer page brings together the account, its orders and its saved addresses. It is read-only: you cannot edit, ban or change the role of a customer from this page.

### What you see

- A header with the customer's name (or "Unnamed customer"), a **Verified** or **Unverified** badge (whether the email address has been confirmed) and the sign-up date ("Joined ...").
- Two summary cards:
  - **Orders**: the number of orders, "All time".
  - **Lifetime spend**: the sum of every order's total, "Across all orders". It includes cancelled, refunded and pending orders.
- **Orders**: a table of every order the customer has placed, with **Order** (number, link to the order), **Status**, **Payment**, **Total** and **Placed**. Shows "This customer has not placed any orders yet." when empty.
- **Addresses**: the saved addresses, each with its label. Badges show **Default shipping** and **Default billing**. Shows "No saved addresses." when empty.

If the customer cannot be found, the page says "This customer could not be found."

### How to look at a customer's order

1. In the **Orders** table, click the order number.
2. The order page opens (see Chapter 2).

> **Note:** Lifetime spend and the order count are totals of every order, so a large figure can include orders that were cancelled or refunded. Open the order list to see the real status of each order.

---

## Support tickets list

**Where:** Sidebar > **Support** · `/admin/support` · **Who:** Admin or Super Admin.

![Support tickets list](screenshots/admin-support.png)

Support is the inbox for messages customers send about their orders, returns and other questions. Customers open tickets from the storefront. You answer them here.

### What you see

- The **Support** title, the subtitle "Triage customer tickets and respond to conversations."
- Filters: **Search** (placeholder "Search ticket, subject or email"), **Status** (**Open**, **Pending**, **Resolved**, **Closed**) and **Priority** (**All priorities**, **Low**, **Normal**, **High**, **Urgent**).
- Columns: **Ticket** (number, link to the ticket), **Subject**, **Customer** (name and email), **Priority**, **Status** and **Updated**.
- The most recently updated tickets are first. 25 per page. Empty list: "No tickets match the current filters."

### How to find tickets that need you

1. Set **Status** to **Open**, which is the queue of tickets waiting for a first answer.
2. Set **Priority** to **Urgent** or **High** to see the most important ones first.
3. Click the ticket number to open it.

---

## Support ticket detail

**Where:** Support list, then the ticket number · `/admin/support/{id}` · **Who:** Admin or Super Admin.

![Support ticket detail](screenshots/admin-support-detail.png)

The ticket page holds the whole conversation with the customer, the ticket's status, priority and assignment, and the customer's order details.

### What you see

- The ticket subject as the heading, with **Status** and **Priority** badges.
- A line showing the ticket number, the category and the last update time.
- **Conversation**: every message with the sender's name and time, and a count such as "2 messages". Shows "No messages on this ticket yet." when empty.
- **Reply**: a box for your reply, with **Send reply**.
- **Ticket controls**: the **Status** and **Priority** selects and the **Save changes** button. Also the **Assignment** section.
- **Customer and order**: the customer's name and email, a **View order** link if the ticket is linked to an order, or "No order linked."

### How to reply to a customer

1. Open the ticket.
2. Read the conversation.
3. Type your answer in **Reply** (placeholder "Write a reply to the customer"). Up to 5000 characters.
4. Click **Send reply**. Your message is added to the conversation.

Replies are text only. You cannot attach files from this page. A reply does not change the ticket's status; use **Save changes** for that. Sending a reply does not send an email from this panel, so make sure the customer knows where to find your answer.

> **Caution:** Every reply and every change to a ticket's status, priority or assignment is recorded in the audit log, which Super Admins can view.

### How to change the status or priority

1. Open the ticket.
2. In **Ticket controls**, choose a **Status**: **Open**, **Pending**, **Resolved** or **Closed**.
3. Choose a **Priority**: **Low**, **Normal**, **High** or **Urgent**.
4. Click **Save changes**.

| Status   | Suggested use                                     |
| -------- | ------------------------------------------------- |
| Open     | Waiting for a first or new answer from you        |
| Pending  | Waiting for the customer or another team          |
| Resolved | Answered; you expect the customer to be satisfied |
| Closed   | Finished                                          |

These are suggestions. The system does not block any change: you can move a ticket from any status to any other status, including reopening a **Closed** ticket.

> **Note:** **Save changes** saves the status and priority only. Assignment has its own buttons (see below).

### How to assign a ticket

Assignment shows who is handling the ticket. The **Assignment** card displays one of: "Assigned to you", "Assigned to another admin" or "Unassigned".

- Click **Assign to me** to take the ticket. The status line changes to "Assigned to you".
- Click **Unassign** to remove the assignment. The status line changes to "Unassigned".

Use assignment so that two people do not answer the same customer.

> **Caution:** Assignment is not checked against the admin team. Only use **Assign to me** and **Unassign** from this page, so the names stay correct.

### Ticket states reference

| Field      | Options                                                |
| ---------- | ------------------------------------------------------ |
| Status     | Open, Pending, Resolved, Closed                        |
| Priority   | Low, Normal, High, Urgent                              |
| Assignment | Assigned to you, Assigned to another admin, Unassigned |

---

## Reviews moderation

**Where:** Sidebar > **Reviews** · `/admin/reviews` · **Who:** Admin or Super Admin.

![Reviews](screenshots/admin-reviews.png)

Customers write reviews of products they have bought. Reviews wait for your approval before they appear on the storefront. Use this page to approve good reviews and reject ones that break the rules.

### What you see

- The **Reviews** title, the subtitle "Moderate customer reviews before they go live." and a **Refresh** button.
- Filters: **Search** (placeholder "Search title or body"), **Status** (**all**, **Pending**, **Approved**, **Rejected**) and **Rating** (**All ratings**, or 1 to 5 stars). Click **Search** to apply the search.
- Columns: **Product**, **Customer** (name and email, or "Guest"), **Rating** (stars), **Review** (title and a short preview of the text), **Status**, **Created** and the action buttons.
- The newest reviews are first. 25 per page. Empty list: "No reviews match the current filters."

### How to approve a review

1. Find the review, using the filters if needed.
2. Read the **Review** title and text.
3. Click the approve button (**Approve review**) on its row.

The review is approved at once. There is no confirmation. The status changes to **Approved** and the review can appear on the storefront.

### How to reject a review

1. Find the review and click the reject button (**Reject review**) on its row.
2. In the dialog, read "Reject “[review title]”? It will be hidden from the storefront." and click **Reject**.

The status changes to **Rejected** and the review is hidden from the storefront.

> **Caution:** Approving a review makes it public straight away. Check the text for personal details, abuse and anything that is not about the product before you approve it.

### Review statuses

| Status   | Shown on the storefront? | Action buttons on the row     |
| -------- | ------------------------ | ----------------------------- |
| Pending  | No                       | Approve review, Reject review |
| Approved | Yes                      | Reject review                 |
| Rejected | No                       | Approve review                |

There are no fixed rules between statuses. A rejected review can be approved later, and an approved review can be rejected again. Every change is recorded in the audit log.

> **Note:** Only approved reviews appear on the storefront.

---

## Common questions

**A customer says their account is missing from the list. Why?**
The Customers list shows only customer accounts. Admin and Super Admin accounts are not listed. If a customer registered but cannot be found, try the search with the email address they signed up with.

**Why does a customer's total spent look too high?**
The total includes every order, including cancelled, refunded and pending ones. Open the **Orders** table on the customer page to see the status of each order.

**A customer's reply is not showing as sent. What should I check?**
Replies are added to the ticket's conversation. Check the conversation on the ticket page, and confirm the message appears there. The reply does not send an email from this panel, so if the customer needs an answer urgently, tell them to check their support ticket on the store.

**Can I change a customer's details or block a customer from this panel?**
No. The customer page is read-only and cannot change a customer's details or block them. If a change is needed, ask a Super Admin.

**I rejected a review by mistake. Can I restore it?**
Yes. Find the review with the **Status** filter set to **Rejected**, and click **Approve review**. It goes back to the storefront at once.

**Who can see the support and review history?**
Every reply and ticket change is recorded in the audit log, and every review decision is too. Super Admins can view the audit log.
