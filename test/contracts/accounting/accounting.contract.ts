import { beforeEach, describe, expect, test } from 'vitest';
import { unwrap, type Actor, type AppError, type Permission, type Result } from '#shared';
import { createAccountingService } from '#modules/accounting/application/accounting-service.ts';
import { DEFAULT_ACCOUNTS } from '#modules/accounting/application/chart.ts';
import {
	createPostingEngine,
	type PostingEngine
} from '#modules/accounting/application/posting-service.ts';
import { createReportsService } from '#modules/accounting/application/reports-service.ts';
import { createSeeder } from '#modules/accounting/application/seed.ts';
import type {
	AccountingOrderSnapshot,
	AccountingRepository,
	AccountingReturnRef,
	CatalogVariantRef,
	ManualJournalInput
} from '#modules/accounting/domain/accounting.ts';
import type { AccountingService } from '#modules/accounting/server.ts';
import type { AccountingReportsService } from '#modules/accounting/server.ts';
import type { TestClock } from '../support/clock.ts';
import { createForbiddenActor } from '../support/actor.ts';

export interface AccountingContractContext {
	repository: AccountingRepository;
	clock: TestClock;
	reset(): Promise<void>;
}

const ADMIN_PERMISSIONS: Permission[] = ['accounting:read', 'accounting:write'];

function actorWith(id: string, permissions: Permission[]): Actor {
	return { id, role: 'admin', permissions: new Set(permissions) };
}

function errorCode(result: Result<unknown, AppError>): string | undefined {
	return result.ok ? undefined : result.error.code;
}

function must<T>(value: T | undefined, message: string): T {
	if (value === undefined) throw new Error(message);
	return value;
}

function createFakeOrders() {
	const snapshots = new Map<string, AccountingOrderSnapshot>();
	return {
		snapshots,
		put(snapshot: AccountingOrderSnapshot) {
			snapshots.set(snapshot.orderId, snapshot);
		},
		async getOrder(orderId: string) {
			return snapshots.get(orderId) ?? null;
		},
		async listOrderIds(page: number, pageSize: number) {
			const ids = [...snapshots.keys()];
			return { ids: ids.slice((page - 1) * pageSize, page * pageSize), total: ids.length };
		}
	};
}

function createFakeReturns() {
	const refunds: AccountingReturnRef[] = [];
	return {
		refunds,
		async listReturns(page: number, pageSize: number) {
			return {
				data: refunds.slice((page - 1) * pageSize, page * pageSize),
				total: refunds.length
			};
		}
	};
}

const VARIANTS: CatalogVariantRef[] = [
	{
		variantId: 'v1',
		sku: 'W-1',
		name: 'Widget',
		productName: 'Widget',
		price: 6000,
		status: 'active'
	},
	{
		variantId: 'v2',
		sku: 'G-1',
		name: 'Gadget',
		productName: 'Gadget',
		price: 4000,
		status: 'active'
	}
];

function paidOrder(overrides: Partial<AccountingOrderSnapshot> = {}): AccountingOrderSnapshot {
	return {
		orderId: 'order-1',
		orderNumber: 'SX-0001',
		status: 'paid',
		paymentProvider: 'manual',
		subtotal: 10000,
		discount: 1000,
		shipping: 2000,
		tax: 1100,
		grandTotal: 12100,
		paidAt: new Date('2026-03-10T10:00:00.000Z'),
		placedAt: new Date('2026-03-09T10:00:00.000Z'),
		items: [
			{ variantId: 'v1', quantity: 2, name: 'Widget' },
			{ variantId: 'v2', quantity: 1, name: 'Gadget' }
		],
		...overrides
	};
}

