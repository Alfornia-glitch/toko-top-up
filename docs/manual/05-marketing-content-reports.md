# Chapter 5: Marketing, content and reports

This chapter covers the admin pages you use to run the storefront's promotions and content, and to review how the shop is selling and what stock it holds.

## In this chapter

- [Content](#content): banners, announcements and testimonials shown on the storefront
- [Media](#media): the image library and how to upload pictures
- [Coupons](#coupons): discount codes
- [Gift cards](#gift-cards): issuing and managing gift cards
- [Newsletter](#newsletter): email subscribers and the CSV export
- [Reports](#reports): the Sales and Inventory tabs
- [Common questions](#common-questions)

Before you start, read the note on access in each section. Store admins and superadmins can use every page in this chapter. Customers cannot.

---

## Content

**Where:** Sidebar, **Store > Content**. URL: `/admin/content`. **Who:** Any store admin or superadmin.

![The Content page with the Banners tab open](screenshots/admin-content.png)

The Content page controls the promotional pieces that appear around the storefront. It has three tabs: **Banners**, **Announcements** and **Testimonials**. Each tab has its own list and its own **New** button (**New banner**, **New announcement** or **New testimonial**). The page has no separate settings; everything is managed from these three lists.

### What you see

- **Tabs:** **Banners**, **Announcements**, **Testimonials**.
- **Banners list:** Image, Title, Placement, Position, Active, Starts, Ends.
- **Announcements list:** Text, Position, Active, Starts, Ends.
- **Testimonials list:** Image, Caption, Position, Active.
- Items are sorted by **Position** (lowest first). Items with the same position are shown in the order they were created.
- Each row has an edit icon (pencil) and a delete icon (bin).

### Where each item appears on the storefront

Only items that are **Active** are shown. Banners and announcements also need the current date and time to fall inside their **Starts** and **Ends** window, if those are set. Testimonials do not use a schedule.

| Item         | Placement or type  | Where it appears                                                                                                                         |
| ------------ | ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Banner       | **Hero**           | The large hero area at the top of the home page. Every active Hero banner is shown.                                                      |
| Banner       | **Promo**          | The deals section on the home page and the banner inside product listings. Only the first active Promo banner (by Position) is shown.    |
| Banner       | **Call to action** | The call-to-action strip on the home page. Only the first active one is shown. If there is none, the first Promo banner is used instead. |
| Banner       | **Category**       | The banner at the top of the Categories page.                                                                                            |
| Announcement | (none)             | The announcement bar in the site header, shown on every page. The bar rotates through up to six active announcements.                    |
| Testimonial  | (none)             | The customer testimonials section on the home page.                                                                                      |

> **Note:** Extra Promo or Call to action banners are saved but not displayed. If you want a different one to show, lower its **Position** number or deactivate the one that is showing.

### How to add a banner

1. Go to **Content** and select the **Banners** tab.
2. Select **New banner**.
3. Choose a **Placement**: **Hero**, **Promo**, **Call to action** or **Category**.
4. Enter a **Title**.
5. Optional: enter a **Subtitle**.
6. Select **Choose image** under **Image** and pick a picture from the library's banners folder. If you need a different picture, select **Remove** and choose again.
7. Optional: select **Choose image** under **Mobile image** for a version shown on small screens.
8. Optional: enter a **CTA label** (for example, "Shop now") and a **CTA URL** (for example, `/products`).
9. Set **Position**. Lower numbers appear first.
10. Leave **Active** switched on to show the banner on the storefront.
11. Optional: set **Starts at** and **Ends at**. Leave them blank for no time limit.
12. Save the banner. Check the storefront to confirm it appears where you expect.

### How to add an announcement

1. Select the **Announcements** tab, then select **New announcement**.
2. Enter the **Text** (up to 500 characters).
3. Optional: enter a **Link** (for example, `/products`).
4. Set **Position**, **Active**, **Starts at** and **Ends at** as needed.
5. Save.

### How to add a testimonial

1. Select the **Testimonials** tab, then select **New testimonial**.
2. Select **Choose image** and pick a picture from the library's testimonials folder.
3. Optional: enter a **Caption** and a **Link**.
4. Set **Position** and **Active**. Testimonials have no start and end dates.
5. Save.

### How to hide or change an item

- To hide an item without losing it, edit it and switch **Active** off.
- To change the order, edit the item and change **Position**.
- To change the schedule, edit **Starts at** or **Ends at**. Clear a field to remove that limit.

> **Caution:** Deleting a banner, announcement or testimonial removes it permanently. The confirmation reads "Delete this item? This action cannot be undone." If you only need to pause an item, switch **Active** off instead.

### Field reference: Banner

| Field        | Required | Rules and limits                      | Notes                                    |
| ------------ | -------- | ------------------------------------- | ---------------------------------------- |
| Placement    | Yes      | Hero, Promo, Call to action, Category | Decides where the banner appears.        |
| Title        | Yes      | 1 to 200 characters                   |                                          |
| Subtitle     | No       | Up to 500 characters                  |                                          |
| Image        | Yes      | Chosen from the banners folder        | Use **Choose image** or **Remove**.      |
| Mobile image | No       | Chosen from the banners folder        | Shown on small screens.                  |
| CTA label    | No       | Up to 100 characters                  | Placeholder text is "Shop now".          |
| CTA URL      | No       | Up to 2,000 characters                | Placeholder is `/products`.              |
| Position     | Yes      | Whole number, 0 or more               | Lower values appear first. Default is 0. |
| Active       | Yes      | On or off                             | Default is on.                           |
| Starts at    | No       | Date and time                         | Blank means it can show immediately.     |
| Ends at      | No       | Date and time                         | Blank means it never expires.            |

### Field reference: Announcement

| Field               | Required | Rules and limits        | Notes                                |
| ------------------- | -------- | ----------------------- | ------------------------------------ |
| Text                | Yes      | Up to 500 characters    | The message shown in the header bar. |
| Link                | No       | Up to 2,000 characters  | Placeholder is `/products`.          |
| Position            | Yes      | Whole number, 0 or more | Lower values appear first.           |
| Active              | Yes      | On or off               |                                      |
| Starts at / Ends at | No       | Date and time           | Blank means no limit.                |

### Field reference: Testimonial

| Field    | Required | Rules and limits                    | Notes                                    |
| -------- | -------- | ----------------------------------- | ---------------------------------------- |
| Image    | Yes      | Chosen from the testimonials folder |                                          |
| Caption  | No       | Up to 500 characters                |                                          |
| Link     | No       | Up to 2,000 characters              |                                          |
| Position | Yes      | Whole number, 0 or more             | Lower values appear first.               |
| Active   | Yes      | On or off                           | Testimonials have no start or end dates. |

> **Tip:** If a change does not appear on the storefront straight away, reload the page. If it still does not show, check **Active**, the date window and the **Position** of any other item in the same placement.

---

## Media

**Where:** Sidebar, **Store > Media**. URL: `/admin/media`. **Who:** Any store admin or superadmin.

![The Media library page](screenshots/admin-media.png)

The Media library holds every image uploaded for the store. Products, categories, brands, banners and testimonials all pick their pictures from here. Each image is stored under a folder and gets a permanent public web address.

### What you see

- **Search:** matches the file path or alt text.
- **Folder:** a dropdown to show all folders or one folder (Products, Categories, Brands, Banners, Testimonials, Avatars, Reviews, Returns, Support, Media).
- **Grid** and **List** views, with 24 items per page and **Previous** / **Next** buttons.
- For each image: its size, the date it was uploaded and its folder.
- Actions for each image: copy its web address (URL) and delete it.

### How to upload an image

1. Select **Upload image**.
2. Choose a **Folder**. Pick the folder that matches the use: for example, **Banners** for banner pictures or **Products** for product photos. The folder defaults to the one you are filtering by, or to Products.
3. Select the file. Accepted types are JPEG, PNG, WebP, AVIF and GIF, up to 5 MiB.
4. Wait for the upload to finish. The image appears in the library.
5. To use the image elsewhere, copy its URL, or pick it from the relevant upload field (for example, **Choose image** on a banner).

### What happens to your file

Before upload, the browser may shrink the file so the storefront loads faster:

- JPEG, PNG and WebP files are converted to WebP. The longest side is limited to 1,600 pixels, and the converted file is kept only if it is smaller than the original.
- Files that are already 200 KB or less and within 1,600 pixels are uploaded unchanged.
- GIF and AVIF files are uploaded unchanged.

The 5 MiB limit applies to the file that is actually uploaded. If a file is refused, try a smaller version or a different format.

### How to delete an image

1. Find the image in the library (search by path if needed).
2. Select its delete action and confirm.

> **Caution:** Deleting an image removes it from storage permanently. The confirmation reads "It will be removed from storage and cannot be restored." The library does not check whether a banner, product or review still uses the picture, so those pages will show a broken image. Before you delete, check where the image is used.

### Field reference: Upload

| Field  | Required | Rules and limits                          | Notes                                                  |
| ------ | -------- | ----------------------------------------- | ------------------------------------------------------ |
| File   | Yes      | JPEG, PNG, WebP, AVIF or GIF; up to 5 MiB | Other file types are refused. Empty files are refused. |
| Folder | Yes      | One of the folders in the dropdown        | Choose the folder that matches the use.                |

---

## Coupons

**Where:** Sidebar, **Store > Coupons**. URL: `/admin/coupons`. **Who:** Any store admin or superadmin.

![The Coupons list](screenshots/admin-coupons.png)

Coupons are discount codes that customers type into their cart. This page lists, creates, edits, disables and deletes them.

### What you see

- **Search:** "Search coupon codes" matches the code.
- **Status:** a dropdown to show all coupons, active ones or disabled ones.
- Columns: **Code**, **Type** (Percentage or Fixed amount), **Value**, **Min subtotal**, **Usage** (how many times used out of the maximum, where ∞ means unlimited), **Status** (Active or Disabled), **Ends**, and actions.

### How discounts work

- A **Percentage** coupon takes that percentage off the item subtotal, rounded to the nearest rupiah. For example, 10 percent of Rp 500.000 is Rp 50.000.
- A **Fixed amount** coupon takes a set number of rupiah off. It can never be more than the item subtotal.
- A coupon works only when all of these are true at checkout:
  1. Its status is **Active**.
  2. The current time is on or after its **Starts at** time (if one is set) and on or before its **Ends at** time (if one is set).
  3. It still has uses left (if **Max uses** is set).
  4. The item subtotal in the cart is at least the **Minimum subtotal**.
- If a coupon does not work, the customer sees a message such as "Coupon has expired", "Coupon usage limit reached" or "Cart subtotal is below the coupon minimum".
- Each order placed with the coupon uses one of its uses.

### How to create a coupon

![The New coupon dialog](screenshots/admin-coupons-new-dialog.png)

1. Select **New coupon**. The **New coupon** dialog opens.
2. Enter a **Code**, for example `SPRING20`. Codes are saved in capital letters.
3. Choose a **Type**: **percentage** or **fixed**.
4. Enter the **Value**. For a percentage, enter the whole number (for example, 20 for 20 percent off). For a fixed amount, enter rupiah.
5. Enter the **Minimum subtotal (rupiah)**. Use 0 for no minimum.
6. Optional: enter **Max uses**. Leave it blank for unlimited uses.
7. Leave **Active** switched on, or switch it off to create the coupon in a disabled state.
8. Optional: set **Starts at** and **Ends at**. Leave them blank to start immediately with no expiry.
9. Optional: enter **Applies to JSON**. Read the caution below before using this field.
10. Select **Create coupon**. The list refreshes and shows the new coupon.

### How to edit or disable a coupon

1. Find the coupon in the list and select its edit icon.
2. Change the fields you need. The edit dialog works the same way as the new coupon dialog. Editing never changes the **Usage** count.
3. Select the save button. To stop a coupon working without deleting it, switch **Active** off.

### How to delete a coupon

1. Select the delete icon on the coupon and confirm.
2. The coupon is deleted only if it has never been used. If it has been used, the system refuses and shows "Could not delete coupon". Disable it instead.

> **Caution:** Deleting a coupon is permanent. It is possible only when the coupon has never been used. Otherwise, switch **Active** off.

> **Caution:** Usage is never given back. When an order using the coupon is cancelled or refunded, the coupon's usage count does not go down. Each placed order uses one of the coupon's uses permanently.

> **Caution:** Enter a percentage no higher than 100. The form accepts larger numbers, and nothing stops a discount that is bigger than the order.

> **Caution:** **Applies to JSON** is saved but does not limit which products or categories the coupon works on. Every coupon applies to the whole cart. Leave this field empty unless your developer tells you otherwise.

> **Caution:** If you lower **Max uses** below the number of uses already made, the coupon stops working straight away. The system does not warn you.

### Field reference: New coupon

| Field                     | Required | Rules and limits            | Notes                                                                                                  |
| ------------------------- | -------- | --------------------------- | ------------------------------------------------------------------------------------------------------ |
| Code                      | Yes      | 2 to 64 characters          | Saved in capital letters. Codes must be unique.                                                        |
| Type                      | Yes      | Percentage or Fixed amount  |                                                                                                        |
| Value                     | Yes      | Whole number, 1 or more     | Labelled "Value (percentage off)" or "Value (rupiah off)". No upper limit is enforced for percentages. |
| Minimum subtotal (rupiah) | Yes      | Whole number, 0 or more     | Default is 0.                                                                                          |
| Max uses                  | No       | Whole number, 1 or more     | Blank means unlimited.                                                                                 |
| Active                    | Yes      | On or off                   | Disabled coupons cannot be used. Default is on.                                                        |
| Starts at                 | No       | Date and time               | Blank means it can be used immediately.                                                                |
| Ends at                   | No       | Date and time               | Blank means it never expires.                                                                          |
| Applies to JSON           | No       | Must be a valid JSON object | Saved only. It does not limit the coupon.                                                              |

---

## Gift cards

**Where:** Sidebar, **Store > Gift cards**. URL: `/admin/gift-cards`. **Who:** Any store admin or superadmin.

![The Gift cards list](screenshots/admin-gift-cards.png)

Gift cards hold a balance in rupiah. Use this page to issue cards, check their balance and transactions, and change their status.

### What you see

- **Search:** matches the code, the recipient's name or the recipient's email.
- **Status:** a dropdown with All, Active, Redeemed, Expired and Disabled.
- Columns: **Code**, **Balance**, **Initial** (the amount the card was issued for), **Status**, **Recipient**, **Expires**.
- Two actions per row: view (eye icon) and edit (pencil icon).
- The view panel shows the balance, initial amount, recipient, message, issue date, expiry and a list of transactions. It reads "No transactions recorded yet." when there are none.

### How to issue a gift card

1. Select **Issue gift card**.
2. Optional: enter a **Code**. If you leave it blank, the system generates one for you.
3. Enter the **Initial amount** in rupiah. It must be 1 or more.
4. Optional: enter the **Recipient name**, **Recipient email**, and a **Message**.
5. Optional: set **Expires at**. Leave it blank for no expiry.
6. Select the issue button. The card is created with a balance equal to the initial amount, and an "issued" transaction is recorded.

### How to change a gift card

1. Select the edit icon on the card.
2. You can change **Status** (Active, Redeemed, Expired or Disabled), **Balance**, **Recipient name**, **Recipient email**, **Message** and **Expires at**. The code cannot be changed.
3. Save.

> **Caution:** Changing the **Balance** sets the new amount directly. The system does not record a transaction for the change, so the transaction list will not explain the difference. Note the reason in your own records.

> **Caution:** Expiry dates are not enforced automatically. A card does not change to Expired when its **Expires at** date passes. To expire a card, change its **Status** yourself.

> **Caution:** Gift cards cannot be deleted. To stop a card being used, set its **Status** to Disabled.

> **Note:** The current storefront code does not provide a way for customers to spend a gift card at checkout. Check with your developer before you promise customers that gift cards can be used to pay.

### Field reference: Issue gift card

| Field                   | Required | Rules and limits                            | Notes                                                                         |
| ----------------------- | -------- | ------------------------------------------- | ----------------------------------------------------------------------------- |
| Code                    | No       | 4 to 64 characters when entered             | Saved in capital letters. Blank means one is generated. Codes must be unique. |
| Initial amount (rupiah) | Yes      | Whole number, 1 or more                     | Sets the starting balance.                                                    |
| Recipient name          | No       | Up to 200 characters                        |                                                                               |
| Recipient email         | No       | A valid email address, up to 200 characters |                                                                               |
| Message                 | No       | Up to 1,000 characters                      |                                                                               |
| Expires at              | No       | Date and time                               | Blank means no expiry. Not enforced automatically.                            |

### Field reference: Edit gift card

| Field                                                | Required  | Rules and limits                      | Notes                                     |
| ---------------------------------------------------- | --------- | ------------------------------------- | ----------------------------------------- |
| Code                                                 | Read only |                                       |                                           |
| Status                                               | Yes       | Active, Redeemed, Expired or Disabled | Changed by hand only.                     |
| Balance (rupiah)                                     | Yes       | Whole number, 0 or more               | Set directly. No transaction is recorded. |
| Recipient name, Recipient email, Message, Expires at | No        | As for issuing                        |                                           |

---

## Newsletter

**Where:** Sidebar, **Store > Newsletter**. URL: `/admin/newsletter`. **Who:** Any store admin or superadmin.

![The Newsletter subscriber list](screenshots/admin-newsletter.png)

The Newsletter page lists email addresses that have subscribed to the store's newsletter. Customers subscribe from the sign-up box in the storefront footer. You can subscribe or unsubscribe an address and export the list as a CSV file.

### What you see

- **Search:** "Search by email".
- **Status:** a dropdown with All, Subscribed and Unsubscribed.
- Columns: **Email**, **Status**, **Source** (shows "Footer" for addresses that signed up in the footer), **Subscribed** (the date they signed up), and an action button.
- The action button reads **Unsubscribe** for a subscribed address and **Subscribe** for an unsubscribed one.
- **Export CSV** at the top right.

### How to change a subscriber's status

1. Find the address with **Search by email**.
2. Select **Unsubscribe** or **Subscribe**. The status changes straight away.

If someone who has unsubscribed signs up again with the same address, the existing record is reused and set back to Subscribed.

### How to export the list

1. Set the **Search** and **Status** filters to the group you want.
2. Select **Export CSV**. The file is named with today's date, for example `newsletter-2026-12-02.csv`.

> **Caution:** The CSV export contains at most the first 100 matching addresses. If you have more than 100 subscribers, the file will be incomplete. Narrow the filters, or ask your developer for a full export, before you use the file for an email campaign.

> **Note:** There is no delete option. To stop emails to an address, use **Unsubscribe**.

### Field reference: Subscriber

| Field  | Required       | Rules                                              | Notes                                     |
| ------ | -------------- | -------------------------------------------------- | ----------------------------------------- |
| Email  | Set at sign-up | A valid email address                              | Shown as a search field. Not edited here. |
| Status | Yes            | Subscribed or Unsubscribed                         | Changed with the action button.           |
| Source | Automatic      | Footer, or the raw source value for other sign-ups | Not edited here.                          |

---

## Reports

**Where:** Sidebar, **Store > Reports**. URL: `/admin/reports`. **Who:** Any store admin or superadmin.

![The Reports page on the Sales tab](screenshots/admin-reports.png)

The Reports page shows how the store is selling and how much stock is on hand. It has two tabs, **Sales** (the default) and **Inventory**. Select **Refresh** to reload both tabs.

### Sales tab

Use the **From** and **To** date pickers to set the period. The default is the last 30 days. The page updates as soon as you change a date.

**What you see:**

- **Revenue:** the total of the order totals for paid orders in the period. Paid orders are those with status Paid, Processing, Shipped or Delivered.
- **Orders:** all orders placed in the period, with the number of paid orders underneath.
- **Average order value:** revenue divided by the number of paid orders.
- **Paid orders:** the count of paid orders, including Processing, Shipped and Delivered.
- **Orders by status:** each status as a share of all orders placed in the period. Cancelled, pending and refunded orders are counted as orders, but not as revenue.
- **Daily series:** for each day, the number of orders and the revenue from paid orders.
- **Top products:** the 10 best sellers by revenue, with name, SKU, units sold and revenue.

> **Note:** Days are counted in UTC time. For Jakarta time (WIB), orders placed between midnight and 7 AM fall under the previous day in the daily series. Their totals are still correct for the period as a whole.

### Inventory tab

**What you see:**

- **Stock value:** the stock on hand for each variant multiplied by its current price, added up.
- **Variants:** the number of product variants in the catalogue.
- **Low stock:** variants with 1 to 5 units left.
- **Out of stock:** variants with 0 units left.
- **Low stock list:** up to 10 variants, with the lowest stock first.
- **Recent movements:** for the last 30 days, the net change in stock and the number of stock entries for each variant.

> **Note:** The low-stock threshold is fixed at 5 units. It cannot be changed on this page.

> **Note:** The Reports page has no CSV or print export. To keep a copy, use your browser's print or screenshot function.

---

## Common questions

**Why does my new banner not show on the storefront?**
Check four things: the banner is **Active**, its **Starts at** and **Ends at** window includes today, its **Placement** matches the area you expect, and no other banner in the same Promo or Call to action placement has a lower **Position** that is taking its place.

**Why can't I delete a coupon?**
A coupon can be deleted only if no customer has used it. If it has been used, switch **Active** off instead. This keeps the usage history intact.

**Why does the newsletter export have only 100 addresses?**
The export takes only the first 100 matching addresses. Narrow the filters so the list is under 100, or ask your developer for a full export.

**Can I remove an image I uploaded by mistake?**
Yes, from **Media**, but only if nothing uses it. The library does not check for use, so confirm first that no banner, product or review points to the image. Deleted images cannot be restored.

**Why do my Sales figures not match what I expect for a day?**
The daily series groups orders by UTC date, so orders placed in the early morning Jakarta time appear under the previous day. Check the period totals, which are unaffected.

**Can customers pay with a gift card?**
Not with the current storefront code. Confirm with your developer before you promise this to customers.
