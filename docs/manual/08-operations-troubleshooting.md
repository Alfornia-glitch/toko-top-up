# Chapter 8: Operations, troubleshooting and glossary

This chapter is for the technical superadmin: the person who installs the store, sets up its server configuration, and fixes problems that the admin panel cannot. Non-technical staff can skip it.

## In this chapter

- First-time setup
- Granting and revoking admin access
- Routine operations checklist
- Backups
- Troubleshooting
- Glossary

---

## First-time setup

Run these steps in the project folder, after the server configuration file is in place and the database is reachable. The database type is set by `DB_PROVIDER` (`sqlite` or `postgres`). Commands are run with `pnpm`.

### 1. Create the database tables

```bash
pnpm run db:push
```

This creates the tables for the chosen database. On a new Postgres database it also creates the schema the app uses. Run it once before anything else, and again after an update that changes the database structure.

### 2. Create the first superadmin

```bash
pnpm run create-superadmin -- --email owner@example.com --name "Store Owner" --password 'use-a-long-passphrase'
```

| Flag or variable                      | Purpose                                                            |
| ------------------------------------- | ------------------------------------------------------------------ |
| `--email` or `SUPERADMIN_EMAIL`       | Required. Stored in lower case.                                    |
| `--name` or `SUPERADMIN_NAME`         | Display name. Defaults to the part of the email before the @ sign. |
| `--password` or `SUPERADMIN_PASSWORD` | 8 to 128 characters. Required for a new account.                   |

Rules and behaviour:

- Flags win over environment variables.
- If no password is given and the command runs in a terminal, it asks for one with hidden typing.
- The password is never printed.
- **If the email already belongs to a user**, that user is promoted to superadmin, unbanned, and given a new password only if you supply one.
- The command writes no audit entry and does not end existing sessions of a promoted user.
- It exits with code 1 and prints the reason when it fails.

> **Caution:** A password typed after `--password` stays in your shell history and can be seen in the process list while the command runs. Prefer the `SUPERADMIN_PASSWORD` variable or the hidden terminal prompt. Clear the history entry afterwards.

Check the result with the message printed: "Created superadmin ..." or "Promoted existing user ... (role X -> superadmin ...)."

### 3. Optional: load demonstration data

```bash
pnpm run seed:demo
```

This adds brands, categories, 22 fictional products with variants, and product images read from the project's image folder. The command is safe to run again: it updates rows it made before.

Things to know:

- It creates **no user accounts**. Create staff with step 2.
- It writes no audit entries.
- It **replaces the product images** on each run, so images you added to demonstration products are overwritten.
- Missing image files are counted in the summary but do not stop the run.
- Do not run it on a live store that has real products you want to keep.

### 4. Optional: prepare Supabase media storage

```bash
pnpm run storage:setup
```

Creates or updates the public Supabase Storage bucket named in the configuration, with a 5 MiB limit and the allowed image types. Does nothing when RustFS is the storage provider. The RustFS bucket must allow anonymous reads, because uploads are public.

### 5. Check the storefront and admin

- Sign in as the superadmin at the sign-in page.
- Open **Integrations** and confirm each provider shows the status you expect.
- Open **Settings** and replace the demonstration contact details.
- Open **Payment methods** and confirm at least one method is offered.

---

## Granting and revoking admin access

### Use the admin panel (preferred)

1. Sign in as a superadmin.
2. Open **Users**, search for the person, and open their profile.
3. In the **Profile** card, change **Role** to **admin** or **customer**. The change saves at once.

### Use the command line

For an account that cannot be reached from the panel, or when the panel is down:

```bash
pnpm run grant-role -- person@example.com admin
```

The role must be `customer`, `admin` or `superadmin`. The command:

- updates the role directly in the database;
- prints "Updated ... to role ..." on success;
- exits with code 1 and prints "No user found with email ..." when the email does not exist;
- does **not** write an audit entry, does **not** clear a ban, and does **not** end existing sessions.

After a command-line change, check the account on the **Users** page. If it is banned, unban it there. If the person must lose access at once, revoke their sessions on the **Users** page or ban them.

### Revoking access

- Change the role to **customer** on the **Users** page (or with the command above using `customer`).
- Revoke active sessions in the **Sessions** table, or ban the account for immediate sign-out.
- Changing the role does not end the current session; the new role applies on the next page load.
- A superadmin cannot change their own role or ban their own account from the panel. Ask another superadmin, or use the command line.

---

## Routine operations checklist

### Daily

- [ ] Open **Payments** and clear the **Awaiting verification** queue. Oldest first.
- [ ] Open **Orders** and check orders in **Pending** and **Processing**.
- [ ] Check the **Dashboard** for unexpected changes in **Pending** and **Revenue**.
- [ ] Check **Support** and **Returns** for new items.
- [ ] Check that **Integrations** still shows **Configured** for each provider in use.

### Weekly

- [ ] Review **Low stock** on the dashboard and restock.
- [ ] Review **Audit logs** for role changes, bans, impersonations and settings changes you did not expect.
- [ ] Review **Users** for accounts that should not be active, and **Admins** for the staff list.
- [ ] Test sign-in with a staff account and with a customer account.
- [ ] Check **Storage** totals for unusual growth.

