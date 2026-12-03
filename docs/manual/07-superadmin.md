# Chapter 7: Superadmin guide

## In this chapter

- Superadmin overview
- Admins
- Roles
- Users: list and detail (change role, impersonate, ban and unban, sessions)
- Audit logs
- Forms (account form templates)
- Help content editor
- Integrations
- Payment methods
- SEO
- Settings (store identity, contact information, storefront layout, settings table)
- Storage
- System
- Theme
- Danger zone
- Common questions

Read chapter 1 first for the roles and the admin layout. Only superadmins can use the pages in this chapter.

---

## Superadmin overview

**Where:** Sidebar > **Superadmin** > **Overview**. URL: `/admin/super`. **Who:** Superadmin.

![Superadmin overview with six stat cards, recent audit activity and quick links](screenshots/super-dashboard.png)

The overview shows the health of the whole platform. It has no buttons that change data.

### What you see

- Six stat cards: **Users** (registered accounts), **Admins** (accounts with the admin role), **Orders** (all time), **Paid orders** (settled), **Products** (in the catalog) and **Audit entries** (logged actions).
- **Recent audit activity.** The five most recent admin actions, with the action, the entity, the entity ID, the actor and the time. Select **View all** to open the audit logs.
- **Quick links.** Cards for Settings, Forms, Help content, Payment methods, Integrations, Storage, System and Danger zone.

The sidebar holds the other superadmin pages. Actor IDs in the activity list are account IDs. Use the Users page to see who an ID belongs to.

---

## Admins

**Where:** Sidebar > **Superadmin** > **Admins**. URL: `/admin/super/admins`. **Who:** Superadmin.

![Admins list with two staff accounts](screenshots/super-admins.png)

This page lists every account that has the admin or superadmin role, newest first. It is read-only. To change a role, open the person on the **Users** page.

### What you see

- Table columns: **Name** (select to open the user), **Email**, **Role** (Admin or Super admin), **Status** (Active or Banned) and **Joined**.
- Empty state: "No admins found."
- The list is not paged. All staff accounts appear on one page.

### How to find a staff member

1. Open **Admins**.
2. Read the **Role** column to check each person's level.
3. Select a name to open their profile on the **Users** page.

---

## Roles

**Where:** Sidebar > **Superadmin** > **Roles**. URL: `/admin/super/roles`. **Who:** Superadmin.

![Roles and permissions page with account counts and the permission matrix](screenshots/super-roles.png)

This page explains what each role can do. It is a reference, not a place to change permissions.

### What you see

- Three cards, one per role (**Customer**, **Admin**, **Super admin**), each with the number of accounts that hold that role.
- A **Permission matrix** with a row for each capability and a tick or dash under each role.

> **Note:** The matrix is fixed text written for reference. Changing the matrix does nothing, and it is not a live view of what the system enforces. Permissions cannot be edited from the panel. If you need a different set of rights, ask a technical superadmin (see chapter 8).

---

## Users

### Users list

**Where:** Sidebar > **Superadmin** > **Users**. URL: `/admin/super/users`. **Who:** Superadmin.

![Users list with search, role filter and a table of six accounts](screenshots/super-users.png)

Use this page to find an account. Changes are made on the user's detail page.

#### What you see

- **Search** box. Matches part of a name or an email. Results update a moment after you stop typing.
- **Role** filter: **all**, **customer**, **admin** or **superadmin**.
- Table columns: **Name** (select to open), **Email**, **Role**, **Banned** (Active or Banned), **Verified** and **Joined**.
- Pages of 25 users with **Previous** and **Next**.

#### How to find a user

1. Open **Users**.
2. Type part of the name or email in **Search**.
3. Optional: choose a role in **Role**.
4. Select the name to open the user.

### User detail

**Where:** Sidebar > **Superadmin** > **Users**, then select a name. URL: `/admin/super/users/` followed by the user ID. **Who:** Superadmin.

![User detail page for an admin account with Impersonate and Ban user buttons](screenshots/super-users-detail.png)

#### What you see

- Header with the name, the role, the status (Active or Banned) and a Verified badge, plus the buttons **Impersonate** and **Ban user** (or **Unban user** for a banned account). On a phone these actions sit in a more-options menu (three dots).
- **Profile** card: **User ID**, **Orders** (count), **Joined**, **Updated** and **Role**. The role is a drop-down.
- **Moderation** card: **Status**, **Reason**, **Expires** and **Active sessions**.
- **Sessions** table: session ID, IP address, user agent, created, expires and a **Revoke** button for each session. The text "No active sessions." appears when there are none.

