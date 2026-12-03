# Chapter 1: Getting started

## In this chapter

- Roles: customer, admin and superadmin
- Signing in
- The admin layout and sidebar
- The dashboard
- Using the admin panel on a phone
- Switching language
- What an admin sees compared with a superadmin
- Signing out and session tips
- Common questions

---

## Roles

Every account on the store has one role. The role decides which parts of the site the account can open.

| Area                                                                                                                                                         | Customer | Admin | Superadmin |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- | ----- | ---------- |
| Shop, cart, checkout, own orders, account pages                                                                                                              | Yes      | Yes   | Yes        |
| Open the admin panel (the Store section)                                                                                                                     | No       | Yes   | Yes        |
| Products, categories and brands: view and change                                                                                                             | No       | Yes   | Yes        |
| Inventory: view and adjust stock                                                                                                                             | No       | Yes   | Yes        |
| Orders, payments, returns, customers, reviews, support                                                                                                       | No       | Yes   | Yes        |
| Accounting: view and record entries                                                                                                                          | No       | Yes   | Yes        |
| Dashboard and reports                                                                                                                                        | No       | Yes   | Yes        |
| Superadmin section: users, admins, roles, audit logs, settings, forms, help content, payment methods, integrations, storage, system, theme, SEO, danger zone | No       | No    | Yes        |
| Change another user's role                                                                                                                                   | No       | No    | Yes        |

Notes:

- A **customer** who opens an admin address sees the "403 Forbidden" page described below.
- An **admin** cannot open any superadmin page. The Superadmin group does not appear in the sidebar for admins.
- Roles are assigned by a superadmin (see chapter 7, Users) or by a technical superadmin from the server (see chapter 8).

---

## Signing in

**Where:** Opens from any page. Sign-in page: `/login` (use the **Log in** button at the top of the store). **Who:** Anyone with an account. Admin pages need the admin or superadmin role.

![The sign-in page with Email, Password, Remember me and Sign in to Shopix](screenshots/login.png)

The sign-in page is a card titled **Welcome back**.

### What you see

- **Email** and **Password** fields. The eye icon on the password field shows or hides the password.
- **Remember me** checkbox.
- **Forgot password?** link.
- **Sign in to Shopix** button.
- **Google** button under "Or continue with". It appears only when Google sign-in has been set up on the server.
- **Create an account** link at the bottom. Admin accounts are not created this way; see chapter 7.

### How to sign in

1. Open the store and select **Log in**, or go to the sign-in page directly.
2. Type your **Email**.
3. Type your **Password**.
4. Tick **Remember me** only on a computer that you alone use.
5. Select **Sign in to Shopix**.
6. You return to the page you asked for. If you opened an admin address first, you arrive there after signing in.

If the sign-in fails, see the troubleshooting table in chapter 8.

---

## The admin layout and sidebar

**Where:** Admin panel home: `/admin`. Use the sidebar on every admin page. **Who:** Admin or superadmin.

![Admin dashboard on a computer, showing the sidebar, header and dashboard cards](screenshots/admin-dashboard.png)

### Parts of the screen

- **Sidebar (left).** Lists every section. The current section is highlighted. Superadmins also see a second group called **Superadmin** below the store group.
- **Header (top).** Shows the breadcrumb (where you are), the language switch, the light/dark/system theme button, a search box, and your name with an avatar.
- **Main area.** The page you are working on.
- **Back to store.** At the bottom of the sidebar. Opens the public store in the same tab.

### Store group (every admin sees these)

| Sidebar item | What it is for                                                                 |
| ------------ | ------------------------------------------------------------------------------ |
| Dashboard    | Summary of sales, orders, pending payments, products, customers and low stock. |
| Products     | Products you sell: create, edit, and archive them.                             |
| Categories   | Groups used to organise products in the store.                                 |
| Brands       | Brand names attached to products.                                              |
| Inventory    | Stock levels per variant and the stock movement history.                       |
| Orders       | Customer orders: check payment, record shipping, update status, and cancel.    |
| Payments     | The queue of QRIS transfers waiting for you to verify.                         |
| Returns      | Customer return requests and their progress.                                   |
| Customers    | Customer accounts and their order history.                                     |
| Reviews      | Product reviews, including approval and rejection.                             |
| Coupons      | Discount codes.                                                                |
| Gift cards   | Gift cards and their balances.                                                 |
| Support      | Customer support tickets and replies.                                          |
| Newsletter   | Newsletter subscribers.                                                        |
| Content      | Storefront content such as banners, announcements and testimonials.            |
| Media        | Uploaded images in the media library.                                          |
| Accounting   | Chart of accounts, journal entries, costs, and financial statements.           |
| Reports      | Summary reports for the store.                                                 |

### Superadmin group (superadmins only)

| Sidebar item    | What it is for                                                                 |
| --------------- | ------------------------------------------------------------------------------ |
| Overview        | Platform-wide totals, recent admin activity and quick links.                   |
| Users           | Find accounts, change roles, ban or unban, revoke sessions, sign in as a user. |
| Admins          | List of all admin and superadmin accounts.                                     |
| Roles           | Account counts per role and a permission table.                                |
| Audit logs      | Record of admin actions.                                                       |
| Settings        | Store name and logo, contact details, storefront layout, and general settings. |
| Forms           | Account form templates that buyers fill in at checkout.                        |
| Theme           | Colours, colour scheme and corner radius.                                      |
| SEO             | Search engine and social sharing settings.                                     |
| Help content    | The help center home page, FAQ, articles and footer.                           |
| Payment methods | Turn checkout payment methods on or off.                                       |
| Integrations    | Status of connected services.                                                  |
| Storage         | Media usage and recent uploads.                                                |
| System          | Runtime information and record counts.                                         |
| Danger zone     | Permanent clean-up actions.                                                    |

