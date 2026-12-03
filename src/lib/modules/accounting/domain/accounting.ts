// Client-safe domain types and constants. Pure: no framework, database or server imports.

export const ACCOUNT_TYPES = ['asset', 'liability', 'equity', 'revenue', 'expense'] as const;
export type AccountType = (typeof ACCOUNT_TYPES)[number];

export const ACCOUNT_SUBTYPES_BY_TYPE = {
	asset: ['current_asset', 'fixed_asset'],
	liability: ['current_liability', 'long_term_liability'],
	equity: ['equity'],
	revenue: ['operating_revenue', 'other_revenue'],
	expense: ['cogs', 'operating_expense', 'depreciation', 'interest', 'tax']
} as const satisfies Record<AccountType, readonly string[]>;

export type AccountSubtype = (typeof ACCOUNT_SUBTYPES_BY_TYPE)[AccountType][number];

export const NORMAL_BALANCES = ['debit', 'credit'] as const;
export type NormalBalance = (typeof NORMAL_BALANCES)[number];

/** Debit-nature accounts (assets, expenses) show debit minus credit; the others credit minus debit. */
export const DEFAULT_NORMAL_BALANCE: Record<AccountType, NormalBalance> = {
	asset: 'debit',
	liability: 'credit',
	equity: 'credit',
	revenue: 'credit',
	expense: 'debit'
};

export const JOURNAL_CATEGORIES = ['operating', 'investing', 'financing'] as const;
export type JournalCategory = (typeof JOURNAL_CATEGORIES)[number];

export const JOURNAL_KINDS = [
	'manual',
	'sale',
	'sale_reversal',
	'order_refund',
	'return_refund',
	'opening_balance',
	'void'
] as const;
export type JournalKind = (typeof JOURNAL_KINDS)[number];

export const JOURNAL_SOURCE_TYPES = ['order', 'return'] as const;
export type JournalSourceType = (typeof JOURNAL_SOURCE_TYPES)[number];

export const JOURNAL_SOURCE_EVENTS = ['paid', 'cancelled', 'refunded', 'return_refunded'] as const;
export type JournalSourceEvent = (typeof JOURNAL_SOURCE_EVENTS)[number];

export const CASH_PROVIDERS = ['manual', 'qris', 'ipaymu'] as const;

/** Keys of the `accounting_settings` table. */
export const SETTING_KEYS = {
	cashManual: 'cash_account.manual',
	cashQris: 'cash_account.qris',
	cashIpaymu: 'cash_account.ipaymu',
	cashDefault: 'cash_account.default',
	autoPost: 'auto_post'
} as const;

export const DEFAULT_SETTINGS: Record<string, string> = {
	[SETTING_KEYS.cashManual]: '1110',
	[SETTING_KEYS.cashQris]: '1110',
	[SETTING_KEYS.cashIpaymu]: '1112',
	[SETTING_KEYS.cashDefault]: '1110',
	[SETTING_KEYS.autoPost]: 'true'
};

export interface AccountingSettings {
	readonly cashAccountManual: string;
	readonly cashAccountQris: string;
	readonly cashAccountIpaymu: string;
	readonly cashAccountDefault: string;
	readonly autoPost: boolean;
}

export type AccountingSettingsInput = Partial<AccountingSettings>;

export interface Account {
	readonly id: string;
	readonly code: string;
	readonly name: string;
	readonly type: AccountType;
	readonly subtype: AccountSubtype;
	readonly normalBalance: NormalBalance;
	readonly isCash: boolean;
	readonly isSystem: boolean;
	readonly active: boolean;
	readonly createdAt: Date;
	readonly updatedAt: Date;
}

/** Account with its balance as of a date, signed by its normal balance. */
export interface AccountWithBalance extends Account {
	readonly balance: number;
}

export interface AccountCreateInput {
	readonly code: string;
	readonly name: string;
	readonly type: AccountType;
	readonly subtype: AccountSubtype;
	readonly normalBalance?: NormalBalance | undefined;
	readonly isCash?: boolean | undefined;
}