#### Change a user's role

**Where:** User detail > **Profile** card > **Role**. **Who:** Superadmin.

1. Open the user.
2. Open the **Role** drop-down and choose **customer**, **admin** or **superadmin**.
3. The change is saved immediately. There is no **Save** button and no confirmation.
4. The notice "Role updated." appears. If saving fails, the drop-down returns to the old role and an error is shown.

> **Caution:** Changing a role takes effect the next time the user loads a page. The user is not signed out. You cannot change your own role on this page, so a superadmin cannot remove their own access here. Nothing stops one superadmin from demoting another superadmin, and the last superadmin is not protected. Check the Admins list before you demote anyone.

#### Ban a user

**Where:** User detail > **Ban user** (header). **Who:** Superadmin.

1. Open the user and select **Ban user**. The dialog **Ban {email}?** opens.
2. Type the **Reason**. This is required.
3. Optional: set **Expires**. Leave it empty for a permanent ban.
4. Select **Ban user**.
5. The notice "User banned." appears.

| Field   | Required | Rules and limits                              | Notes                                                                         |
| ------- | -------- | --------------------------------------------- | ----------------------------------------------------------------------------- |
| Reason  | Yes      | 1 to 500 characters, after spaces are trimmed | Stored on the account and in the audit log.                                   |
| Expires | No       | A date and time                               | Empty means the ban never ends. After the date the account can sign in again. |

The dialog says: "All active sessions will be revoked." This happens at once. A banned user cannot sign in until the ban is removed or expires. You cannot ban your own account.

#### Unban a user

**Where:** User detail > **Unban user**. **Who:** Superadmin.

1. Open the banned user and select **Unban user**.
2. The ban is removed at once. There is no confirmation.

#### Sign in as a user (Impersonate)

**Where:** User detail > **Impersonate**. **Who:** Superadmin.

Impersonation lets you see the store as that user sees it. It is recorded in the audit log.

1. Open the user and select **Impersonate**. The button is disabled for banned accounts.
2. The store opens in the same tab, signed in as that user.
3. The Sessions table marks such sessions as impersonated.

> **Caution:** While you are impersonating, every action you take is recorded against that user. Do not change orders, payments or settings while impersonating unless you intend to act as that customer. The panel has no **Stop impersonating** button. Sign out of the store to end the session, and sign in with your own account again. The audit entry is written before the impersonation starts, so a failed attempt still appears in the log.

#### Revoke a session

**Where:** User detail > **Sessions** table > **Revoke** on a row. **Who:** Superadmin.

1. Find the session. The IP address and user agent help you recognise the device.
2. Select **Revoke**.
3. Read the confirmation: "This device will be signed out immediately. The user may sign in again."
4. Select **Revoke** to confirm. The notice "Session revoked." appears.

Revoking signs out one device only. To sign out every device, ban the user, then unban them if needed.

---

## Audit logs

**Where:** Sidebar > **Superadmin** > **Audit logs**. URL: `/admin/super/audit-logs`. **Who:** Superadmin.

![Audit logs page with search, entity filter and two entries](screenshots/super-audit-logs.png)

The audit log is the record of administrative actions: role changes, bans, settings changes, form template changes, impersonations and danger zone runs. Entries cannot be edited. The only removal is the 90-day clean-up in the Danger zone.

### What you see

- **Search** box: type part of an action name, for example "ban" or "settings".
- **Entity** filter: **all** or one type, such as user, product, order, support ticket, site settings or inventory.
- Table columns: **Time**, **Actor** (account ID), **Action**, **Entity** and **View**.
- Pages of 25 entries.

### How to read an entry

1. Find the entry and select **View**.
2. The **Audit entry** panel shows **Before** and **After** values, the **IP address** and the **User agent**.
3. Close the panel to return to the list.

> **Note:** The **Before** value is empty for role changes, so the previous role is not shown. Use the **After** value and the Users page to check the current role.

---

## Forms

Account forms are the questions a buyer answers before a product is bought, such as a game account ID. A form template is written once and attached to any number of products.

### Forms list

**Where:** Sidebar > **Superadmin** > **Forms**. URL: `/admin/super/forms`. **Who:** Superadmin.

