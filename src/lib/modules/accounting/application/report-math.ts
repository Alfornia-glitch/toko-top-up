import {
	DEFAULT_NORMAL_BALANCE,
	type AccountType,
	type CashLineRecord,
	type JournalCategory,
	type LedgerLineRecord,
	type MovementMap,
	type ReportAccount,
	type LedgerRow,
	type StatementLine,
	type StatementSection,
	type CashFlowBucket,
	type CashFlowRow,
	type CashFlowReport,
	type BalanceSheetReport,
	type TrialBalanceRow,
	type TrialBalanceReport,
	type IncomeStatementReport,
	type AccountMovement
} from '../domain/accounting.ts';

// Report DTOs and pure report math. Inputs are per-account sums of journal lines; no I/O here.

export function naturalBalance(type: AccountType, debit: number, credit: number): number {
	return DEFAULT_NORMAL_BALANCE[type] === 'debit' ? debit - credit : credit - debit;
}

function movementOf(movements: MovementMap, accountId: string): AccountMovement {
	return movements.get(accountId) ?? { debit: 0, credit: 0 };
}

export function buildTrialBalance(
	accounts: readonly ReportAccount[],
	movements: MovementMap
): Omit<TrialBalanceReport, 'from' | 'to'> {
	const rows: TrialBalanceRow[] = [];
	for (const account of accounts) {
		const { debit, credit } = movementOf(movements, account.id);
		if (debit === 0 && credit === 0) continue;
		const net = debit - credit;
		rows.push({
			accountId: account.id,
			code: account.code,
			name: account.name,
			type: account.type,
			debit,
			credit,
			balanceDebit: net > 0 ? net : 0,
			balanceCredit: net < 0 ? -net : 0
		});
	}
	rows.sort((a, b) => a.code.localeCompare(b.code));

	const sum = (pick: (row: TrialBalanceRow) => number) =>
		rows.reduce((total, row) => total + pick(row), 0);
	const totals = {
		debit: sum((row) => row.debit),
		credit: sum((row) => row.credit),
		balanceDebit: sum((row) => row.balanceDebit),
		balanceCredit: sum((row) => row.balanceCredit)
	};
	return {
		rows,
		totals: {
			...totals,
			balanced: totals.debit === totals.credit && totals.balanceDebit === totals.balanceCredit
		}
	};
}

export function buildLedgerRows(
	type: AccountType,
	opening: number,
	lines: readonly LedgerLineRecord[]
): { rows: LedgerRow[]; closing: number } {
	let running = opening;
	const rows = lines.map((line) => {
		running += naturalBalance(type, line.debit, line.credit);
		return {
			entryDate: line.entryDate,
			journalId: line.journalId,
			journalNumber: line.journalNumber,
			description: line.description,
			kind: line.kind,
			memo: line.memo,
			debit: line.debit,
			credit: line.credit,
			running
		};
	});
	return { rows, closing: running };
}

function section(
	accounts: readonly ReportAccount[],
	movements: MovementMap,
	match: (account: ReportAccount) => boolean
): StatementSection {
	const lines: StatementLine[] = [];
	for (const account of accounts) {
		if (!match(account)) continue;
		const { debit, credit } = movementOf(movements, account.id);
		const amount = naturalBalance(account.type, debit, credit);
		if (amount === 0) continue;
		lines.push({ accountId: account.id, code: account.code, name: account.name, amount });
	}
	lines.sort((a, b) => a.code.localeCompare(b.code));
	return { lines, total: lines.reduce((total, line) => total + line.amount, 0) };
}