### Monthly

- [ ] Review archived products in **Products**. Decide whether to run the Danger zone purge (chapter 7).
- [ ] Decide whether the audit log purge older than 90 days is allowed under your record-keeping rules. Run it only after the decision is written down.
- [ ] Review **Payment methods**, **SEO** and **Help content** for outdated wording.
- [ ] Check **System** for the Node version and memory, and plan updates.
- [ ] Confirm backups are being made and that one restore test has succeeded (see Backups below).

---

## Backups

The project contains no backup command, schedule or export tool. Back up the places where the data lives, using the tools of your database and storage providers:

| Data                                                      | Where it lives                                                                                                                                          |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Database (accounts, orders, catalog, settings, audit log) | The SQLite file at the path set by `SQLITE_PATH` (default `./data/ecommerce.sqlite`), or the Postgres database given by `DATABASE_URL` or `DIRECT_URL`. |
| Product, brand, category, content and store images        | The Supabase Storage bucket, or the RustFS bucket.                                                                                                      |
| QRIS payment proof uploads                                | The folder set by `PAYMENT_PROOF_DIR`, if you use it.                                                                                                   |
| Server configuration (secrets)                            | The environment file or the hosting provider's settings. Keep a copy in a secure password manager, not in the project repository.                       |

Rules to follow:

- Take the database backup at a quiet time. For SQLite, stop the app or use the database's own backup feature so the copy is consistent.
- Keep backups off the server that runs the store.
- Test a restore on a separate machine before you need it.

---

## Troubleshooting

| Symptom                                                                    | Likely cause                                                                              | Fix                                                                                                                                                              |
| -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sign-in fails with "invalid" or wrong-password message                     | Wrong email or password, or the account does not exist                                    | Check the email spelling. Use **Forgot password?** on the sign-in page. For a superadmin, reset the password with `create-superadmin` and the same email.        |
| Sign-in fails and the account is banned                                    | An active ban                                                                             | Open the user on **Users** and select **Unban user**, or wait for a timed ban to expire.                                                                         |
| Sign-in page loads but the button does nothing, or `/api/auth` returns 404 | `BETTER_AUTH_URL` does not match the address you open                                     | Set `BETTER_AUTH_URL` to exactly the address in the browser (scheme, host and port). Restart the app.                                                            |
| Same-origin form posts return 403                                          | CSRF check failed because the site address does not match                                 | Same fix as above.                                                                                                                                               |
| Admin page shows "403 Forbidden"                                           | Account role is customer, or the role is not admin or superadmin                          | Check the role on **Users**. Use `grant-role` if the panel is unavailable.                                                                                       |
| Superadmin page shows "403 Forbidden" or "Access denied"                   | Account is an admin, not a superadmin                                                     | Change the role on **Users**.                                                                                                                                    |
| Admin keeps returning to the sign-in page                                  | Session expired, cookies blocked, or address mismatch                                     | Sign in again. Allow cookies for the store address. Check `BETTER_AUTH_URL`.                                                                                     |
| Upload rejected: file too large                                            | File is over 5 MiB                                                                        | Resize or compress the image to 5 MiB or less.                                                                                                                   |
| Upload rejected: file type not allowed (415)                               | File is not JPEG, PNG, WebP, AVIF or GIF                                                  | Convert the image to one of those types. Renaming the file does not convert it.                                                                                  |
| Upload rejected: "not signed in" (401)                                     | Session ended during the upload                                                           | Sign in again and retry.                                                                                                                                         |
| Upload fails with a storage error (502)                                    | Storage refused the write                                                                 | Check the storage provider status on **Integrations**, the bucket name, and the access keys.                                                                     |
| Logo or images missing on the storefront                                   | Stored file deleted or bucket is not public                                               | Re-upload the image. For RustFS, confirm the bucket allows public reads.                                                                                         |
| Storage shows **Not configured**                                           | Storage address missing from the server configuration                                     | Add the storage settings on the server and restart.                                                                                                              |
| Payments stuck in **Awaiting verification**                                | Proof uploaded but no admin has checked it                                                | Open **Payments**, compare the amount and reference with the bank statement, and approve or reject.                                                              |
| Payments stuck in **Awaiting payment** for a long time                     | The payment window has not expired                                                        | Check the payment window setting. If the scheduled expiry job is not running, unpaid payments are never marked expired. Ask the technical team to check the job. |
| Order stuck in **Pending** after a transfer                                | No admin has settled it                                                                   | Open the order and use **Settle payment** with the bank reference.                                                                                               |
| iPaymu not offered at checkout                                             | iPaymu account not set up, or the store currency is not supported                         | Complete the iPaymu settings on the server. The status is on **Integrations** and **Payment methods**.                                                           |
| Checkout blocked: "No payment method is offered"                           | Every payment method is switched off                                                      | Turn at least one method back on under **Payment methods**.                                                                                                      |
| Save refused: "Turn on at least one payment method"                        | Same as above                                                                             | Same fix.                                                                                                                                                        |
| Help content will not save: "Missing translations"                         | A published article, the home page or the footer has an empty Indonesian or English field | Fill the listed fields, or unpublish the article while it is incomplete.                                                                                         |
| Help content "Clear all content" removed unsaved work                      | Clear saves at once                                                                       | Restore from your backup, or retype the content.                                                                                                                 |
| Storefront still shows old content after a save                            | Storefront cache has not refreshed                                                        | Admin writes trigger a refresh automatically when the Netlify purge token is set. Without it, wait for the cache (up to about five minutes) or check the token.  |
| Contact details missing from the footer                                    | Field left empty on purpose                                                               | Fill the field in **Settings > Contact information**. Empty fields are hidden.                                                                                   |
| Low stock count includes items you do not sell                             | Inactive variants and archived products are counted                                       | Check the variants on **Products**. Remove or restock them.                                                                                                      |
| Dashboard numbers look stale                                               | The dashboard loads once per page view                                                    | Refresh the browser page.                                                                                                                                        |
| Danger action refused: confirmation required                               | The typed text was not exactly DELETE                                                     | Type DELETE in capitals and try again.                                                                                                                           |
| Archived product was not deleted                                           | It appears on an order                                                                    | This is intentional. Order history depends on it.                                                                                                                |
| Audit log is shorter than expected                                         | The 90-day purge ran                                                                      | Expected. Record the purge date in your operations log.                                                                                                          |
| Command `create-superadmin` fails with "DB_PROVIDER must be"               | The variable is missing or misspelled                                                     | Set `DB_PROVIDER` to `sqlite` or `postgres` for that command.                                                                                                    |
| Command fails with a password length message                               | Password under 8 or over 128 characters                                                   | Use a password within the limit.                                                                                                                                 |
| Command reports "No user found"                                            | Wrong email for `grant-role`                                                              | Check the email on **Users**.                                                                                                                                    |