![Forms list with one template, its field count and product count](screenshots/super-forms.png)

#### What you see

- Table columns: **Name** (select to edit), **Fields**, **Products** (how many products use it), **Updated**, and the edit and delete buttons.
- Empty state: "No forms yet. Create a form to attach to products."
- Use **New form** to create one.

#### Delete a form

**Where:** Forms list > delete button on a row. **Who:** Superadmin.

1. Select the delete button.
2. Read the dialog: "The form "{name}" will be deleted permanently."
3. Select **Delete** to confirm.

> **Caution:** Deleting a form cannot be undone. If products still use the form, the delete is refused and the dialog lists those products: "This form is still used by: {products}. Detach it from those products first." Remove the form from those products on their edit page, then delete the form.

### New form and edit form

**Where:** Forms list > **New form**, or select a name to edit. **Who:** Superadmin.

![Edit form page with a form name, description and two fields](screenshots/super-forms-detail.png)

#### What you see

- **Form details** card: **Form name** and **Description**.
- **Form fields** card: one card per field, with move-up, move-down and delete buttons. The counter at the bottom shows how many of the 20 fields you have used.
- **Add field** button.
- **Back** and **Save form** at the top right.

![New form page with empty name and an empty fields list](screenshots/super-forms-new.png)

#### How to create a form

1. Open **Forms** and select **New form**.
2. Type the **Form name**.
3. Optional: type a **Description**. It is shown under the form name at checkout.
4. Select **Add field** and fill in each field (see the table below).
5. Put the fields in order with the arrow buttons.
6. Select **Save form**. You return to the Forms list.

| Field                   | Required         | Rules and limits                                                                             | Notes                                                                                                   |
| ----------------------- | ---------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Form name               | Yes              | Up to 80 characters. Must be unique among forms.                                             | If the name is already used, the save is refused with "This form name is already used. Choose another." |
| Description             | No               | Up to 200 characters                                                                         | Shown under the form name at checkout.                                                                  |
| Label (per field)       | Yes              | Required for each field                                                                      | The question the buyer sees.                                                                            |
| Field ID (per field)    | Yes              | Lowercase letters, digits and underscores only. Up to 40 characters. Unique within the form. | Used to keep the answer apart from other fields. Choose a clear name, such as server_id.                |
| Type (per field)        | Yes              | Text, Number, Email, Phone, Dropdown or Long text                                            | Dropdown needs options.                                                                                 |
| Required (per field)    | No               | On or off                                                                                    | If on, the buyer must answer before checkout.                                                           |
| Placeholder (per field) | No               | Grey hint text inside the box                                                                | Example: "e.g. 123456789".                                                                              |
| Help text (per field)   | No               | Short line under the field                                                                   | Explains where to find the answer.                                                                      |
| Options (Dropdown only) | Yes for Dropdown | One option per line, up to 50 options                                                        | Ignored for other types.                                                                                |

Limits: at least one field, and at most 20 fields per form.

> **Note:** Changes to a form apply to every product that uses it, including the answers the next buyer sees. Check the products that use the form before you change a field.

---

## Help content

**Where:** Sidebar > **Superadmin** > **Help content**. URL: `/admin/super/help`. **Who:** Superadmin.

![Help content editor on the Home tab with empty Indonesian and English fields](screenshots/super-help.png)

The help content editor controls the help center: the home page, the FAQ, the articles and the footer links. You can change the wording in both languages without a new release.

### Tabs

- **Home**: the hero heading, the topic cards, the contact block and the empty-state text.
- **FAQ**: question categories and the questions in each.
- **Articles**: each help article, with its title, summary, icon, cover image, search title and description, and its content blocks.
- **Footer**: the "Terms & Policies" title and up to eight links.

### Buttons and status

- **View page**: opens the public help center.
- **Import starter content**: replaces the draft with starter pages. Nothing is saved until you select **Save help content**.
- **Clear all content**: removes all help content. It asks for confirmation and then saves immediately, including any unsaved changes.
- **Discard changes**: throws away unsaved edits.
- **Save help content**: saves the whole help center at once.
- The status line shows "All changes saved" or a count of missing translations.

### Rules you must follow

