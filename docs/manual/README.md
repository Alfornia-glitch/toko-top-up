# Admin & Superadmin Manual

This manual explains how to run the store from the admin panel (`/admin`). It is written for two audiences:

- **Admins**: shop staff who handle orders, payments, the catalog, customers, marketing and accounting. Read chapters 1 to 6.
- **Superadmins**: the people who manage staff accounts, store-wide settings, integrations and maintenance. Read every chapter, especially 7 and 8.

The screenshots were taken with the English interface and demo data. Your store's names, numbers and products will be different. The interface is in Indonesian by default. Chapter 1 shows how to switch the language.

## Contents

| Chapter                                                                         | Topic                                                                                                             | Audience             |
| ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | -------------------- |
| [1. Getting started](01-getting-started.md)                                     | Roles, signing in, the admin layout, dashboard, mobile use, language                                              | Everyone             |
| [2. Orders, payments and returns](02-orders-payments-returns.md)                | Order statuses and fulfilment, shipping, QRIS proof checks, returns and refunds                                   | Admin                |
| [3. Catalog and inventory](03-catalog-inventory.md)                             | Products and their tabs, stock adjustments, brands, categories                                                    | Admin                |
| [4. Customers, support and reviews](04-customers-support-reviews.md)            | Customer records, support tickets, review moderation                                                              | Admin                |
| [5. Marketing, content and reports](05-marketing-content-reports.md)            | Banners and announcements, media, coupons, gift cards, newsletter, sales reports                                  | Admin                |
| [6. Accounting](06-accounting.md)                                               | Chart of accounts, product costs, journals, automatic postings, financial reports, month-end checklist            | Admin                |
| [7. Superadmin guide](07-superadmin.md)                                         | Users and roles, audit logs, forms, help center, integrations, payment methods, SEO, settings, theme, danger zone | Superadmin           |
| [8. Operations, troubleshooting and glossary](08-operations-troubleshooting.md) | First-time setup, routine checklists, fixing common problems, glossary                                            | Technical superadmin |

## Conventions used in this manual

- **Bold text** is a label exactly as it appears on screen, such as a button, tab or field.
- **Where:** shows how to reach a page from the sidebar, plus its web address.
- **Who:** shows which role can use the page.
- **Caution:** boxes mark actions that cannot be undone, or that also change stock, money or customer notifications.

## Quick reference: who can do what

| Area                                                          | Admin | Superadmin |
| ------------------------------------------------------------- | ----- | ---------- |
| Orders, payments, returns, customers, support, reviews        | Yes   | Yes        |
| Products, inventory, brands, categories                       | Yes   | Yes        |
| Content, media, coupons, gift cards, newsletter, reports      | Yes   | Yes        |
| Accounting                                                    | Yes   | Yes        |
| Users, roles, settings, integrations, theme, SEO, danger zone | No    | Yes        |

## Updating the screenshots

The screenshots in `screenshots/` come from a local copy of the app running on a separate SQLite database filled with `pnpm run seed:demo` and `pnpm run seed`. To retake them, follow the setup steps in chapter 8 against a **separate** database, never the production one.

## Indonesian edition and PDF

- The Indonesian edition (with Indonesian-interface screenshots) is in [`id/`](id/README.md).
- Build the PDFs with `pnpm run manual:pdf` (English) or `pnpm run manual:pdf -- --lang id` (Indonesian). Add `--compress` for smaller JPEG screenshots. Output goes to `docs/manual/build/`.
