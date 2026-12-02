# accounting

Double-entry bookkeeping for the shop. Every money event posts a balanced journal automatically, and the admin gets the core reports (ledger, trial balance, income statement, balance sheet, cash flow). Ported from the Python "finansial" app's core; amounts are integers in the same units as `orders_orders.grand_total`.

## Public API

- `index.ts`: client-safe constants (`ACCOUNT_TYPES`, `ACCOUNT_SUBTYPES_BY_TYPE`, `NORMAL_BALANCES`, `JOURNAL_KINDS`, `JOURNAL_CATEGORIES`, `JOURNAL_SOURCE_TYPES`, `JOURNAL_SOURCE_EVENTS`, `SETTING_KEYS`, `CASH_PROVIDERS`) and DTO types (`Account`, `Journal`, `JournalDetail`, `ManualJournalInput`, report types, ...).
- `server.ts`: `createAccountingServices({ provider, db, orders, catalog, eventBus, clock })` returning `{ accounting, reports }`, and `subscribeAccountingEvents`.
  - `accounting: AccountingService` — `ensureSeeded`, `listAccounts`, `createAccount`, `updateAccount`, `createManualJournal`, `createOpeningBalance`, `voidJournal`, `listJournals`, `getJournal`, `listVariantCosts`, `updateVariantCosts`, `getSettings`, `updateSettings`, `syncFromOrders`.
  - `reports: AccountingReportsService` — `summary`, `trialBalance`, `generalLedger`, `incomeStatement`, `balanceSheet`, `cashFlow`.
  - Every method takes the actor last and returns `Result`. Reads need `accounting:read`, writes need `accounting:write`.

## Owned tables (`accounting_*`, Postgres schema `shop`)

- `accounting_accounts` — chart of accounts. System accounts (seeded) keep their code, type and normal balance.
- `accounting_journals` — journal headers. Unique on `(source_type, source_id, source_event)`, which makes automatic posting idempotent.
- `accounting_journal_lines` — debit or credit per account. Journals are never deleted; a mistake is voided with a mirror journal.
- `accounting_sequences` — `JRN-YYYYMM-NNNN` numbering per month, incremented in the same transaction as the journal.
- `accounting_variant_costs` — unit cost (HPP) per catalog variant.
- `accounting_settings` — cash account per payment provider, default cash account, `auto_post`.

## Automatic posting

`orders` publishes these events after their writes commit; this module subscribes:

| Event                                                           | Journal                                                                                                                               |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `orders.payment.settled`                                        | `sale`: Dr cash / Dr 4160 discount; Cr 4100 subtotal / 4210 shipping / 2111 tax; rounding to 4300 or 6180; Dr 5100 / Cr 1130 for COGS |
| `orders.order.cancelled` (with `wasPaid`)                       | `sale_reversal`: exact mirror of the sale                                                                                             |
| `orders.order.refunded`                                         | `order_refund`: Dr 4150 (subtotal - discount), 4210, 2111; Cr cash. COGS is not reversed                                              |
| `orders.return.updated` (refunded, or completed with an amount) | `return_refund`: Dr 4150; Cr 2130 for gift cards, otherwise the sale's cash account                                                   |

Each rule is a pure builder in `application/posting.ts`. Handlers use the system actor, run only when `auto_post` is on, and never throw into the orders request. `syncFromOrders` backfills anything missing, using the same rules.

## Reports

Sign rule: assets and expenses show debit minus credit; liabilities, equity and revenue show credit minus debit. Contra accounts (4150, 4160, 1150) therefore come out negative inside their group. Pure math lives in `application/report-math.ts`.

- Trial balance: per-account movements and balance split into debit and credit columns. `balanced` when both totals match.
- Income statement: revenue (operating), COGS, gross profit, operating expenses, operating profit, other revenue, depreciation, interest, tax, net profit.
- Balance sheet: assets, liabilities and equity, with computed "Laba tahun berjalan" (profit from 1 January) and "Laba ditahan" (earlier profit). `balanced` when assets equal liabilities plus equity.
- Cash flow: direct method. Each journal's cash effect (debit minus credit on cash accounts) is bucketed by its category.

## Ports

- `AccountingOrderSource`, `AccountingReturnSource` — read orders and returns (the runtime adapts `orders`).
- `CatalogVariantReader` — variants with SKU and price (the runtime adapts `catalog.inventory.getReportData`).

## Permissions

- `accounting:read` and `accounting:write`, granted to `admin` and `superadmin`.

## Allowed dependencies

- `shared`; `orders` (`index.ts` for event names and payload types, `server.ts` for the service type); `catalog` (`server.ts` type only).