- **Both languages are needed** for the home page, the footer (once it has any text) and every **published** article. Draft articles may have gaps.
- A save with missing translations is refused, and the page lists them: "Missing translations: {n} English, {n} Indonesian."
- An article is shown on the public help center only when it is published.
- The privacy policy is the article with the slug "privacy-policy". It is shown at the privacy policy address, not under the help address.
- An article's slug (its web address part) can be set only once. It is locked after the first save.

| Item                        | Limit                                                                                     |
| --------------------------- | ----------------------------------------------------------------------------------------- |
| Topics on the home page     | 12                                                                                        |
| FAQ categories              | 10                                                                                        |
| FAQ questions               | 60                                                                                        |
| Articles                    | 20                                                                                        |
| Content blocks per article  | 40                                                                                        |
| Items per list block        | 30                                                                                        |
| Short text (titles, labels) | 120 characters                                                                            |
| Long text (body)            | 1,200 characters                                                                          |
| Summary                     | 300 characters                                                                            |
| Search title                | 70 characters                                                                             |
| Search description          | 300 characters                                                                            |
| Footer links                | 8                                                                                         |
| Slug                        | Lowercase letters, digits and hyphens, up to 60 characters. Not "index", "new" or "help". |

> **Caution:** **Clear all content** removes everything on all four tabs and saves at once. Unsaved edits are lost too. Use **Discard changes** first if you only want to undo recent edits. Do not select **Import starter content** on a live help center unless you intend to replace its drafts.

The contact values on the help home page (phone, email and WhatsApp) come from **Settings > Contact information**, not from this page.

---

## Integrations

**Where:** Sidebar > **Superadmin** > **Integrations**. URL: `/admin/super/integrations`. **Who:** Superadmin.

![Integrations page with four cards: Database, Storage, Google sign-in and Payment gateway](screenshots/super-integrations.png)

This page shows whether each connected service is set up. It never shows secret values, and it does not test them. A status of **Configured** means the settings are filled in. It does not mean the service accepts them.

### What you see

| Card            | Shows                                                  | Status                                                   |
| --------------- | ------------------------------------------------------ | -------------------------------------------------------- |
| Database        | Which database the store uses                          | Always Configured                                        |
| Storage         | Which file storage the store uses (Supabase or RustFS) | Configured when the storage address is filled in         |
| Google sign-in  | Whether customers can sign in with Google              | Configured when both Google keys are filled in           |
| Payment gateway | iPaymu, with its mode (sandbox or production)          | Configured when the iPaymu account and key are filled in |

QRIS and KiriminAja (courier shipping) are not on this page. QRIS shows its status on the **Payment methods** page. KiriminAja is set up on the server only.

### Credentials you need for each provider

These values are set on the server by a technical superadmin. Chapter 8 explains how. Never paste them into a chat, email or screenshot.

| Provider           | What is needed                                          | Test or live                                                                                                                        |
| ------------------ | ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Database           | The database type and its connection                    | No test mode                                                                                                                        |
| Storage (Supabase) | The project address, the secret key and the bucket name | No test mode. Create the bucket with the setup command in chapter 8.                                                                |
| Storage (RustFS)   | The endpoint, bucket, access keys and public address    | No test mode                                                                                                                        |
| Google sign-in     | The client ID and client secret from Google             | No test mode                                                                                                                        |
| iPaymu             | The virtual account number and API key                  | A sandbox switch chooses test or live. The page shows "iPaymu sandbox" or "iPaymu production".                                      |
| QRIS               | The address of the QR code image                        | No test mode. Without it, buyers see a missing-QR message.                                                                          |
| KiriminAja         | The API key, the origin district and the sender details | A mode setting chooses sandbox or production. Live shipping rates are shown only when the API key and origin district are both set. |

> **Caution:** iPaymu sandbox payments are not real money. Switch the mode to production only after the account is ready to take real payments. Check the status line on this page after every change.

---

## Payment methods

**Where:** Sidebar > **Superadmin** > **Payment methods**. URL: `/admin/super/payment-options`. **Who:** Superadmin.

![Payment methods page with Cash / manual settlement, QRIS transfer and iPaymu cards](screenshots/super-payment-options.png)

Use this page to decide which payment methods buyers can choose at checkout. Each method has a **Show to buyers** switch.

### What you see

