import { SETTING_KEYS, type AccountingOrderSnapshot } from '../domain/accounting.ts';

// Pure posting rules: turn order and return facts into balanced journal lines. No I/O.

/** Chart of accounts codes the automatic rules post to. */
export const POSTING_ACCOUNTS = {
	/** Pendapatan Penjualan */
	sales: '4100',
	/** Potongan Penjualan (Diskon/Kupon), contra revenue */
	discount: '4160',
	/** Retur Penjualan, contra revenue used for refunds */
	salesReturn: '4150',
	/** Pendapatan Ongkos Kirim */
	shippingIncome: '4210',
	/** Hutang PPN */
	outputVat: '2111',
	/** Persediaan Barang */
	inventory: '1130',
	/** Harga Pokok Penjualan */
	cogs: '5100',
	/** Pendapatan Lain-lain: rounding gain */
	roundingGain: '4300',
	/** Beban Lainnya: rounding loss */
	roundingLoss: '6180',
	/** Pendapatan Diterima Dimuka: gift card liability */
	giftCardLiability: '2130'
} as const;

export const ROUNDING_MEMO = 'selisih pembulatan';

export interface PostingLine {
	readonly accountCode: string;
	readonly debit: number;
	readonly credit: number;
	readonly memo: string | null;
}

export interface BalanceCheckLine {
	readonly debit: number;
	readonly credit: number;
}

function assertMoney(value: number, label: string): void {
	if (!Number.isSafeInteger(value) || value < 0) {
		throw new RangeError(`${label} must be a non-negative integer`);
	}
}

function debitLine(accountCode: string, amount: number, memo: string | null): PostingLine[] {
	return amount > 0 ? [{ accountCode, debit: amount, credit: 0, memo }] : [];
}

function creditLine(accountCode: string, amount: number, memo: string | null): PostingLine[] {
	return amount > 0 ? [{ accountCode, debit: 0, credit: amount, memo }] : [];
}

/**
 * Closes a rounding gap between the two sides. More debit than credit is booked as income
 * (4300); more credit than debit as an expense (6180).
 */
function roundingPlug(debitTotal: number, creditTotal: number): PostingLine[] {
	const gap = debitTotal - creditTotal;
	if (gap > 0) return creditLine(POSTING_ACCOUNTS.roundingGain, gap, ROUNDING_MEMO);
	if (gap < 0) return debitLine(POSTING_ACCOUNTS.roundingLoss, -gap, ROUNDING_MEMO);
	return [];
}

function sumDebit(lines: readonly PostingLine[]): number {
	return lines.reduce((total, line) => total + line.debit, 0);
}

function sumCredit(lines: readonly PostingLine[]): number {
	return lines.reduce((total, line) => total + line.credit, 0);
}

/**
 * Sale journal for a paid order:
 * Dr cash = grand total, Dr 4160 = discount, Cr 4100 = subtotal, Cr 4210 = shipping, Cr 2111 = tax,
 * plus rounding plug, and Dr 5100 / Cr 1130 for the cost of goods (quantity x unit cost).
 * The cash line comes first so the sale's cash account can be read back from line 1.
 */
export function buildSaleLines(
	order: Pick<
		AccountingOrderSnapshot,
		'subtotal' | 'discount' | 'shipping' | 'tax' | 'grandTotal' | 'items'
	>,
	cashCode: string,
	unitCost: (variantId: string) => number
): PostingLine[] {
	assertMoney(order.subtotal, 'subtotal');
	assertMoney(order.discount, 'discount');
	assertMoney(order.shipping, 'shipping');
	assertMoney(order.tax, 'tax');
	assertMoney(order.grandTotal, 'grandTotal');

	const cogs = order.items.reduce((total, item) => {
		const cost = item.variantId ? unitCost(item.variantId) : 0;
		return total + item.quantity * cost;
	}, 0);
	assertMoney(cogs, 'cogs');

	const debits: PostingLine[] = [
		...debitLine(cashCode, order.grandTotal, 'Penerimaan pesanan'),
		...debitLine(POSTING_ACCOUNTS.discount, order.discount, 'Diskon penjualan')
	];
	const credits: PostingLine[] = [
		...creditLine(POSTING_ACCOUNTS.sales, order.subtotal, 'Pendapatan penjualan'),
		...creditLine(POSTING_ACCOUNTS.shippingIncome, order.shipping, 'Ongkos kirim'),
		...creditLine(POSTING_ACCOUNTS.outputVat, order.tax, 'PPN keluaran')
	];
	const plug = roundingPlug(sumDebit(debits), sumCredit(credits));
	const sale = [...debits, ...credits, ...plug];

	const cost = [
		...debitLine(POSTING_ACCOUNTS.cogs, cogs, 'HPP'),
		...creditLine(POSTING_ACCOUNTS.inventory, cogs, 'Persediaan keluar')
	];
	return [...sale, ...cost];
}