export interface AccountUpdateInput {
	readonly name?: string | undefined;
	readonly subtype?: AccountSubtype | undefined;
	readonly active?: boolean | undefined;
	readonly isCash?: boolean | undefined;
}

export interface Journal {
	readonly id: string;
	readonly number: string;
	readonly entryDate: string;
	readonly description: string;
	readonly category: JournalCategory;
	readonly kind: JournalKind;
	readonly sourceType: JournalSourceType | null;
	readonly sourceId: string | null;
	readonly sourceEvent: JournalSourceEvent | null;
	readonly reversesJournalId: string | null;
	readonly voidedByJournalId: string | null;
	readonly counterparty: string | null;
	readonly memoJson: string | null;
	readonly createdBy: string | null;
	readonly createdAt: Date;
}

export interface JournalLine {
	readonly id: string;
	readonly journalId: string;
	readonly accountId: string;
	readonly debit: number;
	readonly credit: number;
	readonly memo: string | null;
	readonly lineNo: number;
}

export interface JournalLineDetail extends JournalLine {
	readonly accountCode: string;
	readonly accountName: string;
}

export interface JournalDetail extends Journal {
	readonly lines: JournalLineDetail[];
	readonly totalDebit: number;
	readonly totalCredit: number;
}

export interface JournalListItem extends Journal {
	/** Sum of the debit side, which equals the credit side for every stored journal. */
	readonly amount: number;
}

export interface JournalListQuery {
	readonly page: number;
	readonly pageSize: number;
	readonly from?: string | undefined;
	readonly to?: string | undefined;
	readonly kind?: JournalKind | undefined;
	readonly q?: string | undefined;
}

export interface ManualJournalLineInput {
	readonly accountId: string;
	readonly debit: number;
	readonly credit: number;
	readonly memo?: string | null | undefined;
}

export interface ManualJournalInput {
	readonly entryDate: string;
	readonly description: string;
	readonly category?: JournalCategory | undefined;
	readonly counterparty?: string | null | undefined;
	readonly lines: readonly ManualJournalLineInput[];
}

export interface AccountingPage<T> {
	readonly data: T[];
	readonly page: number;
	readonly pageSize: number;
	readonly total: number;
}

export interface VariantCost {
	readonly variantId: string;
	readonly sku: string;
	readonly name: string;
	readonly productName: string;
	readonly price: number;
	readonly status: string;
	/** Unit cost (HPP). `null` when no cost has been entered; posting treats that as 0. */
	readonly cost: number | null;
	readonly costUpdatedAt: Date | null;
}

export interface VariantCostQuery {
	readonly page: number;
	readonly pageSize: number;
	readonly q?: string | undefined;
}

export interface VariantCostUpdate {
	readonly variantId: string;
	readonly cost: number;
}

export interface AccountingSyncResult {
	readonly posted: number;
	readonly skipped: number;
}

export type PostingOutcome = 'posted' | 'exists' | 'skipped';

// ---------------------------------------------------------------------------
// Ports: data the accounting module does not own.
// ---------------------------------------------------------------------------

export interface AccountingOrderItem {
	readonly variantId: string | null;
	readonly quantity: number;
	readonly name: string;
}

/** Order facts the posting rules need. Built by the runtime from the orders module. */
export interface AccountingOrderSnapshot {
	readonly orderId: string;
	readonly orderNumber: string;
	readonly status: string;
	/** Provider of the payment that brought money in (`manual`, `qris`, `ipaymu`, ...). */
	readonly paymentProvider: string;
	readonly subtotal: number;
	readonly discount: number;
	readonly shipping: number;
	readonly tax: number;
	readonly grandTotal: number;
	/** Earliest time money was received; `null` when the order was never paid. */
	readonly paidAt: Date | null;
	readonly placedAt: Date;
	readonly items: readonly AccountingOrderItem[];
}

