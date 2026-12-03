import {
	NotFoundError,
	ValidationError,
	assertPermission,
	err,
	ok,
	toAppError,
	type Actor,
	type AppError,
	type Clock,
	type Result
} from '#shared';
import {
	isEntryDate,
	jakartaDate,
	type AccountingRepository,
	type AccountingSummary,
	type AccountRecord,
	type BalanceSheetReport,
	type CashFlowReport,
	type DateRangeFilter,
	type IncomeStatementReport,
	type LedgerReport,
	type MovementMap,
	type ReportAccount,
	type TrialBalanceReport
} from '../domain/accounting.ts';
import {
	buildBalanceSheet,
	buildCashFlow,
	buildIncomeStatement,
	buildLedgerRows,
	buildTrialBalance,
	naturalBalance
} from './report-math.ts';

type Outcome<T> = Promise<Result<T, AppError>>;

export interface AccountingReportsService {
	summary(range: DateRangeFilter, actor: Actor | null): Outcome<AccountingSummary>;
	trialBalance(range: DateRangeFilter, actor: Actor | null): Outcome<TrialBalanceReport>;
	generalLedger(
		query: DateRangeFilter & { accountId: string },
		actor: Actor | null
	): Outcome<LedgerReport>;
	incomeStatement(range: DateRangeFilter, actor: Actor | null): Outcome<IncomeStatementReport>;
	balanceSheet(
		query: { asOf?: string | undefined },
		actor: Actor | null
	): Outcome<BalanceSheetReport>;
	cashFlow(range: DateRangeFilter, actor: Actor | null): Outcome<CashFlowReport>;
}

export interface AccountingReportsDeps {
	repository: AccountingRepository;
	clock: Clock;
	ensureSeeded: () => Promise<void>;
}

function toReportAccount(account: AccountRecord): ReportAccount {
	return {
		id: account.id,
		code: account.code,
		name: account.name,
		type: account.type,
		subtype: account.subtype,
		isCash: account.isCash
	};
}

function toMovements(
	sums: readonly { accountId: string; debit: number; credit: number }[]
): MovementMap {
	return new Map(sums.map((sum) => [sum.accountId, { debit: sum.debit, credit: sum.credit }]));
}

function validateRange(range: DateRangeFilter): void {
	if (range.from !== undefined && !isEntryDate(range.from))
		throw new ValidationError('from must be YYYY-MM-DD');
	if (range.to !== undefined && !isEntryDate(range.to))
		throw new ValidationError('to must be YYYY-MM-DD');
	if (range.from !== undefined && range.to !== undefined && range.from > range.to) {
		throw new ValidationError('from must be on or before to');
	}
}