/**
 * Refund of a delivered order (status -> refunded): Dr 4150 = subtotal - discount, Dr 4210 = shipping,
 * Dr 2111 = tax, Cr cash = grand total, plus rounding plug. COGS is not reversed; the goods stay
 * with the buyer.
 */
export function buildOrderRefundLines(
	order: Pick<AccountingOrderSnapshot, 'subtotal' | 'discount' | 'shipping' | 'tax' | 'grandTotal'>,
	cashCode: string
): PostingLine[] {
	const net = order.subtotal - order.discount;
	assertMoney(net, 'subtotal minus discount');

	const debits: PostingLine[] = [
		...debitLine(POSTING_ACCOUNTS.salesReturn, net, 'Retur penjualan'),
		...debitLine(POSTING_ACCOUNTS.shippingIncome, order.shipping, 'Ongkos kirim dikembalikan'),
		...debitLine(POSTING_ACCOUNTS.outputVat, order.tax, 'PPN dikembalikan')
	];
	const credits = creditLine(cashCode, order.grandTotal, 'Pengembalian dana');
	const plug = roundingPlug(sumDebit(debits), sumCredit(credits));
	return [...debits, ...credits, ...plug];
}

/**
 * Return refund: Dr 4150 = refund amount, Cr = gift card liability (2130) for gift-card
 * resolutions, otherwise the cash account the sale was received into.
 */
export function buildReturnRefundLines(amount: number, creditCode: string): PostingLine[] {
	assertMoney(amount, 'refundAmount');
	if (amount === 0) return [];
	return [
		{ accountCode: POSTING_ACCOUNTS.salesReturn, debit: amount, credit: 0, memo: 'Retur barang' },
		{ accountCode: creditCode, debit: 0, credit: amount, memo: 'Pengembalian dana retur' }
	];
}

/** Exact mirror of a journal's lines: every debit becomes a credit and the reverse. */
export function mirrorLines<T extends { debit: number; credit: number }>(lines: readonly T[]): T[] {
	return lines.map((line) => ({ ...line, debit: line.credit, credit: line.debit }));
}

/** Cash account for a payment provider, falling back to the default cash account. */
export function resolveCashCode(settings: Record<string, string>, provider: string | null): string {
	const key =
		provider === null
			? null
			: provider === 'manual'
				? SETTING_KEYS.cashManual
				: provider === 'qris'
					? SETTING_KEYS.cashQris
					: provider === 'ipaymu'
						? SETTING_KEYS.cashIpaymu
						: null;
	const configured = key ? settings[key] : undefined;
	return configured ?? settings[SETTING_KEYS.cashDefault] ?? '1110';
}

/**
 * Checks a journal before it is stored: at least two lines, each line carries exactly one
 * positive side, and total debit equals total credit (and is greater than zero).
 * Returns the problems found; an empty array means the journal may be posted.
 */
export function checkBalancedLines(lines: readonly BalanceCheckLine[]): string[] {
	const problems: string[] = [];
	if (lines.length < 2) problems.push('A journal needs at least two lines');

	lines.forEach((line, index) => {
		const position = index + 1;
		if (!Number.isSafeInteger(line.debit) || !Number.isSafeInteger(line.credit)) {
			problems.push(`Line ${position} amounts must be whole numbers`);
			return;
		}
		if (line.debit < 0 || line.credit < 0) {
			problems.push(`Line ${position} amounts cannot be negative`);
			return;
		}
		if (line.debit > 0 === line.credit > 0) {
			problems.push(`Line ${position} needs exactly one of debit or credit`);
		}
	});

	const debit = lines.reduce((total, line) => total + line.debit, 0);
	const credit = lines.reduce((total, line) => total + line.credit, 0);
	if (debit !== credit) problems.push(`Debit ${debit} does not equal credit ${credit}`);
	if (debit === 0 && credit === 0) problems.push('A journal must move some money');

	return problems;
}