export interface AccountingOrderSource {
	getOrder(orderId: string): Promise<AccountingOrderSnapshot | null>;
	listOrderIds(page: number, pageSize: number): Promise<{ ids: string[]; total: number }>;
}

export interface AccountingReturnRef {
	readonly returnId: string;
	readonly orderId: string;
	readonly status: string;
	readonly refundAmount: number | null;
	readonly resolution: string | null;
}

export interface AccountingReturnSource {
	listReturns(
		page: number,
		pageSize: number
	): Promise<{ data: AccountingReturnRef[]; total: number }>;
}

export interface CatalogVariantRef {
	readonly variantId: string;
	readonly sku: string;
	readonly name: string;
	readonly productName: string;
	readonly price: number;
	readonly status: string;
}

/** Read-only port over catalog variants, used by the variant cost page. */
export interface CatalogVariantReader {
	listVariants(): Promise<CatalogVariantRef[]>;
}

// ---------------------------------------------------------------------------
// Repository records and interface (implemented per database provider).
// ---------------------------------------------------------------------------

export interface AccountRecord {
	readonly id: string;
	readonly code: string;
	readonly name: string;
	readonly type: AccountType;
	readonly subtype: AccountSubtype;
	readonly normalBalance: NormalBalance;
	readonly isCash: boolean;
	readonly isSystem: boolean;
	readonly active: boolean;
	readonly createdAt: Date;
	readonly updatedAt: Date;
}

export type JournalRecord = Journal;

export interface NewJournalLine {
	readonly id: string;
	readonly accountId: string;
	readonly debit: number;
	readonly credit: number;
	readonly memo: string | null;
	readonly lineNo: number;
}

export interface NewJournal {
	readonly id: string;
	readonly entryDate: string;
	readonly description: string;
	readonly category: JournalCategory;
	readonly kind: JournalKind;
	readonly sourceType: JournalSourceType | null;
	readonly sourceId: string | null;
	readonly sourceEvent: JournalSourceEvent | null;
	readonly reversesJournalId: string | null;
	readonly counterparty: string | null;
	readonly memoJson: string | null;
	readonly createdBy: string | null;
	readonly createdAt: Date;
	readonly lines: readonly NewJournalLine[];
}

export interface AccountSums {
	readonly accountId: string;
	readonly debit: number;
	readonly credit: number;
}

/** Inclusive date bounds on `entryDate` (`from`, `to`) plus an exclusive upper bound (`before`). */
export interface LineFilter {
	readonly accountIds?: readonly string[] | undefined;
	readonly from?: string | undefined;
	readonly to?: string | undefined;
	readonly before?: string | undefined;
}

export interface LedgerLineRecord {
	readonly entryDate: string;
	readonly journalId: string;
	readonly journalNumber: string;
	readonly description: string;
	readonly kind: JournalKind;
	readonly memo: string | null;
	readonly debit: number;
	readonly credit: number;
	readonly lineNo: number;
}

export interface CashLineRecord {
	readonly journalId: string;
	readonly journalNumber: string;
	readonly entryDate: string;
	readonly description: string;
	readonly category: JournalCategory;
	readonly accountId: string;
	readonly debit: number;
	readonly credit: number;
}

export interface AccountingRepository {
	listAccounts(): Promise<AccountRecord[]>;
	findAccount(id: string): Promise<AccountRecord | null>;
	findAccountByCode(code: string): Promise<AccountRecord | null>;
	/** Inserts unless the code already exists (idempotent seed). */
	insertAccountIfAbsent(account: AccountRecord): Promise<void>;
	updateAccount(
		id: string,
		patch: Partial<Pick<AccountRecord, 'name' | 'subtype' | 'active' | 'isCash' | 'updatedAt'>>
	): Promise<void>;
	insertAccount(account: AccountRecord): Promise<void>;

	listSettings(): Promise<Record<string, string>>;
	insertSettingIfAbsent(key: string, value: string): Promise<void>;
	upsertSetting(key: string, value: string): Promise<void>;