Superadmin pages are explained in chapter 7.

### Known limitation

The **Search** box in the header is not connected yet. Typing in it does nothing. Use the search box on each list page instead.

### How to move around

1. Select a section name in the sidebar to open it.
2. Use the breadcrumb at the top to go back up a level.
3. Select **Back to store** to leave the admin panel.

---

## Dashboard

**Where:** Sidebar > **Dashboard**. URL: `/admin`. **Who:** Admin or superadmin.

![Dashboard with six stat cards, recent orders and low stock](screenshots/admin-dashboard.png)

The dashboard gives a quick view of how the store is doing. It has no buttons and no filters.

### What you see

Six cards across the top:

| Card      | What the number means                                                                                     |
| --------- | --------------------------------------------------------------------------------------------------------- |
| Revenue   | Total of all paid and fulfilled orders, all time. Cancelled, refunded and pending orders are not counted. |
| Orders    | Number of all orders, all time.                                                                           |
| Pending   | Orders still waiting for payment.                                                                         |
| Products  | Products in the catalog. This counts drafts and archived products too.                                    |
| Customers | Registered customer accounts.                                                                             |
| Low stock | Variants with 5 or fewer units left.                                                                      |

Below the cards:

- **Recent orders.** The five newest orders, with order number, status, payment and total. Select an order number to open it.
- **Low stock.** Up to five variants with the fewest units left. The card shows the variant name, the SKU and the units left in red.

### Things to know

- The **Low stock** count includes variants that are inactive and variants of archived products, so the number can be higher than the number of items you can actually sell.
- The page loads once when you open it. To see new numbers, refresh the browser page.

---

## Using the admin panel on a phone

**Where:** Any admin page on a phone or small tablet. **Who:** Admin or superadmin.

![Dashboard on a phone, with stat cards stacked two per row](screenshots/admin-mobile.png)

### What changes on a small screen

- The sidebar is hidden. The header shows only the sidebar button, the page name and your avatar.
- Stat cards stack two per row.
- Recent orders show as a list with the status under the total.
- The language switch and the theme button move into the avatar menu.

![Sidebar open on a phone, listing the store section](screenshots/admin-mobile-sidebar-open.png)

### How to open the menu on a phone

1. Select the sidebar button at the top left of the screen.
2. The sidebar slides in from the left. Select a section.
3. The menu closes when you choose a section. To close it without choosing, tap outside it.

---

## Switching language

**Where:** Header, on every admin page. **Who:** Anyone signed in.

The admin panel and the store are available in two languages:

- **ID** Bahasa Indonesia (the default)
- **EN** English

### How to switch on a computer

1. In the header, select **ID** or **EN** in the language switch.
2. The page text changes at once.

### How to switch on a phone

1. Select your avatar at the top right.
2. Under **Select language**, choose **Bahasa Indonesia** or **English**.

Your choice is remembered by your browser. Other people using the same device see the language you chose.

---

## What an admin sees compared with a superadmin

Both roles open the same admin panel. The differences are below.

![Dashboard as a plain admin: no Superadmin group in the sidebar](screenshots/admin-as-admin-dashboard.png)

- The sidebar has only the **Store** group. The **Superadmin** group is missing.
- The header shows the admin's own name in the avatar menu.
- Requesting a superadmin page by typing its address gives the error below.

![403 Forbidden page shown when an admin opens a superadmin page](screenshots/admin-as-admin-super-denied.png)

### The 403 page

When an account opens a page it is not allowed to see, the server shows a page with the number **403** and the word **Forbidden**. The page has no sidebar and no menu.

What to do:

1. If you expected access, check that you are signed in with the right account (avatar menu > **Sign out**, then sign in again).
2. If you still cannot open the page, ask a superadmin to check your role on the **Users** page.
3. Select your browser's back button, or type the address of the dashboard.

### The Access denied card

If your session is for an account with the wrong role, the admin area shows a card titled **Access denied** with the message "Your account does not have permission to view this area." Ask a superadmin to check your role.

---

## Signing out

**Where:** Avatar at the top right of the header. **Who:** Anyone signed in.

1. Select your avatar (your name is next to it on a computer).
2. Select **Sign out**.
3. You are taken to the sign-in page.

---

## Session tips

- Sign out before you leave a shared computer, even if you are only stepping away for a moment.
- Do not tick **Remember me** on a shared or public computer.
- If someone else may have used your account, change your password and ask a superadmin to check your **Active sessions** on the **Users** page.
- If your account is banned, you are signed out at once and cannot sign in again until the ban is removed or expires.
- Do not share your login. Each staff member should have their own account so that actions can be traced in the audit logs.

---

## Common questions

**I cannot see the Superadmin group. Why?**
Your account is an admin, not a superadmin. Only a superadmin can give you that role.

**The page says "403 Forbidden". What do I do?**
Your account does not have access to that page. Check that you are signed in with the right account. If you need access, ask a superadmin.

**Why does the dashboard show a low-stock item that I thought was sold out or removed?**
Low stock counts inactive variants and variants of archived products too. Check the item on the **Products** or **Inventory** page.

**Typing in the header search does nothing.**
The header search is not connected yet. Use the search box on the list page you are on.

**I changed the language but a colleague sees a different one.**
The language is saved in each person's own browser. Each person sets their own language.

**I cannot sign in with Google.**
Google sign-in only appears when a technical superadmin has set it up. Use your email and password, or ask a superadmin.