- **Cash / manual settlement.** Buyers pay in cash or by bank transfer, and an admin confirms the payment. Sub-switches for **Cash**, **Bank transfer** and **Other**. The badge **No setup needed** means nothing else has to be configured. The switch still hides the method.
- **QRIS transfer.** Buyers scan a QR code and upload proof of transfer. The badge shows **Configured** or **Not configured**.
- **iPaymu.** Buyers are sent to the iPaymu page. If the account is not set up, the card shows "Set IPAYMU_VA and IPAYMU_API_KEY..." in plain text, and iPaymu is not offered even when its switch is on. Ask a technical superadmin to complete the setup (chapter 8).
- **Save** button at the top right. It is greyed out until you change a switch.

### How to change payment methods

1. Open **Payment methods**.
2. Switch a method off with its **Show to buyers** switch, or switch sub-options on and off.
3. Select **Save**.

### Rules

- At least one payment method must be offered. If you turn off every method, the page shows: "No payment method is offered to buyers right now. Checkout is blocked until one is enabled." The save is refused with "Turn on at least one payment method."
- A method is offered only when its switch is on. Manual payments also need at least one of Cash, Bank transfer or Other switched on.
- iPaymu is offered only when its account is set up and the store currency is supported.
- Buyers who try a method you have switched off are told it is unavailable.

> **Caution:** Turning off every method stops all checkouts. Check the live preview before you save. Save changes in a quiet period, not during a sale.

---

## SEO

**Where:** Sidebar > **Superadmin** > **SEO**. URL: `/admin/super/seo`. **Who:** Superadmin.

![SEO settings page with general, social sharing, indexing and per-page overrides sections](screenshots/super-seo.png)

SEO settings control how the store appears in search results and when links are shared on social media.

### What you see

- **Open robots.txt** and **Open sitemap.xml** buttons at the top. They open the files that search engines read.
- **Live preview** on the right: a search result card and a social share card. They update as you type.
- Sections: **General**, **Social sharing**, **Indexing**, **Site verification**, **Structured data**, **Title templates** and **Per-page overrides**.
- Footer bar: **All changes saved** or unsaved changes, with **Reset to defaults**, **Discard changes** and **Save SEO settings**.

### Fields

| Field                                          | Required | Rules and limits                                               | Notes                                                                                 |
| ---------------------------------------------- | -------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Title template                                 | Yes      | Must contain the page-title marker. Up to 80 characters.       | The store name is written in with the store-name marker.                              |
| Home page title                                | No       | Up to 70 characters                                            | Empty uses the store name.                                                            |
| Default description                            | No       | Up to 300 characters                                           | Used for pages that have no description of their own.                                 |
| Keywords                                       | No       | Up to 500 characters, comma-separated                          | Most search engines ignore keywords.                                                  |
| Default image                                  | No       | Recommended 1200 by 630 pixels                                 | Used when a page has no image of its own. Chosen from the media library.              |
| X / Twitter handle                             | No       | Up to 30 characters, with or without the @ sign                | Leave empty if you have none.                                                         |
| Open Graph locale                              | Yes      | Language code such as id_ID or en_US                           | Default id_ID.                                                                        |
| Hide the whole site from search engines        | No       | On or off                                                      | See the caution below.                                                                |
| Canonical origin                               | No       | A web address such as https://your-store.example, with no path | Empty uses the current site address.                                                  |
| Disallowed paths                               | No       | Each path must start with a slash                              | Extra paths search engines are asked not to visit.                                    |
| Google Search Console and Bing Webmaster Tools | No       | The content value only, up to 200 characters                   | Not the whole verification tag.                                                       |
| Organization type                              | Yes      | Organization, Store or OnlineStore                             | Describes the store to search engines.                                                |
| Product title template                         | Yes      | Must contain the product marker                                | Used on product pages.                                                                |
| Category title template                        | Yes      | Must contain the category marker                               | Used on category pages.                                                               |
| Per-page overrides                             | No       | Title up to 70 characters, description up to 300 characters    | For Home, Products, Categories and the Help center. Includes a Hide this page option. |

> **Caution:** Turning on **Hide the whole site from search engines** asks every search engine to drop the store from its results. The store disappears from search results until you turn the switch off and search engines visit again. Turn it on only for a test or staging store.

> **Note:** **Reset to defaults** asks for confirmation and changes nothing until you select **Save SEO settings**. **Discard changes** removes unsaved edits.

---

## Settings

**Where:** Sidebar > **Superadmin** > **Settings**. URL: `/admin/super/settings`. **Who:** Superadmin.

![Settings page with store identity, contact information, storefront layout and the settings table](screenshots/super-settings.png)