	getVariantCosts(
		variantIds: readonly string[]
	): Promise<Map<string, { cost: number; updatedAt: Date }>>;
	upsertVariantCosts(
		rows: Array<{ variantId: string; cost: number; updatedAt: Date }>
	): Promise<void>;

	findJournal(id: string): Promise<JournalRecord | null>;
	findJournalBySource(
		sourceType: JournalSourceType,
		sourceId: string,
		sourceEvent: JournalSourceEvent
	): Promise<JournalRecord | null>;
	listJournalLines(journalId: string): Promise<JournalLine[]>;
	/**
	 * Atomically: allocates the next number for the entry's month, inserts the journal and its
	 * lines, and (when `voidsJournalId` is given) stamps the original as voided. Throws
	 * JournalConflictError when the source key already exists, the original is already voided,
	 * or a second non-voided opening balance would be created.
	 */
	postJournal(journal: NewJournal, options?: { voidsJournalId?: string }): Promise<JournalRecord>;
	listJournals(
		filter: {
			from?: string | undefined;
			to?: string | undefined;
			kind?: JournalKind | undefined;
			q?: string | undefined;
		},
		page: { page: number; pageSize: number }
	): Promise<{ data: JournalRecord[]; total: number; amounts: Map<string, number> }>;

	sumLines(filter: LineFilter): Promise<AccountSums[]>;
	ledgerLines(
		accountId: string,
		filter: { from?: string | undefined; to?: string | undefined }
	): Promise<LedgerLineRecord[]>;
	cashLines(filter: {
		from?: string | undefined;
		to?: string | undefined;
	}): Promise<CashLineRecord[]>;
	countJournals(filter: { from?: string | undefined; to?: string | undefined }): Promise<number>;
	countUnbalancedJournals(): Promise<number>;
}

/** Thrown by the repository for uniqueness and single-row rules; services map it to a conflict. */
export class JournalConflictError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'JournalConflictError';
	}
}

// ---------------------------------------------------------------------------
// Report results (client-safe DTOs).
// ---------------------------------------------------------------------------

export interface DateRangeFilter {
	readonly from?: string | undefined;
	readonly to?: string | undefined;
}

export interface ReportAccount {
	readonly id: string;
	readonly code: string;
	readonly name: string;
	readonly type: AccountType;
	readonly subtype: AccountSubtype;
	readonly isCash: boolean;
}

export interface AccountMovement {
	readonly debit: number;
	readonly credit: number;
}

export type MovementMap = ReadonlyMap<string, AccountMovement>;

/** Balance in the account's normal sign: debit minus credit for assets and expenses, otherwise credit minus debit. */

export interface TrialBalanceRow {
	readonly accountId: string;
	readonly code: string;
	readonly name: string;
	readonly type: AccountType;
	readonly debit: number;
	readonly credit: number;
	readonly balanceDebit: number;
	readonly balanceCredit: number;
}

export interface TrialBalanceReport {
	readonly from: string | null;
	readonly to: string | null;
	readonly rows: TrialBalanceRow[];
	readonly totals: {
		readonly debit: number;
		readonly credit: number;
		readonly balanceDebit: number;
		readonly balanceCredit: number;
		readonly balanced: boolean;
	};
}

/** Accounts with any movement, with their movements and the net balance split into debit and credit columns. */

export interface LedgerRow {
	readonly entryDate: string;
	readonly journalId: string;
	readonly journalNumber: string;
	readonly description: string;
	readonly kind: JournalKind;
	readonly memo: string | null;
	readonly debit: number;
	readonly credit: number;
	readonly running: number;
}

/** Walks the account's lines in order and attaches the running balance in the account's normal sign. */

export interface StatementLine {
	/** `null` for computed lines that have no account (for example retained earnings). */
	readonly accountId: string | null;
	readonly code: string;
	readonly name: string;
	readonly amount: number;
}

export interface StatementSection {
	readonly lines: StatementLine[];
	readonly total: number;
}