export function runAccountingContract({
	repository,
	clock,
	reset
}: AccountingContractContext): void {
	const admin = actorWith('user-admin', ADMIN_PERMISSIONS);
	const reader = actorWith('user-reader', ['accounting:read']);
	const forbidden = createForbiddenActor('user-ada');

	const orders = createFakeOrders();
	const returns = createFakeReturns();
	const catalog = {
		async listVariants() {
			return VARIANTS;
		}
	};
	const ensureSeeded = createSeeder(repository, clock);
	const posting: PostingEngine = createPostingEngine({ repository, orders, clock, ensureSeeded });
	const accounting: AccountingService = createAccountingService({
		repository,
		orders,
		returns,
		catalog,
		posting,
		ensureSeeded,
		clock
	});
	const reports: AccountingReportsService = createReportsService({
		repository,
		clock,
		ensureSeeded
	});

	async function idOf(code: string): Promise<string> {
		const accounts = unwrap(await accounting.listAccounts(admin));
		return must(
			accounts.find((account) => account.code === code),
			`account ${code}`
		).id;
	}

	async function journal(
		entryDate: string,
		description: string,
		debitCode: string,
		creditCode: string,
		amount: number,
		category: ManualJournalInput['category'] = 'operating'
	): Promise<ManualJournalInput> {
		return {
			entryDate,
			description,
			category,
			lines: [
				{ accountId: await idOf(debitCode), debit: amount, credit: 0 },
				{ accountId: await idOf(creditCode), debit: 0, credit: amount }
			]
		};
	}

	/** Capital of 10000 into the bank, classed as financing. */
	function capital(entryDate: string, amount = 10000) {
		return journal(entryDate, 'Setoran modal', '1110', '3100', amount, 'financing');
	}

	beforeEach(async () => {
		await reset();
		orders.snapshots.clear();
		returns.refunds.length = 0;
		clock.set(new Date('2026-03-15T03:00:00.000Z'));
		unwrap(await accounting.ensureSeeded(admin));
		unwrap(await accounting.updateVariantCosts([{ variantId: 'v1', cost: 1500 }], admin));
	});

	describe('chart of accounts and settings', () => {
		test('seeding is idempotent and creates the default chart and settings', async () => {
			unwrap(await accounting.ensureSeeded(admin));
			unwrap(await accounting.ensureSeeded(admin));

			const accounts = unwrap(await accounting.listAccounts(admin));
			expect(accounts).toHaveLength(DEFAULT_ACCOUNTS.length);
			expect(accounts.find((account) => account.code === '1112')).toMatchObject({
				isCash: true,
				isSystem: true,
				normalBalance: 'debit'
			});

			const settings = unwrap(await accounting.getSettings(admin));
			expect(settings).toMatchObject({
				cashAccountManual: '1110',
				cashAccountIpaymu: '1112',
				autoPost: true
			});
		});

		test('custom accounts need a 3 to 6 digit code and a subtype of their type', async () => {
			const created = unwrap(
				await accounting.createAccount(
					{ code: '6200', name: 'Beban Iklan', type: 'expense', subtype: 'operating_expense' },
					admin
				)
			);
			expect(created).toMatchObject({ code: '6200', isSystem: false, normalBalance: 'debit' });

			expect(
				errorCode(
					await accounting.createAccount(
						{ code: '6200', name: 'Duplicate', type: 'expense', subtype: 'operating_expense' },
						admin
					)
				)
			).toBe('CONFLICT');
			expect(
				errorCode(
					await accounting.createAccount(
						{ code: 'AB', name: 'Bad code', type: 'expense', subtype: 'operating_expense' },
						admin
					)
				)
			).toBe('VALIDATION_ERROR');
			expect(
				errorCode(
					await accounting.createAccount(
						{ code: '6300', name: 'Mismatch', type: 'expense', subtype: 'current_asset' as never },
						admin
					)
				)
			).toBe('VALIDATION_ERROR');
		});

		test('system accounts cannot be deactivated, and accounts with a balance cannot either', async () => {
			const cash = await idOf('1110');
			expect(errorCode(await accounting.updateAccount(cash, { active: false }, admin))).toBe(
				'UNPROCESSABLE'
			);

			const custom = unwrap(
				await accounting.createAccount(
					{ code: '6400', name: 'Beban Lain', type: 'expense', subtype: 'operating_expense' },
					admin
				)
			);
			unwrap(
				await accounting.createManualJournal(
					await journal('2026-03-02', 'Biaya', '6400', '1110', 500),
					admin
				)
			);
			expect(errorCode(await accounting.updateAccount(custom.id, { active: false }, admin))).toBe(
				'UNPROCESSABLE'
			);
		});

		test('cash mapping must point at an active cash account', async () => {
			unwrap(
				await accounting.updateSettings({ cashAccountIpaymu: '1110', autoPost: false }, admin)
			);
			expect(unwrap(await accounting.getSettings(admin))).toMatchObject({
				cashAccountIpaymu: '1110',
				autoPost: false
			});
			expect(errorCode(await accounting.updateSettings({ cashAccountManual: '6100' }, admin))).toBe(
				'UNPROCESSABLE'
			);
		});

		test('variant costs are listed with their SKU and price and can be set', async () => {
			const page = unwrap(
				await accounting.listVariantCosts({ page: 1, pageSize: 10, q: 'gadget' }, admin)
			);
			expect(page.total).toBe(1);
			expect(page.data[0]).toMatchObject({ variantId: 'v2', sku: 'G-1', price: 4000, cost: null });

			expect(
				errorCode(await accounting.updateVariantCosts([{ variantId: 'v2', cost: -1 }], admin))
			).toBe('VALIDATION_ERROR');
			expect(
				errorCode(await accounting.updateVariantCosts([{ variantId: 'missing', cost: 1 }], admin))
			).toBe('UNPROCESSABLE');

			unwrap(await accounting.updateVariantCosts([{ variantId: 'v2', cost: 2500 }], admin));
			const updated = unwrap(
				await accounting.listVariantCosts({ page: 1, pageSize: 10, q: 'G-1' }, admin)
			);
			expect(updated.data[0]).toMatchObject({ cost: 2500 });
		});
	});

	describe('manual journals', () => {
		test('journal numbers run per month', async () => {
			const first = unwrap(
				await accounting.createManualJournal(await capital('2026-03-01'), admin)
			);
			const second = unwrap(
				await accounting.createManualJournal(await capital('2026-03-20'), admin)
			);
			const april = unwrap(
				await accounting.createManualJournal(await capital('2026-04-02'), admin)
			);

			expect(first.number).toBe('JRN-202603-0001');
			expect(second.number).toBe('JRN-202603-0002');
			expect(april.number).toBe('JRN-202604-0001');
			expect(first).toMatchObject({
				kind: 'manual',
				category: 'financing',
				totalDebit: 10000,
				totalCredit: 10000
			});
			expect(first.lines.map((line) => line.accountCode)).toEqual(['1110', '3100']);
		});

		test('an unbalanced or one-sided journal is rejected', async () => {
			const cash = await idOf('1110');
			const equity = await idOf('3100');
			expect(
				errorCode(
					await accounting.createManualJournal(
						{
							entryDate: '2026-03-02',
							description: 'Tidak seimbang',
							lines: [
								{ accountId: cash, debit: 100, credit: 0 },
								{ accountId: equity, debit: 0, credit: 90 }
							]
						},
						admin
					)
				)
			).toBe('VALIDATION_ERROR');
			expect(
				errorCode(
					await accounting.createManualJournal(
						{
							entryDate: '2026-03-02',
							description: 'Satu sisi',
							lines: [
								{ accountId: cash, debit: 100, credit: 100 },
								{ accountId: equity, debit: 0, credit: 0 }
							]
						},
						admin
					)
				)
			).toBe('VALIDATION_ERROR');
		});

		test('voiding posts a mirror journal, stamps the original and never deletes', async () => {
			const original = unwrap(
				await accounting.createManualJournal(await capital('2026-03-02'), admin)
			);
			const voided = unwrap(await accounting.voidJournal(original.id, 'Salah nominal', admin));

			expect(voided).toMatchObject({
				kind: 'void',
				reversesJournalId: original.id,
				totalDebit: 10000,
				totalCredit: 10000
			});
			expect(voided.lines.map((line) => [line.accountCode, line.debit, line.credit])).toEqual([
				['1110', 0, 10000],
				['3100', 10000, 0]
			]);

			const stamped = unwrap(await accounting.getJournal(original.id, admin));
			expect(stamped.voidedByJournalId).toBe(voided.id);

			const cash = await idOf('1110');
			const ledger = unwrap(await reports.generalLedger({ accountId: cash }, admin));
			expect(ledger.closing).toBe(0);

			expect(errorCode(await accounting.voidJournal(original.id, 'Lagi', admin))).toBe('CONFLICT');
			expect(errorCode(await accounting.voidJournal(voided.id, 'Void dari void', admin))).toBe(
				'UNPROCESSABLE'
			);
		});

		test('only one non-voided opening balance may exist', async () => {
			const opening = unwrap(
				await accounting.createOpeningBalance(await capital('2026-01-01', 5000), admin)
			);
			expect(opening.kind).toBe('opening_balance');
			expect(
				errorCode(await accounting.createOpeningBalance(await capital('2026-01-01'), admin))
			).toBe('CONFLICT');

			unwrap(await accounting.voidJournal(opening.id, 'Ulang', admin));
			const replacement = unwrap(
				await accounting.createOpeningBalance(await capital('2026-01-01', 7000), admin)
			);
			expect(replacement.kind).toBe('opening_balance');
		});

		test('journals list by kind and search', async () => {
			unwrap(
				await accounting.createManualJournal(
					await journal('2026-03-03', 'Sewa gudang', '6110', '1110', 900),
					admin
				)
			);
			const found = unwrap(
				await accounting.listJournals({ page: 1, pageSize: 10, q: 'Sewa' }, admin)
			);
			expect(found.total).toBe(1);
			const missing = unwrap(
				await accounting.listJournals({ page: 1, pageSize: 10, q: 'tidak-ada' }, admin)
			);
			expect(missing.total).toBe(0);

			const manual = unwrap(
				await accounting.listJournals({ page: 1, pageSize: 10, kind: 'manual' }, admin)
			);
			expect(manual.total).toBe(1);
			expect(manual.data[0]).toMatchObject({ description: 'Sewa gudang', amount: 900 });
		});
	});

	describe('automatic posting', () => {
		test('a sale is posted once; repeats and the backfill are no-ops', async () => {
			orders.put(paidOrder());

			expect(await posting.postSale('order-1', new Date('2026-03-10T10:00:00.000Z'))).toBe(
				'posted'
			);
			expect(await posting.postSale('order-1')).toBe('exists');

			const sales = unwrap(
				await accounting.listJournals({ page: 1, pageSize: 10, kind: 'sale' }, admin)
			);
			expect(sales.total).toBe(1);
			expect(sales.data[0]).toMatchObject({
				sourceType: 'order',
				sourceId: 'order-1',
				sourceEvent: 'paid',
				entryDate: '2026-03-10',
				amount: 16100
			});

			const backfill = unwrap(await accounting.syncFromOrders(admin));
			expect(backfill.posted).toBe(0);
		});

		test('cancelling a paid order mirrors the sale; a refund and a return refund post once each', async () => {
			orders.put(paidOrder());
			await posting.postSale('order-1', new Date('2026-03-10T10:00:00.000Z'));

			orders.put(paidOrder({ status: 'cancelled' }));
			expect(await posting.reverseSale('order-1')).toBe('posted');
			expect(await posting.reverseSale('order-1')).toBe('exists');

			orders.put(paidOrder({ orderId: 'order-2', orderNumber: 'SX-0002', status: 'refunded' }));
			await posting.postSale('order-2', new Date('2026-03-11T10:00:00.000Z'));
			expect(await posting.postOrderRefund('order-2')).toBe('posted');
			expect(await posting.postOrderRefund('order-2')).toBe('exists');

			const refund: AccountingReturnRef = {
				returnId: 'ret-1',
				orderId: 'order-2',
				status: 'refunded',
				refundAmount: 3000,
				resolution: 'gift_card'
			};
			returns.refunds.push(refund);
			expect(await posting.postReturnRefund(refund)).toBe('posted');
			expect(await posting.postReturnRefund(refund)).toBe('exists');

			const reversal = unwrap(
				await accounting.listJournals({ page: 1, pageSize: 10, kind: 'sale_reversal' }, admin)
			);
			expect(reversal.total).toBe(1);
			const refunds = unwrap(
				await accounting.listJournals({ page: 1, pageSize: 10, kind: 'return_refund' }, admin)
			);
			expect(refunds.data[0]?.amount).toBe(3000);
		});

		test('a return that is only requested posts nothing', async () => {
			const outcome = await posting.postReturnRefund({
				returnId: 'ret-2',
				orderId: 'order-9',
				status: 'requested',
				refundAmount: 500,
				resolution: null
			});
			expect(outcome).toBe('skipped');
		});

		test('backfill from orders and returns posts what is missing', async () => {
			orders.put(paidOrder());
			orders.put(paidOrder({ orderId: 'order-2', orderNumber: 'SX-0002', status: 'cancelled' }));
			returns.refunds.push({
				returnId: 'ret-3',
				orderId: 'order-1',
				status: 'completed',
				refundAmount: 1000,
				resolution: 'original_payment'
			});

			const first = unwrap(await accounting.syncFromOrders(admin));
			// order-1 sale; order-2 sale and its reversal (paid, then cancelled); the return refund.
			expect(first).toEqual({ posted: 4, skipped: 0 });

			const again = unwrap(await accounting.syncFromOrders(admin));
			expect(again.posted).toBe(0);
		});
	});

	describe('reports', () => {
		beforeEach(async () => {
			unwrap(await accounting.createManualJournal(await capital('2026-03-01'), admin));
			orders.put(paidOrder());
			await posting.postSale('order-1', new Date('2026-03-10T10:00:00.000Z'));
		});

		test('the trial balance totals match', async () => {
			const trial = unwrap(await reports.trialBalance({}, admin));
			expect(trial.totals.debit).toBe(trial.totals.credit);
			expect(trial.totals.balanceDebit).toBe(trial.totals.balanceCredit);
			expect(trial.totals.balanced).toBe(true);
		});

		test('the balance sheet balances', async () => {
			const sheet = unwrap(await reports.balanceSheet({ asOf: '2026-03-31' }, admin));
			expect(sheet.balanced).toBe(true);
			expect(sheet.totalAssets).toBe(sheet.totalLiabilitiesAndEquity);
		});

		test('the income statement reports net profit from the sale', async () => {
			const income = unwrap(
				await reports.incomeStatement({ from: '2026-03-01', to: '2026-03-31' }, admin)
			);
			// Revenue: 10000 - 1000 discount + 2000 shipping. COGS: 2 x 1500.
			expect(income.revenue.total).toBe(11000);
			expect(income.cogs.total).toBe(3000);
			expect(income.grossProfit).toBe(8000);
			expect(income.netProfit).toBe(8000);
		});

		test('the cash flow ties to the cash balance', async () => {
			const flow = unwrap(await reports.cashFlow({ from: '2026-03-01', to: '2026-03-31' }, admin));
			expect(flow.openingCash).toBe(0);
			expect(flow.buckets.financing.net).toBe(10000);
			expect(flow.buckets.operating.net).toBe(12100);
			expect(flow.closingCash).toBe(22100);

			const summary = unwrap(
				await reports.summary({ from: '2026-03-01', to: '2026-03-31' }, admin)
			);
			expect(summary).toMatchObject({
				revenue: 11000,
				netProfit: 8000,
				cashBalance: 22100,
				receivables: 0,
				journalCount: 2,
				unbalancedJournalCount: 0
			});
		});

		test('the general ledger shows a running balance', async () => {
			const cash = await idOf('1110');
			const ledger = unwrap(
				await reports.generalLedger(
					{ accountId: cash, from: '2026-03-01', to: '2026-03-31' },
					admin
				)
			);
			expect(ledger.opening).toBe(0);
			expect(ledger.rows.map((row) => row.running)).toEqual([10000, 22100]);
			expect(ledger.closing).toBe(22100);
		});

		test('reports reject a backwards date range', async () => {
			expect(
				errorCode(await reports.trialBalance({ from: '2026-04-01', to: '2026-03-01' }, admin))
			).toBe('VALIDATION_ERROR');
		});
	});

	describe('permissions', () => {
		test('an actor without accounting permissions is refused everywhere', async () => {
			expect(errorCode(await accounting.listAccounts(forbidden))).toBe('FORBIDDEN');
			expect(
				errorCode(await accounting.createManualJournal(await capital('2026-03-02'), forbidden))
			).toBe('FORBIDDEN');
			expect(errorCode(await accounting.syncFromOrders(forbidden))).toBe('FORBIDDEN');
			expect(errorCode(await reports.trialBalance({}, forbidden))).toBe('FORBIDDEN');
			expect(errorCode(await reports.balanceSheet({}, forbidden))).toBe('FORBIDDEN');
		});

		test('a read-only actor can read but not write', async () => {
			expect(unwrap(await accounting.listAccounts(reader)).length).toBeGreaterThan(0);
			expect(
				errorCode(
					await accounting.createAccount(
						{ code: '6500', name: 'Tidak boleh', type: 'expense', subtype: 'operating_expense' },
						reader
					)
				)
			).toBe('FORBIDDEN');
		});

		test('no actor is unauthorized', async () => {
			expect(errorCode(await accounting.listAccounts(null))).toBe('UNAUTHORIZED');
		});
	});
}
