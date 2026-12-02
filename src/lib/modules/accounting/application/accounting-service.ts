import {
	ConflictError,
	NotFoundError,
	UnprocessableError,
	ValidationError,
	assertPermission,
	err,
	newId,
	ok,
	toAppError,
	type Actor,
	type AppError,
	type Clock,
	type Result
} from '#shared';
import {
	ACCOUNT_SUBTYPES_BY_TYPE,
	DEFAULT_NORMAL_BALANCE,
	DEFAULT_SETTINGS,
	isAccountCode,
	isEntryDate,
	JOURNAL_CATEGORIES,
	jakartaDate,
	JournalConflictError,
	SETTING_KEYS,
	type Account,
	type AccountCreateInput,
	type AccountRecord,
	type AccountSubtype,
	type AccountUpdateInput,
	type AccountWithBalance,
	type AccountingOrderSource,
	type AccountingPage,
	type AccountingRepository,
	type AccountingReturnSource,
	type AccountingSettings,
	type AccountingSettingsInput,
	type AccountingSyncResult,
	type CatalogVariantReader,
	type JournalDetail,
	type JournalLine,
	type JournalListItem,
	type JournalListQuery,
	type ManualJournalInput,
	type PostingOutcome,
	type VariantCost,
	type VariantCostQuery,
	type VariantCostUpdate
} from '../domain/accounting.ts';
import { checkBalancedLines, mirrorLines } from './posting.ts';
import { naturalBalance } from './report-math.ts';
import type { PostingEngine } from './posting-service.ts';

type Outcome<T> = Promise<Result<T, AppError>>;

const SYNC_PAGE_SIZE = 100;

export interface AccountingService {
	/** Creates any missing default accounts and settings. Idempotent. */
	ensureSeeded(actor: Actor | null): Outcome<void>;
	/** Accounts with their balance as of today (Asia/Jakarta). */
	listAccounts(actor: Actor | null): Outcome<AccountWithBalance[]>;
	createAccount(input: AccountCreateInput, actor: Actor | null): Outcome<Account>;
	updateAccount(id: string, input: AccountUpdateInput, actor: Actor | null): Outcome<Account>;

	createManualJournal(input: ManualJournalInput, actor: Actor | null): Outcome<JournalDetail>;
	/** Opening balances. Only one non-voided opening balance may exist. */
	createOpeningBalance(input: ManualJournalInput, actor: Actor | null): Outcome<JournalDetail>;
	/** Posts a mirror journal dated today and marks the original as voided. Never deletes. */
	voidJournal(id: string, reason: string, actor: Actor | null): Outcome<JournalDetail>;
	listJournals(
		query: JournalListQuery,
		actor: Actor | null
	): Outcome<AccountingPage<JournalListItem>>;
	getJournal(id: string, actor: Actor | null): Outcome<JournalDetail>;

	/** Catalog variants with their unit cost (HPP), filtered by SKU, name or product name. */
	listVariantCosts(
		query: VariantCostQuery,
		actor: Actor | null
	): Outcome<AccountingPage<VariantCost>>;
	updateVariantCosts(
		items: readonly VariantCostUpdate[],
		actor: Actor | null
	): Outcome<{ updated: number }>;

	getSettings(actor: Actor | null): Outcome<AccountingSettings>;
	updateSettings(input: AccountingSettingsInput, actor: Actor | null): Outcome<AccountingSettings>;

	/** Backfill: posts any automatic journal the orders and returns imply but that is missing. */
	syncFromOrders(actor: Actor | null): Outcome<AccountingSyncResult>;
}

export interface AccountingServiceDeps {
	repository: AccountingRepository;
	orders: AccountingOrderSource;
	returns: AccountingReturnSource;
	catalog: CatalogVariantReader;
	posting: PostingEngine;
	ensureSeeded: () => Promise<void>;
	clock: Clock;
}

function validateSubtype(type: Account['type'], subtype: AccountSubtype): void {
	const allowed: readonly string[] = ACCOUNT_SUBTYPES_BY_TYPE[type];
	if (!allowed.includes(subtype)) {
		throw new ValidationError(`Subtype ${subtype} does not belong to ${type} accounts`);
	}
}

function readSettings(raw: Record<string, string>): AccountingSettings {
	const value = (key: string) => raw[key] ?? DEFAULT_SETTINGS[key] ?? '';
	return {
		cashAccountManual: value(SETTING_KEYS.cashManual),
		cashAccountQris: value(SETTING_KEYS.cashQris),
		cashAccountIpaymu: value(SETTING_KEYS.cashIpaymu),
		cashAccountDefault: value(SETTING_KEYS.cashDefault),
		autoPost: value(SETTING_KEYS.autoPost) !== 'false'
	};
}