export interface IncomeStatementReport {
	readonly from: string | null;
	readonly to: string | null;
	readonly revenue: StatementSection;
	readonly cogs: StatementSection;
	readonly grossProfit: number;
	readonly operatingExpenses: StatementSection;
	readonly operatingProfit: number;
	readonly otherRevenue: StatementSection;
	readonly depreciation: StatementSection;
	readonly interest: StatementSection;
	readonly tax: StatementSection;
	readonly netProfit: number;
}

export interface BalanceSheetReport {
	readonly asOf: string;
	readonly currentAssets: StatementSection;
	readonly fixedAssets: StatementSection;
	readonly totalAssets: number;
	readonly currentLiabilities: StatementSection;
	readonly longTermLiabilities: StatementSection;
	readonly totalLiabilities: number;
	/** Equity accounts followed by the computed "Laba tahun berjalan" and "Laba ditahan" lines. */
	readonly equity: StatementSection;
	readonly totalEquity: number;
	readonly totalLiabilitiesAndEquity: number;
	readonly balanced: boolean;
}

/**
 * `profitYear` is net profit from 1 January to the as-of date; `profitToDate` is net profit of
 * all time up to the as-of date. Retained earnings are whatever profit is not this year's.
 */

export interface CashFlowBucket {
	/** Sum of journals that brought cash in (positive). */
	readonly inflow: number;
	/** Sum of journals that took cash out (negative). */
	readonly outflow: number;
	readonly net: number;
}

export interface CashFlowRow {
	readonly journalId: string;
	readonly journalNumber: string;
	readonly entryDate: string;
	readonly description: string;
	readonly category: JournalCategory;
	readonly net: number;
}

export interface CashFlowReport {
	readonly from: string | null;
	readonly to: string | null;
	readonly openingCash: number;
	readonly buckets: Record<JournalCategory, CashFlowBucket>;
	readonly netChange: number;
	readonly closingCash: number;
	readonly rows: CashFlowRow[];
}

/**
 * Direct method: each journal's cash effect is the sum of debit minus credit on its cash
 * accounts, bucketed by the journal's category. Journals that do not move cash are left out.
 */

export interface LedgerReport {
	readonly account: Account;
	readonly from: string | null;
	readonly to: string | null;
	/** Balance before `from` in the account's normal sign (zero when no `from`). */
	readonly opening: number;
	readonly rows: LedgerRow[];
	readonly closing: number;
}

export interface AccountingSummary {
	readonly from: string | null;
	readonly to: string | null;
	readonly asOf: string;
	readonly revenue: number;
	readonly netProfit: number;
	readonly cashBalance: number;
	/** Balance of account 1120 (Piutang Usaha). */
	readonly receivables: number;
	/** Balance of account 1130 (Persediaan Barang). */
	readonly inventory: number;
	readonly journalCount: number;
	readonly unbalancedJournalCount: number;
}

// ---------------------------------------------------------------------------
// Small pure helpers shared by application code and the repositories.
// ---------------------------------------------------------------------------

/** Calendar date in Asia/Jakarta as `YYYY-MM-DD`. */
export function jakartaDate(date: Date): string {
	return new Intl.DateTimeFormat('en-CA', {
		timeZone: 'Asia/Jakarta',
		year: 'numeric',
		month: '2-digit',
		day: '2-digit'
	}).format(date);
}

const ENTRY_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function isEntryDate(value: string): boolean {
	if (!ENTRY_DATE.test(value)) return false;
	const parsed = new Date(`${value}T00:00:00Z`);
	return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function isAccountCode(value: string): boolean {
	return /^\d{3,6}$/.test(value);
}

/** `YYYYMM` of an entry date, the period its journal number sequence runs in. */
export function journalPeriod(entryDate: string): string {
	return `${entryDate.slice(0, 4)}${entryDate.slice(5, 7)}`;
}

export function journalNumber(period: string, sequence: number): string {
	return `JRN-${period}-${String(sequence).padStart(4, '0')}`;
}
