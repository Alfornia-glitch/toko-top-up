// @vitest-environment node
import { describe, expect, test } from 'vitest';
import {
	buildOrderRefundLines,
	buildReturnRefundLines,
	buildSaleLines,
	checkBalancedLines,
	mirrorLines,
	resolveCashCode,
	type PostingLine
} from '#modules/accounting/application/posting.ts';
import {
	isEntryDate,
	jakartaDate,
	journalNumber,
	journalPeriod,
	type ReportAccount
} from '#modules/accounting/domain/accounting.ts';
import {
	buildBalanceSheet,
	buildIncomeStatement,
	buildTrialBalance,
	naturalBalance
} from '#modules/accounting/application/report-math.ts';

const order = {
	subtotal: 10000,
	discount: 1000,
	shipping: 2000,
	tax: 1100,
	grandTotal: 12100,
	items: [
		{ variantId: 'v1', quantity: 2, name: 'Widget' },
		{ variantId: 'v2', quantity: 1, name: 'Gadget' }
	]
};

function totals(lines: readonly PostingLine[]) {
	return {
		debit: lines.reduce((sum, line) => sum + line.debit, 0),
		credit: lines.reduce((sum, line) => sum + line.credit, 0)
	};
}

function amountOn(lines: readonly PostingLine[], code: string, side: 'debit' | 'credit') {
	return lines
		.filter((line) => line.accountCode === code)
		.reduce((sum, line) => sum + line[side], 0);
}

describe('sale posting', () => {
	test('discount, shipping, tax and COGS balance and map to the documented accounts', () => {
		// v1 has a unit cost of 1500 (x2 = 3000); v2 has no cost and counts as 0.
		const lines = buildSaleLines(order, '1110', (variantId) => (variantId === 'v1' ? 1500 : 0));

		expect(checkBalancedLines(lines)).toEqual([]);
		expect(totals(lines)).toEqual({ debit: 16100, credit: 16100 });
		expect(amountOn(lines, '1110', 'debit')).toBe(12100);
		expect(amountOn(lines, '4160', 'debit')).toBe(1000);
		expect(amountOn(lines, '4100', 'credit')).toBe(10000);
		expect(amountOn(lines, '4210', 'credit')).toBe(2000);
		expect(amountOn(lines, '2111', 'credit')).toBe(1100);
		expect(amountOn(lines, '5100', 'debit')).toBe(3000);
		expect(amountOn(lines, '1130', 'credit')).toBe(3000);
		// The cash line comes first so the sale's cash account can be read back from line 1.
		expect(lines[0]).toMatchObject({ accountCode: '1110', debit: 12100 });
	});

	test('no COGS lines when no variant has a cost', () => {
		const lines = buildSaleLines(order, '1110', () => 0);
		expect(lines.some((line) => line.accountCode === '5100')).toBe(false);
		expect(checkBalancedLines(lines)).toEqual([]);
	});

	test('a clamped grand total is closed to 6180 when it is below the sides', () => {
		const lines = buildSaleLines({ ...order, grandTotal: 12090 }, '1110', () => 0);
		expect(amountOn(lines, '6180', 'debit')).toBe(10);
		expect(checkBalancedLines(lines)).toEqual([]);
	});

	test('a grand total above the sides is closed to 4300', () => {
		const lines = buildSaleLines({ ...order, grandTotal: 12110 }, '1110', () => 0);
		expect(amountOn(lines, '4300', 'credit')).toBe(10);
		expect(checkBalancedLines(lines)).toEqual([]);
	});

	test('an order with nothing to post yields no lines', () => {
		const lines = buildSaleLines(
			{ subtotal: 0, discount: 0, shipping: 0, tax: 0, grandTotal: 0, items: [] },
			'1110',
			() => 0
		);
		expect(lines).toEqual([]);
	});
});

describe('reversals and refunds', () => {
	test('cancelling a paid order mirrors the sale exactly, including COGS', () => {
		const sale = buildSaleLines(order, '1110', () => 1500);
		const reversal = mirrorLines(sale);

		expect(reversal).toHaveLength(sale.length);
		reversal.forEach((line, index) => {
			expect(line.accountCode).toBe(sale[index]?.accountCode);
			expect(line.debit).toBe(sale[index]?.credit);
			expect(line.credit).toBe(sale[index]?.debit);
		});
		expect(checkBalancedLines(reversal)).toEqual([]);
		expect(totals(sale.concat(reversal))).toEqual({
			debit: totals(sale).debit * 2,
			credit: totals(sale).credit * 2
		});
	});

	test('a refund returns discounted subtotal, shipping and tax, credited to cash, and leaves COGS alone', () => {
		const lines = buildOrderRefundLines(order, '1110');

		expect(checkBalancedLines(lines)).toEqual([]);
		expect(amountOn(lines, '4150', 'debit')).toBe(9000);
		expect(amountOn(lines, '4210', 'debit')).toBe(2000);
		expect(amountOn(lines, '2111', 'debit')).toBe(1100);
		expect(amountOn(lines, '1110', 'credit')).toBe(12100);
		expect(lines.some((line) => line.accountCode === '5100' || line.accountCode === '1130')).toBe(
			false
		);
	});

	test('a return refunded to a gift card credits the deferred revenue liability (2130)', () => {
		const lines = buildReturnRefundLines(5000, '2130');
		expect(lines).toEqual([
			expect.objectContaining({ accountCode: '4150', debit: 5000, credit: 0 }),
			expect.objectContaining({ accountCode: '2130', debit: 0, credit: 5000 })
		]);
		expect(checkBalancedLines(lines)).toEqual([]);
	});

	test('a return refunded to the original payment credits the cash account', () => {
		const lines = buildReturnRefundLines(5000, '1110');
		expect(amountOn(lines, '1110', 'credit')).toBe(5000);
		expect(checkBalancedLines(lines)).toEqual([]);
	});

	test('a zero refund posts nothing', () => {
		expect(buildReturnRefundLines(0, '1110')).toEqual([]);
	});
});