The page has four parts, from top to bottom: **Store identity**, **Contact information**, **Storefront layout** and the settings table. Each part has its own **Save** button.

### Store identity

**Where:** Settings > **Store identity**. **Who:** Superadmin.

| Field      | Required | Rules and limits                           | Where it shows on the store                                                                    |
| ---------- | -------- | ------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| Store name | Yes      | 1 to 80 characters                         | The header and footer of the store, the admin console, and the page titles in the browser tab. |
| Logo       | No       | PNG, JPEG, WebP, AVIF or GIF. Up to 2 MiB. | The header and footer of the store, and the admin console. Empty shows the default mark.       |

To change the logo, select **Choose logo**, pick an image from the media library, and then select **Save store identity**.

### Contact information

**Where:** Settings > **Contact information**. **Who:** Superadmin.

![Contact information fields with the default demo values](screenshots/super-settings.png)

The four values are shown to buyers. Leave a field empty to hide it.

| Field          | Required | Rules and limits                                                                           | Where it shows on the store                                                                              |
| -------------- | -------- | ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| Address line 1 | No       | Up to 120 characters                                                                       | The store footer, and the help and privacy pages.                                                        |
| Address line 2 | No       | Up to 120 characters                                                                       | The store footer, and the help and privacy pages.                                                        |
| Phone          | No       | Up to 32 characters. Digits, spaces and the characters + - ( ) . only. At least one digit. | The store footer, the help and privacy pages, and the WhatsApp customer service button on the home page. |
| Email          | No       | Up to 254 characters, in the form name@example.com                                         | The store footer, the top-up footer, and the help and privacy pages.                                     |

> **Caution:** The store ships with demonstration address, phone and email values. They appear on the live store until you change them. Replace them with your real details before you open the store to customers. Select **Save contact information** after each change.

### Storefront layout

**Where:** Settings > **Storefront layout**. **Who:** Superadmin.

Choose one of two looks for the public store:

- **Regular ecommerce**: a mega menu, deals, brands and new arrivals on the home page.
- **Top-up store**: a compact game top-up header, game categories and testimonials.

The chosen look applies after the next page load. The footer changes with it.

### Settings table

**Where:** Settings > table at the bottom. **Who:** Superadmin.

The table holds platform settings as key and value pairs. Most of them are managed by the cards above. Use the table only when you have been told which key to change.

- **New setting** adds a key with a value written as JSON. Invalid JSON is refused: "Value must be valid JSON."
- The pencil button edits a value. The bin button deletes a key.
- Some keys are managed on their own pages and cannot be saved here: payment methods, SEO, help content and contact information.
- The page note reads "Account forms are now managed as templates and attached per product." Use **Manage forms** to reach the Forms pages.

> **Caution:** Deleting a setting cannot be undone, and the old value is lost. The delete asks you to type the key name exactly. Do not delete a key unless you know what reads it.

---

## Storage

**Where:** Sidebar > **Superadmin** > **Storage**. URL: `/admin/super/storage`. **Who:** Superadmin.

![Storage page with asset count, total size, folder breakdown and recent uploads](screenshots/super-storage.png)

This page shows how much media the store holds. It is read-only.

### What you see

- **Assets**: number of uploaded files.
- **Total size**: size of all media.
- **Folders**: number of storage groups.
- **Folder breakdown** table: folder, number of assets, size and share, shown as a bar.
- **Recent uploads**: the latest files added.

### Upload rules

Anyone who uploads media, including admins, is subject to these rules:

- Accepted file types: JPEG, PNG, WebP, AVIF and GIF.
- Maximum file size: 5 MiB.
- Files go into one of these folders: products, categories, brands, banners, testimonials, avatars, reviews, returns, support, store, seo or media.

> **Note:** This page has no delete button. To remove a file, remove it from the page that uses it, or ask a technical superadmin.

---

## System

**Where:** Sidebar > **Superadmin** > **System**. URL: `/admin/super/system`. **Who:** Superadmin.

![System page with node version, uptime, media stored, memory, runtime details and record counts](screenshots/super-system.png)

A read-only health page for the store's technical environment.

### What you see

- Cards: **Node version**, **Uptime**, **Media stored** (total size) and **Memory** (resident set size).
- **Runtime** card: **Environment** (for example development or production), **Database provider** and **Storage provider**.
- **Records** table: row counts for users, products, orders, media and audit entries.