export function createAccountingService(deps: AccountingServiceDeps): AccountingService {
	const { repository, catalog, posting, clock, ensureSeeded } = deps;

	async function run<T>(action: () => Promise<T>): Outcome<T> {
		try {
			return ok(await action());
		} catch (error) {
			return err(toAppError(error));
		}
	}

	async function journalDetail(id: string): Promise<JournalDetail> {
		const journal = await repository.findJournal(id);
		if (!journal) throw new NotFoundError('Journal not found');

		const [lines, accounts] = await Promise.all([
			repository.listJournalLines(id),
			repository.listAccounts()
		]);
		const byId = new Map(accounts.map((account) => [account.id, account]));
		const detailLines = [...lines]
			.sort((a, b) => a.lineNo - b.lineNo)
			.map((line) => ({
				...line,
				accountCode: byId.get(line.accountId)?.code ?? '',
				accountName: byId.get(line.accountId)?.name ?? ''
			}));

		return {
			...journal,
			lines: detailLines,
			totalDebit: detailLines.reduce((total, line) => total + line.debit, 0),
			totalCredit: detailLines.reduce((total, line) => total + line.credit, 0)
		};
	}

	async function writeManualJournal(
		input: ManualJournalInput,
		kind: 'manual' | 'opening_balance',
		actor: Actor | null
	): Promise<JournalDetail> {
		const current = assertPermission(actor, 'accounting:write');
		await ensureSeeded();

		if (!isEntryDate(input.entryDate)) throw new ValidationError('Entry date must be YYYY-MM-DD');
		const description = input.description.trim();
		if (!description) throw new ValidationError('Description is required');
		const category = input.category ?? 'operating';
		if (!(JOURNAL_CATEGORIES as readonly string[]).includes(category)) {
			throw new ValidationError('Unknown cash-flow category');
		}

		const problems = checkBalancedLines(input.lines);
		if (problems.length) throw new ValidationError(problems.join('; '));

		const accounts = await repository.listAccounts();
		const byId = new Map(accounts.map((account) => [account.id, account]));
		for (const line of input.lines) {
			const account = byId.get(line.accountId);
			if (!account) throw new NotFoundError('Account not found');
			if (!account.active) throw new UnprocessableError(`Account ${account.code} is inactive`);
		}

		const id = newId();
		try {
			await repository.postJournal({
				id,
				entryDate: input.entryDate,
				description,
				category,
				kind,
				sourceType: null,
				sourceId: null,
				sourceEvent: null,
				reversesJournalId: null,
				counterparty: input.counterparty?.trim() || null,
				memoJson: JSON.stringify(input),
				createdBy: current.id,
				createdAt: clock.now(),
				lines: input.lines.map((line, index) => ({
					id: newId(),
					accountId: line.accountId,
					debit: line.debit,
					credit: line.credit,
					memo: line.memo?.trim() || null,
					lineNo: index + 1
				}))
			});
		} catch (error) {
			if (error instanceof JournalConflictError) throw new ConflictError(error.message);
			throw error;
		}
		return journalDetail(id);
	}

	return {
		ensureSeeded: (actor) =>
			run(async () => {
				assertPermission(actor, 'accounting:write');
				await ensureSeeded();
			}),

		listAccounts: (actor) =>
			run(async () => {
				assertPermission(actor, 'accounting:read');
				await ensureSeeded();
				const [accounts, sums] = await Promise.all([
					repository.listAccounts(),
					repository.sumLines({ to: jakartaDate(clock.now()) })
				]);
				const movements = new Map(sums.map((sum) => [sum.accountId, sum]));
				return accounts
					.map((account) => {
						const sum = movements.get(account.id);
						const balance = naturalBalance(account.type, sum?.debit ?? 0, sum?.credit ?? 0);
						return { ...account, balance };
					})
					.sort((a, b) => a.code.localeCompare(b.code));
			}),

		createAccount: (input, actor) =>
			run(async () => {
				assertPermission(actor, 'accounting:write');
				await ensureSeeded();

				const code = input.code.trim();
				if (!isAccountCode(code)) throw new ValidationError('Account code must be 3 to 6 digits');
				const name = input.name.trim();
				if (!name) throw new ValidationError('Account name is required');
				validateSubtype(input.type, input.subtype);
				if (await repository.findAccountByCode(code)) {
					throw new ConflictError(`Account code ${code} already exists`);
				}

				const now = clock.now();
				const record: AccountRecord = {
					id: newId(),
					code,
					name,
					type: input.type,
					subtype: input.subtype,
					normalBalance: input.normalBalance ?? DEFAULT_NORMAL_BALANCE[input.type],
					isCash: input.isCash ?? false,
					isSystem: false,
					active: true,
					createdAt: now,
					updatedAt: now
				};
				await repository.insertAccount(record);
				return record;
			}),

		updateAccount: (id, input, actor) =>
			run(async () => {
				assertPermission(actor, 'accounting:write');
				await ensureSeeded();

				const account = await repository.findAccount(id);
				if (!account) throw new NotFoundError('Account not found');

				const patch: {
					name?: string;
					subtype?: AccountSubtype;
					isCash?: boolean;
					active?: boolean;
				} = {};
				if (input.name !== undefined) {
					const name = input.name.trim();
					if (!name) throw new ValidationError('Account name is required');
					patch.name = name;
				}
				if (input.subtype !== undefined) {
					validateSubtype(account.type, input.subtype);
					patch.subtype = input.subtype;
				}
				if (input.isCash !== undefined) patch.isCash = input.isCash;
				if (input.active !== undefined && input.active !== account.active) {
					if (!input.active) {
						if (account.isSystem)
							throw new UnprocessableError('System accounts cannot be deactivated');
						const [sum] = await repository.sumLines({ accountIds: [id] });
						if (naturalBalance(account.type, sum?.debit ?? 0, sum?.credit ?? 0) !== 0) {
							throw new UnprocessableError(
								'An account with a non-zero balance cannot be deactivated'
							);
						}
					}
					patch.active = input.active;
				}

				const updatedAt = clock.now();
				await repository.updateAccount(id, { ...patch, updatedAt });
				return { ...account, ...patch, updatedAt };
			}),

		createManualJournal: (input, actor) => run(() => writeManualJournal(input, 'manual', actor)),

		createOpeningBalance: (input, actor) =>
			run(() => writeManualJournal(input, 'opening_balance', actor)),

		voidJournal: (id, reason, actor) =>
			run(async () => {
				const current = assertPermission(actor, 'accounting:write');
				await ensureSeeded();

				const note = reason.trim();
				if (!note) throw new ValidationError('A reason is required to void a journal');

				const original = await repository.findJournal(id);
				if (!original) throw new NotFoundError('Journal not found');
				if (original.kind === 'void')
					throw new UnprocessableError('A void journal cannot be voided');
				if (original.voidedByJournalId) throw new ConflictError('Journal is already voided');

				const originalLines: JournalLine[] = await repository.listJournalLines(id);
				const now = clock.now();
				const voidId = newId();
				const mirrored = mirrorLines(originalLines).map((line, index) => ({
					id: newId(),
					accountId: line.accountId,
					debit: line.debit,
					credit: line.credit,
					memo: line.memo,
					lineNo: index + 1
				}));

				try {
					await repository.postJournal(
						{
							id: voidId,
							entryDate: jakartaDate(now),
							description: `Pembatalan ${original.number}: ${note}`,
							category: original.category,
							kind: 'void',
							sourceType: null,
							sourceId: null,
							sourceEvent: null,
							reversesJournalId: id,
							counterparty: original.counterparty,
							memoJson: JSON.stringify({ reason: note }),
							createdBy: current.id,
							createdAt: now,
							lines: mirrored
						},
						{ voidsJournalId: id }
					);
				} catch (error) {
					if (error instanceof JournalConflictError) throw new ConflictError(error.message);
					throw error;
				}
				return journalDetail(voidId);
			}),

		listJournals: (query, actor) =>
			run(async () => {
				assertPermission(actor, 'accounting:read');
				await ensureSeeded();
				if (query.from !== undefined && !isEntryDate(query.from)) {
					throw new ValidationError('from must be YYYY-MM-DD');
				}
				if (query.to !== undefined && !isEntryDate(query.to)) {
					throw new ValidationError('to must be YYYY-MM-DD');
				}

				const { data, total, amounts } = await repository.listJournals(
					{
						from: query.from,
						to: query.to,
						kind: query.kind,
						q: query.q?.trim() || undefined
					},
					{ page: query.page, pageSize: query.pageSize }
				);
				return {
					data: data.map((journal) => ({ ...journal, amount: amounts.get(journal.id) ?? 0 })),
					page: query.page,
					pageSize: query.pageSize,
					total
				};
			}),

		getJournal: (id, actor) =>
			run(async () => {
				assertPermission(actor, 'accounting:read');
				await ensureSeeded();
				return journalDetail(id);
			}),

		listVariantCosts: (query, actor) =>
			run(async () => {
				assertPermission(actor, 'accounting:read');
				await ensureSeeded();

				const term = query.q?.trim().toLowerCase();
				const variants = (await catalog.listVariants())
					.filter(
						(variant) =>
							!term ||
							[variant.sku, variant.name, variant.productName].some((text) =>
								text.toLowerCase().includes(term)
							)
					)
					.sort(
						(a, b) =>
							a.productName.localeCompare(b.productName) ||
							a.name.localeCompare(b.name) ||
							a.sku.localeCompare(b.sku)
					);

				const start = (query.page - 1) * query.pageSize;
				const pageRows = variants.slice(start, start + query.pageSize);
				const costs = await repository.getVariantCosts(
					pageRows.map((variant) => variant.variantId)
				);
				return {
					data: pageRows.map((variant) => {
						const cost = costs.get(variant.variantId);
						return {
							...variant,
							cost: cost?.cost ?? null,
							costUpdatedAt: cost?.updatedAt ?? null
						};
					}),
					page: query.page,
					pageSize: query.pageSize,
					total: variants.length
				};
			}),

		updateVariantCosts: (items, actor) =>
			run(async () => {
				assertPermission(actor, 'accounting:write');
				await ensureSeeded();

				const seen = new Set<string>();
				for (const item of items) {
					if (!Number.isSafeInteger(item.cost) || item.cost < 0) {
						throw new ValidationError(
							`Cost for ${item.variantId} must be a whole number of 0 or more`
						);
					}
					if (seen.has(item.variantId))
						throw new ValidationError(`Variant ${item.variantId} is listed twice`);
					seen.add(item.variantId);
				}
				if (items.length === 0) return { updated: 0 };

				const known = new Set((await catalog.listVariants()).map((variant) => variant.variantId));
				const unknown = [...seen].find((variantId) => !known.has(variantId));
				if (unknown) throw new UnprocessableError(`Unknown variant ${unknown}`);

				const updatedAt = clock.now();
				await repository.upsertVariantCosts(
					items.map((item) => ({ variantId: item.variantId, cost: item.cost, updatedAt }))
				);
				return { updated: items.length };
			}),

		getSettings: (actor) =>
			run(async () => {
				assertPermission(actor, 'accounting:read');
				await ensureSeeded();
				return readSettings(await repository.listSettings());
			}),

		updateSettings: (input, actor) =>
			run(async () => {
				assertPermission(actor, 'accounting:write');
				await ensureSeeded();

				const cashFields = [
					['cashAccountManual', SETTING_KEYS.cashManual],
					['cashAccountQris', SETTING_KEYS.cashQris],
					['cashAccountIpaymu', SETTING_KEYS.cashIpaymu],
					['cashAccountDefault', SETTING_KEYS.cashDefault]
				] as const;

				const updates: Array<[string, string]> = [];
				for (const [field, key] of cashFields) {
					const requested = input[field];
					if (requested === undefined) continue;
					const account = await repository.findAccountByCode(requested.trim());
					if (!account || !account.active || !account.isCash) {
						throw new UnprocessableError(`Account ${requested} must be an active cash account`);
					}
					updates.push([key, account.code]);
				}
				if (input.autoPost !== undefined) {
					updates.push([SETTING_KEYS.autoPost, input.autoPost ? 'true' : 'false']);
				}
				for (const [key, value] of updates) await repository.upsertSetting(key, value);

				return readSettings(await repository.listSettings());
			}),

		syncFromOrders: (actor) =>
			run(async () => {
				assertPermission(actor, 'accounting:write');
				await ensureSeeded();

				let posted = 0;
				let skipped = 0;
				const tally = (outcome: PostingOutcome) => {
					if (outcome === 'posted') posted += 1;
					else skipped += 1;
				};

				for (let page = 1; ; page += 1) {
					const { ids, total } = await deps.orders.listOrderIds(page, SYNC_PAGE_SIZE);
					for (const orderId of ids) {
						for (const outcome of await posting.backfillOrder(orderId)) tally(outcome);
					}
					if (page * SYNC_PAGE_SIZE >= total || ids.length === 0) break;
				}

				for (let page = 1; ; page += 1) {
					const { data, total } = await deps.returns.listReturns(page, SYNC_PAGE_SIZE);
					for (const refund of data) tally(await posting.postReturnRefund(refund));
					if (page * SYNC_PAGE_SIZE >= total || data.length === 0) break;
				}

				return { posted, skipped };
			})
	};
}