describe('manual journal balance rules', () => {
	test('an unbalanced manual journal is rejected', () => {
		const problems = checkBalancedLines([
			{ debit: 100, credit: 0 },
			{ debit: 0, credit: 90 }
		]);
		expect(problems).toContain('Debit 100 does not equal credit 90');
	});

	test('a line with both sides, or with neither, is rejected', () => {
		expect(
			checkBalancedLines([
				{ debit: 50, credit: 50 },
				{ debit: 0, credit: 0 }
			])
		).toEqual(
			expect.arrayContaining([
				'Line 1 needs exactly one of debit or credit',
				'Line 2 needs exactly one of debit or credit'
			])
		);
	});

	test('a single line cannot be posted', () => {
		expect(checkBalancedLines([{ debit: 10, credit: 0 }])).toContain(
			'A journal needs at least two lines'
		);
	});

	test('a balanced journal passes', () => {
		expect(
			checkBalancedLines([
				{ debit: 75, credit: 0 },
				{ debit: 0, credit: 75 }
			])
		).toEqual([]);
	});
});

describe('helpers', () => {
	test('cash account is chosen per provider, with the default as fallback', () => {
		const settings = {
			'cash_account.manual': '1110',
			'cash_account.ipaymu': '1112',
			'cash_account.default': '1110'
		};
		expect(resolveCashCode(settings, 'ipaymu')).toBe('1112');
		expect(resolveCashCode(settings, 'manual')).toBe('1110');
		expect(resolveCashCode(settings, 'unknown-gateway')).toBe('1110');
		expect(resolveCashCode(settings, null)).toBe('1110');
	});

	test('entry dates are read in Asia/Jakarta, so late UTC evening belongs to the next day', () => {
		expect(jakartaDate(new Date('2026-01-01T17:30:00Z'))).toBe('2026-01-02');
		expect(jakartaDate(new Date('2026-01-01T16:59:00Z'))).toBe('2026-01-01');
	});

	test('journal numbers use the entry month and a per-month sequence', () => {
		expect(journalPeriod('2026-03-14')).toBe('202603');
		expect(journalNumber('202603', 7)).toBe('JRN-202603-0007');
		expect(isEntryDate('2026-02-30')).toBe(false);
		expect(isEntryDate('2026-02-28')).toBe(true);
	});
});

describe('report math', () => {
	const accounts: ReportAccount[] = [
		{
			id: 'cash',
			code: '1110',
			name: 'Bank',
			type: 'asset',
			subtype: 'current_asset',
			isCash: true
		},
		{
			id: 'capital',
			code: '3100',
			name: 'Modal',
			type: 'equity',
			subtype: 'equity',
			isCash: false
		},
		{
			id: 'sales',
			code: '4100',
			name: 'Penjualan',
			type: 'revenue',
			subtype: 'operating_revenue',
			isCash: false
		},
		{
			id: 'discount',
			code: '4160',
			name: 'Potongan',
			type: 'revenue',
			subtype: 'operating_revenue',
			isCash: false
		},
		{ id: 'cogs', code: '5100', name: 'HPP', type: 'expense', subtype: 'cogs', isCash: false },
		{
			id: 'inventory',
			code: '1130',
			name: 'Persediaan',
			type: 'asset',
			subtype: 'current_asset',
			isCash: false
		}
	];
	// Capital of 10000 in; a sale of 3000 less 200 discount, received as 2800 cash; cost of goods 1000.
	const movements = new Map([
		['cash', { debit: 10000 + 2800, credit: 0 }],
		['capital', { debit: 0, credit: 10000 }],
		['sales', { debit: 0, credit: 3000 }],
		['discount', { debit: 200, credit: 0 }],
		['cogs', { debit: 1000, credit: 0 }],
		['inventory', { debit: 0, credit: 1000 }]
	]);

	test('natural balance flips sign for credit-nature accounts', () => {
		expect(naturalBalance('asset', 100, 40)).toBe(60);
		expect(naturalBalance('revenue', 40, 100)).toBe(60);
	});

	test('trial balance totals match and the balance sheet balances', () => {
		const trial = buildTrialBalance(accounts, movements);
		expect(trial.totals.balanced).toBe(true);

		const income = buildIncomeStatement(accounts, movements);
		expect(income.netProfit).toBe(3000 - 200 - 1000);

		const sheet = buildBalanceSheet(accounts, movements, {
			profitYear: income.netProfit,
			profitToDate: income.netProfit
		});
		expect(sheet.balanced).toBe(true);
	});
});