Use this page when you report a problem to a technical superadmin. Include the environment and provider names.

---

## Theme

**Where:** Sidebar > **Superadmin** > **Theme**. URL: `/admin/super/theme`. **Who:** Superadmin.

![Theme editor showing presets, a live preview and the Light colour tokens](screenshots/super-theme.png)

The theme sets the colours and corner shape of the whole store and of the admin console. Nothing changes live until you select **Save theme**.

### What you see

- **Presets**: **Default**, **Blue** and **Warm**. A preset fills the editor. It does not save until you select **Save theme**. The mode you chose is kept.
- **Reset all**: returns the editor to **Default**. It does not save.
- **Preview** card: a product card, buttons and status badges, using the values in the editor.
- Tabs: **Light**, **Dark** and **General**.
- Each colour has a sample, its name, a WCAG contrast ratio with the text it sits behind, and a reset button for that colour.

### Colour contrast

Each colour shows a contrast ratio, labelled OK or low. Low contrast means some text may be hard to read for some people. The warning is advice only. **Save theme** is not blocked by a low ratio, so check the preview before you save.

### General tab

- **Colour scheme for new visitors**: **Light**, **Dark** or **System**. This is the starting choice for new visitors; each visitor can still change it.
- **Corner radius**: a slider from 0 to 1.5 in steps of 0.125.

> **Caution:** Saving a theme changes the look of the whole store at once. Check the Light and Dark tabs and the preview on a phone before you save.

---

## Danger zone

**Where:** Sidebar > **Superadmin** > **Danger zone**. URL: `/admin/super/danger`. **Who:** Superadmin.

![Danger zone page with two red action cards](screenshots/super-danger.png)

The Danger zone holds two clean-up actions. **Both are permanent and cannot be undone.**

### Action 1: Purge archived products

- **What it does:** Permanently deletes every product whose status is archived, unless an order refers to it.
- **Products that are skipped:** any archived product that appears on an order. Order history keeps working because those products are kept.
- **What is removed with each deleted product:** its images, options, variants, form links and its stock movement history.
- **Result:** a line "Deleted N records." shows how many products were removed. The result is not saved anywhere.

### Action 2: Purge audit logs older than 90 days

- **What it does:** Permanently deletes audit log entries created more than 90 days ago.
- **Result:** the run itself is written to the audit log, so the newest entry shows that the purge happened.

### How to run an action

1. Select **Run action** on the card.
2. Read the confirmation dialog, titled **Confirm action**.
3. Type **DELETE** exactly in the box. The button stays disabled until the text matches.
4. Select **Delete**.

> **Caution:** Purging archived products removes those products and their history for good. Before you run it, use the Products page to check the archived items. Export or note anything you may need later.

> **Caution:** Purging audit logs removes the record of administrative actions older than 90 days. Once it is deleted there is no way to show who changed what in that period. Check whether your business needs those records before you run it.

---

## Common questions

**Who can see the Superadmin pages?**
Only accounts with the superadmin role. Admins do not see them.

**Can I edit the permission table on the Roles page?**
No. The table is a reference. Permissions are set by a technical superadmin.

**I changed someone's role. Are they signed out?**
No. The new role applies the next time they load a page. Ban the account if you need to block access at once.

**I banned a user. Why are they still on a page?**
Banning removes all sessions straight away, so the user is signed out. If they still see a page, ask them to refresh it. If the problem continues, check the Sessions table on their profile.

**Can I undo a ban or a role change?**
Yes. Unban the account, or change the role back. Both are logged.

**What does Impersonate do?**
It opens the store signed in as that customer, so you can see what they see. Your actions are recorded against their account. Sign out to finish.

**Why is there a Save button on every settings card?**
Each card saves on its own. Saving one card does not save the others, so save each card you change.

**The storefront still shows an old price or text after I saved.**
Changes appear after the storefront cache refreshes, usually within a few minutes. If it does not change, see chapter 8.

**Can I restore a deleted form, product or setting?**
No. Deletions in this panel are permanent. Keep a note of what you delete.

**Why can't I delete a form?**
Products still use it. The dialog lists them. Detach the form from those products first.

**The store shows demonstration contact details.**
Replace them on **Settings > Contact information**.

**Help content will not save.**
Each published article, the home page and the footer need both Indonesian and English text. The page lists the missing ones.