---

## Glossary

| Term                      | Meaning in this store                                                                                                             |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Admin                     | A staff role that can run the store: products, orders, payments, returns, customers, support, reviews and accounting.             |
| Accounting journal        | A record of money movement, posted from a sale, refund or return. Posted automatically when auto-posting is on.                   |
| Archived product          | A product taken off sale but kept in the record. Purged only through the Danger zone, and only when no order uses it.             |
| Audit log                 | The record of admin actions: who did what, when, with the before and after values.                                                |
| Ban                       | A block on an account that removes its sessions and stops sign-in, until it is removed or expires.                                |
| Chart of accounts         | The list of accounts used in the accounting ledger.                                                                               |
| COGS (cost of goods sold) | The cost of the products sold, used in profit calculations.                                                                       |
| Customer                  | The normal buyer role. Can shop and manage their own orders and account.                                                          |
| Draft                     | A product or article that is not visible to buyers yet.                                                                           |
| Fulfilment                | The progress of getting an order to the buyer: unfulfilled, partial or fulfilled.                                                 |
| Form template             | A reusable set of questions buyers answer before purchase, attached to products.                                                  |
| Impersonate               | A superadmin signs in as a customer to see the store as that customer. Recorded in the audit log.                                 |
| Inventory movement        | A change in stock for a variant, with a reason, such as an order being cancelled.                                                 |
| iPaymu                    | A payment gateway offering virtual accounts, QRIS and e-wallets. Needs an account and key.                                        |
| KiriminAja                | A courier booking service used for shipping rates and pickups. Configured on the server.                                          |
| Manual settlement         | A payment confirmed by an admin, for example a cash payment or a bank transfer.                                                   |
| Order                     | A purchase made by a buyer, with its items, payment and shipments.                                                                |
| Order number              | The human-readable code for an order, for example SEED-1001 in the demonstration data.                                            |
| Payment proof             | The image or reference a buyer uploads after a QRIS transfer.                                                                     |
| QRIS                      | A standard QR code for payments in Indonesia. Buyers scan it, pay, and upload proof for an admin to verify.                       |
| Refund                    | Money returned to a buyer. Recorded in the order and the accounting journal. The store does not send the money through a gateway. |
| Return                    | A buyer's request to send items back. Moves through statuses on the Returns page and is noted on the order timeline.              |
| Reversal                  | An accounting entry that cancels an earlier entry, used when a paid order is cancelled.                                           |
| Role                      | The account level: customer, admin or superadmin.                                                                                 |
| Session                   | A signed-in device. Can be revoked on its own.                                                                                    |
| SKU                       | Stock keeping unit: the unique code for a product or variant, used in stock and orders.                                           |
| Slug                      | The part of a web address that identifies a page or article, for example privacy-policy.                                          |
| Superadmin                | The highest role. Can manage users, roles, settings, integrations and the Danger zone.                                            |
| Variant                   | A version of a product with its own SKU, price and stock, for example a size or colour.                                           |
| Verification (payment)    | An admin checking a QRIS proof against the bank statement and approving or rejecting it.                                          |