export function buildIncomeStatement(
	accounts: readonly ReportAccount[],
	movements: MovementMap
): Omit<IncomeStatementReport, 'from' | 'to'> {
	const revenue = section(
		accounts,
		movements,
		(a) => a.type === 'revenue' && a.subtype === 'operating_revenue'
	);
	const cogs = section(accounts, movements, (a) => a.subtype === 'cogs');
	const operatingExpenses = section(accounts, movements, (a) => a.subtype === 'operating_expense');
	const otherRevenue = section(accounts, movements, (a) => a.subtype === 'other_revenue');
	const depreciation = section(accounts, movements, (a) => a.subtype === 'depreciation');
	const interest = section(accounts, movements, (a) => a.subtype === 'interest');
	const tax = section(accounts, movements, (a) => a.subtype === 'tax');

	const grossProfit = revenue.total - cogs.total;
	const operatingProfit = grossProfit - operatingExpenses.total;
	const netProfit =
		operatingProfit + otherRevenue.total - depreciation.total - interest.total - tax.total;

	return {
		revenue,
		cogs,
		grossProfit,
		operatingExpenses,
		operatingProfit,
		otherRevenue,
		depreciation,
		interest,
		tax,
		netProfit
	};
}

export function buildBalanceSheet(
	accounts: readonly ReportAccount[],
	movements: MovementMap,
	profit: { profitYear: number; profitToDate: number }
): Omit<BalanceSheetReport, 'asOf'> {
	const currentAssets = section(
		accounts,
		movements,
		(a) => a.type === 'asset' && a.subtype === 'current_asset'
	);
	const fixedAssets = section(
		accounts,
		movements,
		(a) => a.type === 'asset' && a.subtype === 'fixed_asset'
	);
	const currentLiabilities = section(
		accounts,
		movements,
		(a) => a.type === 'liability' && a.subtype === 'current_liability'
	);
	const longTermLiabilities = section(
		accounts,
		movements,
		(a) => a.type === 'liability' && a.subtype === 'long_term_liability'
	);
	const equityAccounts = section(accounts, movements, (a) => a.type === 'equity');

	const computed: StatementLine[] = [
		{ accountId: null, code: '', name: 'Laba tahun berjalan', amount: profit.profitYear },
		{
			accountId: null,
			code: '',
			name: 'Laba ditahan',
			amount: profit.profitToDate - profit.profitYear
		}
	];
	const equity: StatementSection = {
		lines: [...equityAccounts.lines, ...computed],
		total: equityAccounts.total + computed.reduce((total, line) => total + line.amount, 0)
	};

	const totalAssets = currentAssets.total + fixedAssets.total;
	const totalLiabilities = currentLiabilities.total + longTermLiabilities.total;
	const totalLiabilitiesAndEquity = totalLiabilities + equity.total;

	return {
		currentAssets,
		fixedAssets,
		totalAssets,
		currentLiabilities,
		longTermLiabilities,
		totalLiabilities,
		equity,
		totalEquity: equity.total,
		totalLiabilitiesAndEquity,
		balanced: totalAssets === totalLiabilitiesAndEquity
	};
}

export function buildCashFlow(
	openingCash: number,
	lines: readonly CashLineRecord[]
): Omit<CashFlowReport, 'from' | 'to'> {
	const byJournal = new Map<string, CashFlowRow>();
	for (const line of lines) {
		const existing = byJournal.get(line.journalId);
		const delta = line.debit - line.credit;
		if (existing) {
			byJournal.set(line.journalId, { ...existing, net: existing.net + delta });
		} else {
			byJournal.set(line.journalId, {
				journalId: line.journalId,
				journalNumber: line.journalNumber,
				entryDate: line.entryDate,
				description: line.description,
				category: line.category,
				net: delta
			});
		}
	}

	const rows = [...byJournal.values()]
		.filter((row) => row.net !== 0)
		.sort(
			(a, b) =>
				a.entryDate.localeCompare(b.entryDate) || a.journalNumber.localeCompare(b.journalNumber)
		);

	const empty = (): CashFlowBucket => ({ inflow: 0, outflow: 0, net: 0 });
	const buckets: Record<JournalCategory, CashFlowBucket> = {
		operating: empty(),
		investing: empty(),
		financing: empty()
	};
	for (const row of rows) {
		const bucket = buckets[row.category];
		const inflow = row.net > 0 ? bucket.inflow + row.net : bucket.inflow;
		const outflow = row.net < 0 ? bucket.outflow + row.net : bucket.outflow;
		buckets[row.category] = { inflow, outflow, net: inflow + outflow };
	}

	const netChange = buckets.operating.net + buckets.investing.net + buckets.financing.net;
	return { openingCash, buckets, netChange, closingCash: openingCash + netChange, rows };
}
