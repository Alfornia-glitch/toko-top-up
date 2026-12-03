# Chapter 6: Accounting

This chapter explains the store's accounting area: how sales turn into journal entries, how to enter your own, how to void a mistake, and how to read the financial reports. It ends with a month-end checklist.

## In this chapter

- [Accounting basics for shop staff](#accounting-basics-for-shop-staff)
- [Overview](#overview)
- [Chart of accounts](#chart-of-accounts)
- [Product costs](#product-costs)
- [Journals](#journals)
- [Automatic journals](#automatic-journals)
- [Accounting settings](#accounting-settings)
- [Reports](#reports): Income statement, Balance sheet, Cash flow, General ledger, Trial balance
- [Month-end checklist](#month-end-checklist)
- [Common questions](#common-questions)

---

## Accounting basics for shop staff

You do not need an accounting background to use this area, but a few ideas make the screens easier to read.

**Every entry has two sides.** Each journal records money moving between at least two accounts. One side is the **debit** (Dr) and the other is the **credit** (Cr). In the store's journals, debit and credit are simply the left and right columns of a line.

**Debits and credits increase different accounts.**

- Asset accounts (things the business owns, such as cash or stock) go up with a debit.
- Expense accounts (costs, such as rent or salaries) go up with a debit.
- Liability accounts (things the business owes), equity accounts (the owner's capital) and revenue accounts (sales income) go up with a credit.

**A journal must balance.** The total of the debit column must equal the total of the credit column. This is what keeps the books consistent. If the two totals differ, the store will not save the journal. Automatic journals from orders always balance for the same reason.

**An example.** When the owner puts Rp 5.000.000 of their own money into the business:

| Account                              | Debit     | Credit    |
| ------------------------------------ | --------- | --------- |
| 1100 Kas (Cash)                      | 5.000.000 |           |
| 3100 Modal Pemilik (Owner's capital) |           | 5.000.000 |

Cash goes up (debit) and the owner's capital goes up (credit). Both totals are Rp 5.000.000, so the journal balances.

---

## Overview

**Where:** Sidebar, **Store > Accounting**, then the **Overview** tab. URL: `/admin/accounting`. **Who:** Any store admin or superadmin. There is no separate accounting permission; every admin account can read and change accounting data.

![The Accounting Overview page](screenshots/admin-accounting.png)

The Overview is the starting point. It shows the main figures for a period, the cash and balance figures as of the end date, the most recent journals and shortcuts to every other accounting page.

### What you see

- **Tabs** across the top: Overview, Journals, Chart of Accounts, Ledger, Trial Balance, Income Statement, Balance Sheet, Cash Flow, Product Costs and Settings. The tabs stay the same on every accounting page.
- **Sync from orders:** a button at the top right (see below).
- **Period:** **From** and **To** dates, with **Apply** and three quick buttons: **This month**, **Last month** and **This year**.
- **Five cards:** **Revenue** and **Net profit** (for the selected period), and **Cash balance**, **Inventory** and **Receivables** (as of the end date).
- A warning banner appears if any journal is unbalanced. It tells you how many, and points you to the Journals list.
- **Recent journals:** the eight latest journals, with a **New journal** button and **View all**.
- **Quick links** to each accounting page.

### How to sync journals from orders

1. Select **Sync from orders**.
2. Wait for the message "Sync complete: {posted} journals posted, {skipped} skipped."

Sync looks through all orders and returns, and posts any sale or refund that does not yet have a journal. Running it again is safe: it never posts the same event twice. Use it after you turn auto-posting off, or if a paid order is missing from the reports.

> **Note:** Sync posts journals even when **Auto-post journals from orders** is switched off in Settings.

---

## Chart of accounts

**Where:** Sidebar, **Store > Accounting**, then the **Chart of Accounts** tab. URL: `/admin/accounting/accounts`. **Who:** Any store admin or superadmin.

![The Chart of Accounts page](screenshots/admin-accounting-accounts.png)

The chart of accounts is the list of every account the books use. The store starts with 53 accounts. Their names are in Indonesian, as they are in the app. The English meaning is given in brackets below.

The store's sales and payment screens depend on certain account codes. Those accounts are marked **System account**. You can rename them and change whether they count as cash, but you cannot delete, retype or deactivate them.

### What you see

- **Search:** "Search account code or name".
- **Type:** a dropdown with All types, Asset, Liability, Equity, Revenue and Expense.
- Accounts grouped by type. Columns: **Code**, **Name** (with badges for "System account" and "Inactive"), **Subtype**, **Normal balance**, **Cash** (Yes if it is a cash or bank account), **Balance** (as of today) and actions.
- The **View ledger** action opens the General ledger for that account. The **Edit** action opens the account dialog.

### The main accounts

| Type      | Code and name                          | English meaning                        |
| --------- | -------------------------------------- | -------------------------------------- |
| Asset     | 1100 Kas                               | Cash                                   |
| Asset     | 1110 Bank                              | Bank                                   |
| Asset     | 1112 Saldo Payment Gateway             | Payment gateway balance                |
| Asset     | 1120 Piutang Usaha                     | Trade receivables                      |
| Asset     | 1130 Persediaan Barang                 | Merchandise stock (inventory)          |
| Asset     | 1150 Cadangan Kerugian Piutang         | Allowance for doubtful debts (contra)  |
| Asset     | 1180 PPN Masukan (Dapat Dikreditkan)   | Input VAT (creditable)                 |
| Asset     | 1200 Peralatan                         | Equipment                              |
| Asset     | 1210 Kendaraan                         | Vehicles                               |
| Asset     | 1220 Gedung & Bangunan                 | Buildings                              |
| Asset     | 1290 Akumulasi Penyusutan              | Accumulated depreciation (contra)      |
| Liability | 2100 Hutang Usaha                      | Trade payables                         |
| Liability | 2110 Hutang Pajak                      | Taxes payable                          |
| Liability | 2111 Hutang PPN                        | VAT payable                            |
| Liability | 2120 Hutang Gaji                       | Salaries payable                       |
| Liability | 2130 Pendapatan Diterima Dimuka        | Unearned revenue (gift card liability) |
| Liability | 2200 Hutang Bank                       | Bank loan (long-term)                  |
| Equity    | 3100 Modal Pemilik                     | Owner's capital                        |
| Equity    | 3200 Laba Ditahan                      | Retained earnings                      |
| Equity    | 3300 Prive / Penarikan Owner           | Owner's drawings                       |
| Revenue   | 4100 Pendapatan Penjualan              | Sales revenue                          |
| Revenue   | 4150 Retur Penjualan                   | Sales returns (contra)                 |
| Revenue   | 4160 Potongan Penjualan (Diskon/Kupon) | Sales discounts and coupons (contra)   |
| Revenue   | 4210 Pendapatan Ongkos Kirim           | Shipping income                        |
| Revenue   | 4300 Pendapatan Lain-lain              | Other income                           |
| Expense   | 5100 Harga Pokok Penjualan             | Cost of goods sold (COGS)              |
| Expense   | 5150 Retur Pembelian                   | Purchase returns                       |
| Expense   | 5190 Koreksi Persediaan                | Inventory adjustment                   |
| Expense   | 6100 Beban Gaji                        | Salary expense                         |
| Expense   | 6110 Beban Sewa                        | Rent expense                           |
| Expense   | 6120 Beban Listrik & Air               | Electricity and water expense          |
| Expense   | 6130 Beban Penyusutan                  | Depreciation expense                   |
| Expense   | 6140 Beban Pemasaran                   | Marketing expense                      |
| Expense   | 6150 Beban Administrasi                | Administrative expense                 |
| Expense   | 6160 Beban Bunga                       | Interest expense                       |
| Expense   | 6170 Beban Pajak                       | Tax expense                            |
| Expense   | 6180 Beban Lainnya                     | Other expense                          |
| Expense   | 6190 Beban Kerugian Piutang            | Bad debt expense                       |

Contra accounts (names marked "contra") reduce the group they belong to. For example, Sales returns reduce sales revenue, and their balance shows as a negative figure.

### How to add an account

1. Select **Add account**.
2. Enter a **Code** of 3 to 6 digits. It must not already be used.
3. Enter the **Name**.
4. Choose the **Type** and **Subtype**. The subtype list depends on the type.
5. Choose the **Normal balance**, Debit or Credit. It defaults from the type.
6. Switch on **Cash/bank account (used in the cash flow report)** only if this account holds cash or money in a bank.
7. Save.

### How to edit an account

1. Select the edit icon on the account.
2. You can change the **Name**, **Subtype**, **Cash/bank account** switch and **Active** switch. The **Code** and **Type** cannot be changed.
3. For system accounts, you can change only the **Name** and the cash switch.
4. Save.

> **Caution:** An account's code and type are permanent once it is created. To fix a wrong code or type, create a new account and move the balance across with a journal.

> **Caution:** Turning on the cash switch on any account, including system accounts, moves that account into the Cash balance on the Overview and into the Cash Flow report. It also makes the account available in Settings.

> **Note:** The **Normal balance** you choose when creating an account is saved, but the reports work out the normal balance from the account's type. Do not rely on this setting.

> **Note:** You cannot deactivate a system account, or any account with a balance that is not zero. An account can be reactivated at any time.

---

## Product costs

**Where:** Sidebar, **Store > Accounting**, then the **Product Costs** tab. URL: `/admin/accounting/costs`. **Who:** Any store admin or superadmin.

![The Product Costs page](screenshots/admin-accounting-costs.png)

Product costs tell the books what each product cost you to buy or make. When an order is paid, the store records the cost of the goods sold (COGS) using the cost on this page. Gross profit depends on these figures, so keep them up to date.

### What you see

- **Search:** "Search product or SKU".
- A list of product variants, 25 per page. Columns: **Product** (product name, with the variant name underneath), **SKU**, **Price**, **Unit cost (COGS)** (an input box) and **Margin**.
- **Margin** is the gap between the price and the cost, as a percentage of the price. It shows a dash when the cost is blank or the price is zero.
- A changed row gets a highlighted border.
- **Save changes** at the top right shows how many rows have changed.

### How to set product costs

1. Search for a product, or page through the list.
2. Type the unit cost in whole rupiah in the **Unit cost (COGS)** box.
3. Repeat for other variants. Changed rows are highlighted.
4. Select **Save changes**.

> **Caution:** Costs apply only to sales posted after you save them. Changing a cost does not restate past sales. Sales posted before the cost was entered already use zero cost.

> **Caution:** A variant with no cost is treated as zero cost. That overstates gross profit until the cost is entered. Check the Margin column for dashes before you close a month.

> **Note:** A cost that was set cannot be cleared to blank from this page. The last saved value stays.

---

## Journals

A journal is a dated record of one business event, made up of two or more lines. The Journals page lists every journal, the **Journal no.** format is JRN-YYYYMM-NNNN (for example, JRN-202612-0001 is the first journal of December 2026).

Journals are never deleted. A mistake is corrected by **voiding** the journal, which creates a matching reversing journal. See **How to void a journal** below.

### Journal list

**Where:** Sidebar, **Store > Accounting**, then the **Journals** tab. URL: `/admin/accounting/journals`. **Who:** Any store admin or superadmin.

![The Journals list](screenshots/admin-accounting-journals.png)

**What you see:**

- A title, "Journals", with two buttons: **Opening balances** and **New journal**.
- **From** and **To** date filters. Both are optional. Select **Apply** after changing them.
- **Search:** "Search number, description or counterparty".
- **Kind:** a dropdown with All kinds, Manual, Sale, Sale reversal, Order refund, Return refund, Opening balance and Void.
- Columns: **Journal no.**, **Date**, **Description**, **Kind**, **Total**, and **Status** (Posted or Voided). Select a journal number to open it.

### How to find a journal

1. Set the **From** and **To** dates, or leave them blank for all dates.
2. Choose a **Kind**, or type part of the number, description or counterparty in **Search**.
3. Select **Apply**.

### New journal

**Where:** On the **Journals** page, select **New journal**. URL: `/admin/accounting/journals/new`. **Who:** Any store admin or superadmin.

![The New journal form](screenshots/admin-accounting-journals-new.png)

Use a manual journal for entries the store does not record automatically, such as an owner's investment, a bank fee, rent, or money taken out by the owner.

**What you see:**

- A **Back to journals** link and the title **New journal**, with the hint "Record a manual general journal. Total debit must equal total credit."
- An **Opening balance journal** switch. Turn it on only when you record the starting balances for the first time (see below).
- Fields for **Date**, **Cash flow category**, **Counterparty** and **Description**.
- A **Journal lines** table with **Account**, **Debit**, **Credit** and **Memo**, plus **Add line** and a trash icon to remove a line.
- A totals row and a badge: **Difference** with the amount, or **Balanced** when the totals match.
- **Cancel** and **Post journal**. **Post journal** stays greyed out until the journal balances.

### How to post a manual journal

1. Select **New journal**.
2. Enter the **Date** of the event. It defaults to today.
3. Choose the **Cash flow category**: Operating, Investing or Financing. See the note below.
4. Optional: enter a **Counterparty** (the other party, such as a supplier or the owner).
5. Enter a **Description** (required), for example "Electricity bill, December".
6. In the first line, choose an **Account**, then type the amount in **Debit** or **Credit**. Use only one of the two for each line.
7. Select **Add line** to add more lines. You need at least two lines.
8. Check the badge. It must read **Balanced** before you can continue.
9. Optional: add a **Memo** to any line.
10. Select **Post journal**. The new journal opens so you can check it.

> **Note on the cash flow category:** Automatic sales and refunds are always Operating. On a manual journal, choose the category that describes the money: Investing for buying equipment or vehicles, Financing for owner investment, owner drawings or bank loans, and Operating for everything else. The Cash Flow report uses this choice.

> **Note:** Only active accounts can be used on a journal. Inactive accounts do not appear in the account list.

> **Caution:** Enter whole rupiah only. Amounts are read as whole numbers, so any decimal part is dropped without warning. For example, 1000.50 is saved as 1000.

### Opening balances

Use **Opening balances** (or turn on the **Opening balance journal** switch) when you start using accounting. Enter the balances the business had on the day you started: cash, stock, what you owe and what you own.

- Only one opening balance journal can exist at a time. If you need to redo it, void the existing one first.
- The page hint reads "Record account opening balances when you start using accounting. Only one opening balance journal is allowed."

### Journal detail

**Where:** Open any journal from the list. URL: `/admin/accounting/journals/` followed by the journal's ID. **Who:** Any store admin or superadmin.

![A journal's detail page](screenshots/admin-accounting-journals-detail.png)

**What you see:**

- The journal number as the title, with a **Void journal** button at the top right (not shown for journals that are already voided or are void journals themselves).
- Badges for the **Kind**, **Balanced** and, if applicable, **Voided**.
- The description, and the fields **Date**, **Cash flow category**, **Counterparty**, **Created**, **Source** (the order or return it came from, with a link), **Reverses journal** and **Voided by**.
- A **Journal lines** table with **Account** (code and name), **Debit**, **Credit**, **Memo** and totals.

### How to void a journal

Use this when a journal was posted in error. Voiding does not delete the journal. It creates a reversing journal that cancels it out, and both remain visible.

1. Open the journal and select **Void journal**.
2. In the **Void journal** dialog, enter the **Reason for voiding**. This is required. The dialog says: "The journal is not deleted; a mirror journal is created automatically."
3. Select **Continue**.
4. In the **Void this journal?** dialog, read the message and select confirm.
5. The toast "Journal voided." appears. The journal shows the **Voided** badge.

> **Caution:** Voiding is permanent and cannot be undone. The reversing journal is dated today, not the date of the original journal. A journal that is already voided cannot be voided again, and a void journal cannot be voided.

> **Caution:** Do not void an automatic journal by hand unless your developer has confirmed it is safe. Order cancellations post their own reversal, so a hand-voided sale can be reversed twice.

---

## Automatic journals

Most journals are created by the store itself when orders and returns change. You do not enter these yourself. They are created when **Auto-post journals from orders** is switched on in **Settings**.

| What happens                                      | Journal kind  | What it records                                                                                                                                                                                                                                                | Date used                                  |
| ------------------------------------------------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| An order is marked paid                           | Sale          | Cash received, discounts, sales revenue, shipping income, VAT, and any rounding. Cost of goods sold is recorded and the value of the Inventory account (1130 Persediaan) is reduced. Physical stock counts are handled by the order itself, not by accounting. | The date the order was paid (Jakarta time) |
| A paid order is cancelled                         | Sale reversal | An exact mirror of the sale, including putting the stock cost back into inventory.                                                                                                                                                                             | Today                                      |
| An order is refunded                              | Order refund  | Reverses sales revenue, discounts, shipping and VAT, and records the cash paid back. Cost of goods sold is not reversed.                                                                                                                                       | Today                                      |
| A return is refunded, or completed with an amount | Return refund | Records sales returns. The other side is the gift card liability if the return was paid as a gift card, otherwise the cash account of the original sale.                                                                                                       | Today                                      |

Things to know about automatic journals:

- A sale and a refund need an existing sale journal. If one is missing, the refund is skipped. Sync from orders can post it later.
- Cost of goods sold uses the product cost at the moment the sale is posted. Changing a cost later does not change past journals.
- Cash goes to the account chosen in **Settings** for the payment method: manual transfer, QRIS, iPaymu, or the default for anything else.
- A return refund is posted once. Changing its refund amount later does not post again.
- If the auto-post switch is off, paid orders are not posted until you select **Sync from orders**.

---

## Accounting settings

**Where:** Sidebar, **Store > Accounting**, then the **Settings** tab. URL: `/admin/accounting/settings`. **Who:** Any store admin or superadmin.

![The Accounting Settings page](screenshots/admin-accounting-settings.png)

**What you see:**

- **Cash account per payment method:** four dropdowns, one for each of **Manual transfer**, **QRIS**, **iPaymu** and **Default (other)**. Each shows the account as "code · name". The defaults are 1110 Bank for manual transfer, QRIS and default, and 1112 Saldo Payment Gateway for iPaymu.
- Only accounts marked as cash or bank accounts, and active, appear in these dropdowns.
- **Auto-posting:** a switch labelled **Auto-post journals from orders**. It is on by default.
- **Save changes**.

### How to change where payments are recorded

1. Choose the account for each payment method in the four dropdowns.
2. Check the auto-posting switch. Leave it on for normal use.
3. Select **Save changes**.

Changes apply to future postings only. Past journals are not changed.

> **Caution:** If one of the chosen accounts has lost its cash flag or is inactive, **Save changes** fails, even if you did not change that field. Either mark the account as a cash account again, or choose a different account in the dropdown.

> **Caution:** Switching off auto-posting stops automatic journals for new orders. Remember to run **Sync from orders** to catch up, or the books will be missing those sales.

---

## Reports

All five financial statements are under **Store > Accounting**, on the tabs labelled Income Statement, Balance Sheet, Cash Flow, Ledger and Trial Balance. Each has a **Print** button at the top right, which opens the browser's print dialog so you can print or save the page as a PDF.

### Income statement

**Where:** Sidebar, **Store > Accounting**, then the **Income Statement** tab. URL: `/admin/accounting/reports/income-statement`. **Who:** Any store admin or superadmin.

![The Income Statement](screenshots/admin-accounting-reports-income-statement.png)

**Purpose:** shows whether the store made a profit over a period.

**What you see, from top to bottom:**

- **Operating revenue:** sales revenue, sales returns, discounts and coupons, and shipping income.
- **Cost of goods sold (COGS):** the cost of the goods sold.
- **Gross profit:** operating revenue minus COGS.
- **Operating expenses:** salaries, rent, utilities, marketing and other running costs.
- **Operating profit:** gross profit minus operating expenses.
- **Other revenue**, **Depreciation**, **Interest expense** and **Tax expense**.
- **Net profit:** the bottom line.

**How to run it:** Set **From** and **To**. The page opens on the current month. Use the **This month**, **Last month** or **This year** buttons for quick ranges. Select **Apply**. An empty date is treated as open-ended.

**How to read it:** Each section lists the accounts that have a balance in the period, with a total. Net profit is the most useful number for a quick check, but gross profit tells you whether your pricing and product costs are right.

> **Note:** Small rounding on sales can move a figure from one section to another, for example into Other revenue or into an operating expense.

### Balance sheet

**Where:** Sidebar, **Store > Accounting**, then the **Balance Sheet** tab. URL: `/admin/accounting/reports/balance-sheet`. **Who:** Any store admin or superadmin.

![The Balance Sheet](screenshots/admin-accounting-reports-balance-sheet.png)

**Purpose:** shows what the business owns, what it owes and the owner's share, on one date.

**What you see:**

- A **Balanced** badge when assets equal liabilities plus equity, and a warning if they do not.
- **Assets:** current assets (such as cash and receivables), fixed assets (such as equipment and vehicles), and **Total Assets**.
- **Liabilities:** current and long-term liabilities, and **Total Liabilities**.
- **Equity:** the owner's capital, plus two lines calculated from profit: **Laba tahun berjalan** (profit so far this year, in Indonesian) and **Laba ditahan** (profit kept from earlier years). Then **Total Equity**.
- **Total Liabilities and Equity** at the bottom.

**How to run it:** Set the **As of** date. It defaults to today. Select **Apply**, or use **Today** to return to today's date.

**How to read it:** The two totals at the bottom must match. If they do not, a journal somewhere is out of balance. Check the Journals list for the unbalanced warning.

> **Note:** You do not need to close the year to see profit in equity. The balance sheet calculates it from the income statement.

### Cash flow

**Where:** Sidebar, **Store > Accounting**, then the **Cash Flow** tab. URL: `/admin/accounting/reports/cash-flow`. **Who:** Any store admin or superadmin.

![The Cash Flow report](screenshots/admin-accounting-reports-cash-flow.png)

**Purpose:** shows how much cash came in and went out, and why, over a period.

**What you see:**

- **Opening cash:** the cash balance at the start of the period.
- Rows for **Operating**, **Investing** and **Financing**, each with **Inflow**, **Outflow** and **Net**.
- **Net increase (decrease) in cash** and **Closing cash**.
- A **Cash transactions** table listing every journal that changed cash in the period, with the date, journal number, description, cash flow category and net amount. Moves between two cash accounts (for example, from QRIS to the bank) cancel out and are not listed.

**How to run it:** Set **From** and **To**, then select **Apply**. The page opens on the current month. Leave **From** blank to start from zero opening cash.

**How to read it:** Cash accounts are those marked as cash or bank accounts (by default, 1100 Kas, 1110 Bank and 1112 Saldo Payment Gateway). The closing cash should match the cash balance on the Overview.

> **Note:** A manual journal's category decides where its cash goes in this report. If owner investment shows under Operating, go back to the journal and change the category to Financing (for accounting changes, check with your accountant first).

### General ledger

**Where:** Sidebar, **Store > Accounting**, then the **Ledger** tab. URL: `/admin/accounting/reports/ledger`. **Who:** Any store admin or superadmin.

![The General Ledger page](screenshots/admin-accounting-reports-ledger.png)

**Purpose:** shows every movement on one account, with a running balance. Use it to trace where a figure came from.

**What you see:** A header with the account's code, name and period. An opening balance, then a table of every movement with **Date**, **Journal no.**, **Description**, **Kind**, **Memo**, **Debit**, **Credit** and **Running balance**. The closing balance is at the bottom.

**How to run it:** Choose an **Account** from the dropdown (this is required), set **From** and **To**, and select **Apply**. The page opens on the current month. You can also use **This month**, **Last month** or **This year**. Nothing loads until you choose an account.

**Shortcuts:** On the Chart of Accounts page, use **View ledger** on an account. On the Trial Balance, select an account's name. Both open the ledger for that account with the same dates.

### Trial balance

**Where:** Sidebar, **Store > Accounting**, then the **Trial Balance** tab. URL: `/admin/accounting/reports/trial-balance`. **Who:** Any store admin or superadmin.

![The Trial Balance](screenshots/admin-accounting-reports-trial-balance.png)

**Purpose:** a checklist that the books balance. It lists every account that moved in the period, with its totals.

**What you see:**

- A **Balanced** badge when the total debits equal the total credits, and the balance columns agree.
- Columns: **Code**, **Name** (links to the ledger for that account), **Movement** (**Debit** and **Credit** in the period) and **Balance** (**Debit** and **Credit** at the end of the period).
- Accounts with no movement in the period are left out.

**How to run it:** Set **From** and **To**. **From** is optional; leave it blank to include everything from the beginning. **To** defaults to today.

**How to read it:** If the badge says **Balanced**, the books are internally consistent. If it does not, do not close the period until you find the unbalanced journal.

---

## Month-end checklist

Use this list at the end of each month. Do it in this order.

1. **Sync from orders.** On the Overview, select **Sync from orders**. Note the number of journals posted and skipped.
2. **Check for unbalanced journals.** The Overview must not show the unbalanced warning.
3. **Check product costs.** Open **Product Costs** and look for dashes in the Margin column for products that sold this month. Enter any missing costs and select **Save changes**.
4. **Post manual journals.** Enter this month's manual items: bills, bank fees, owner investment or drawings, and loan payments. Choose the correct cash flow category for each one.
5. **Review voided journals.** On the Journals list, filter by the month and check any Voided items. Make sure each has a clear reason.
6. **Check the cash settings.** Open **Settings**. Confirm that the cash account for each payment method is correct and that auto-posting is on.
7. **Run the Trial Balance.** Set **From** and **To** to the month. The badge must read **Balanced**.
8. **Check the Income Statement.** Review revenue, COGS and gross profit. A low gross profit can mean missing product costs.
9. **Check the Balance Sheet.** Set the date to the last day of the month. It must read **Balanced**.
10. **Reconcile cash.** Compare the **Closing cash** on the Cash Flow report with your bank and payment gateway statements.
11. **Print or save the reports.** Use **Print** on each statement and keep a copy for your accountant.

> **Caution:** The store has no period lock. Anyone with admin access can post a journal dated in a closed month. Agree with your accountant on a cut-off date, and do not post to earlier months once the reports have been shared.

---

## Common questions

**Why won't my new journal post?**
The **Post journal** button stays disabled until the totals match. Look at the badge at the bottom of the journal lines. If it reads **Difference** with an amount, adjust the debit or credit until it reads **Balanced**. Also check that every line has an account and an amount, and that each line has only a debit or only a credit.

**Why does the Balance Sheet say it is not balanced?**
Some journal is out of balance, or a figure has been changed outside the normal posting. Open the Trial Balance for the same date. It shows which accounts are off. Then check the Journals list for the unbalanced warning and fix or void the journal responsible.

**I entered the wrong amount on a journal. How do I fix it?**
Void the journal with a clear reason, then post a new journal with the correct figures. You cannot edit a posted journal. Voided journals stay in the list.

**Why is my gross profit higher than I expect?**
A product with no cost is treated as zero cost, so its sales add their full value to gross profit. Open **Product Costs**, find products with a dash in the Margin column, and enter their costs. The report updates for new sales only, so past sales that used zero cost will stay as they are.

**Why did a sale appear on a different date from when the customer paid?**
Sales are dated by Jakarta time at the moment the order was marked paid. A payment near midnight can fall on the next calendar day in the books.

**Why does Save fail on Settings?**
One of the chosen cash accounts is no longer a cash account, or has been deactivated. Open **Chart of Accounts**, check the account's cash switch and active status, then try saving again.