export function createReportsService(deps: AccountingReportsDeps): AccountingReportsService {
	const { repository, clock, ensureSeeded } = deps;

	async function run<T>(action: () => Promise<T>): Outcome<T> {
		try {
			return ok(await action());
		} catch (error) {
			return err(toAppError(error));
		}
	}

	function today(): string {
		return jakartaDate(clock.now());
	}

	async function readAccounts(): Promise<AccountRecord[]> {
		await ensureSeeded();
		return repository.listAccounts();
	}

	/** Natural-sign balance of every account as of `to` (inclusive). */
	async function balancesAsOf(to: string): Promise<Map<string, number>> {
		const [accounts, sums] = await Promise.all([
			repository.listAccounts(),
			repository.sumLines({ to })
		]);
		const movements = toMovements(sums);
		return new Map(
			accounts.map((account) => {
				const movement = movements.get(account.id);
				return [
					account.id,
					naturalBalance(account.type, movement?.debit ?? 0, movement?.credit ?? 0)
				];
			})
		);
	}

	return {
		summary: (range, actor) =>
			run(async () => {
				assertPermission(actor, 'accounting:read');
				validateRange(range);
				const accounts = await readAccounts();
				const asOf = range.to ?? today();

				const [periodSums, asOfBalances, journalCount, unbalancedJournalCount] = await Promise.all([
					repository.sumLines({ from: range.from, to: range.to }),
					balancesAsOf(asOf),
					repository.countJournals({ from: range.from, to: range.to }),
					repository.countUnbalancedJournals()
				]);

				const reportAccounts = accounts.map(toReportAccount);
				const income = buildIncomeStatement(reportAccounts, toMovements(periodSums));
				const byCode = (code: string) => {
					const account = accounts.find((entry) => entry.code === code);
					return account ? (asOfBalances.get(account.id) ?? 0) : 0;
				};
				const cashBalance = accounts
					.filter((account) => account.isCash)
					.reduce((total, account) => total + (asOfBalances.get(account.id) ?? 0), 0);

				return {
					from: range.from ?? null,
					to: range.to ?? null,
					asOf,
					revenue: income.revenue.total,
					netProfit: income.netProfit,
					cashBalance,
					receivables: byCode('1120'),
					inventory: byCode('1130'),
					journalCount,
					unbalancedJournalCount
				};
			}),

		trialBalance: (range, actor) =>
			run(async () => {
				assertPermission(actor, 'accounting:read');
				validateRange(range);
				const accounts = await readAccounts();
				const sums = await repository.sumLines({ from: range.from, to: range.to });
				return {
					from: range.from ?? null,
					to: range.to ?? null,
					...buildTrialBalance(accounts.map(toReportAccount), toMovements(sums))
				};
			}),

		generalLedger: (query, actor) =>
			run(async () => {
				assertPermission(actor, 'accounting:read');
				validateRange(query);
				await ensureSeeded();
				const account = await repository.findAccount(query.accountId);
				if (!account) throw new NotFoundError('Account not found');

				let opening = 0;
				if (query.from !== undefined) {
					const [sum] = await repository.sumLines({ accountIds: [account.id], before: query.from });
					opening = naturalBalance(account.type, sum?.debit ?? 0, sum?.credit ?? 0);
				}

				const lines = await repository.ledgerLines(account.id, { from: query.from, to: query.to });
				const { rows, closing } = buildLedgerRows(account.type, opening, lines);
				return {
					account,
					from: query.from ?? null,
					to: query.to ?? null,
					opening,
					rows,
					closing
				};
			}),

		incomeStatement: (range, actor) =>
			run(async () => {
				assertPermission(actor, 'accounting:read');
				validateRange(range);
				const accounts = await readAccounts();
				const sums = await repository.sumLines({ from: range.from, to: range.to });
				return {
					from: range.from ?? null,
					to: range.to ?? null,
					...buildIncomeStatement(accounts.map(toReportAccount), toMovements(sums))
				};
			}),

		balanceSheet: (query, actor) =>
			run(async () => {
				assertPermission(actor, 'accounting:read');
				const asOf = query.asOf ?? today();
				validateRange({ to: asOf });
				const accounts = await readAccounts();
				const yearStart = `${asOf.slice(0, 4)}-01-01`;

				const [allSums, yearSums] = await Promise.all([
					repository.sumLines({ to: asOf }),
					repository.sumLines({ from: yearStart, to: asOf })
				]);
				const reportAccounts = accounts.map(toReportAccount);
				const profitToDate = buildIncomeStatement(reportAccounts, toMovements(allSums)).netProfit;
				const profitYear = buildIncomeStatement(reportAccounts, toMovements(yearSums)).netProfit;

				return {
					asOf,
					...buildBalanceSheet(reportAccounts, toMovements(allSums), { profitYear, profitToDate })
				};
			}),

		cashFlow: (range, actor) =>
			run(async () => {
				assertPermission(actor, 'accounting:read');
				validateRange(range);
				const accounts = await readAccounts();
				const cashIds = new Set(
					accounts.filter((account) => account.isCash).map((account) => account.id)
				);

				let openingCash = 0;
				if (range.from !== undefined) {
					const sums = await repository.sumLines({ before: range.from });
					openingCash = sums
						.filter((sum) => cashIds.has(sum.accountId))
						.reduce((total, sum) => total + (sum.debit - sum.credit), 0);
				}

				const lines = await repository.cashLines({ from: range.from, to: range.to });
				return {
					from: range.from ?? null,
					to: range.to ?? null,
					...buildCashFlow(openingCash, lines)
				};
			})
	};
}
