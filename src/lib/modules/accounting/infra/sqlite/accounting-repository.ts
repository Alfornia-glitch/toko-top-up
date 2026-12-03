import {
	and,
	asc,
	count,
	desc,
	eq,
	gte,
	inArray,
	isNull,
	like,
	lt,
	lte,
	or,
	sql,
	sum,
	type SQL
} from 'drizzle-orm';
import type { SqliteDb } from '#db/core.ts';
import {
	journalNumber,
	journalPeriod,
	JournalConflictError,
	type AccountingRepository,
	type AccountRecord,
	type CashLineRecord,
	type JournalKind,
	type JournalRecord,
	type LedgerLineRecord,
	type LineFilter
} from '../../domain/accounting.ts';
import {
	accountingAccounts as accounts,
	accountingJournalLines as lines,
	accountingJournals as journals,
	accountingSequences as sequences,
	accountingSettings as settings,
	accountingVariantCosts as variantCosts
} from './schema.ts';

function isUniqueViolation(error: unknown): boolean {
	let current: unknown = error;
	for (let depth = 0; depth < 5 && current && typeof current === 'object'; depth += 1) {
		const { code, message } = current as { code?: unknown; message?: unknown };
		if (code === 'SQLITE_CONSTRAINT_UNIQUE') return true;
		if (typeof message === 'string' && message.includes('UNIQUE constraint failed')) return true;
		current = (current as { cause?: unknown }).cause;
	}
	return false;
}

function whereAll(conditions: SQL[]): SQL | undefined {
	return conditions.length ? and(...conditions) : undefined;
}

function rangeConditions(range: {
	from?: string | undefined;
	to?: string | undefined;
	before?: string | undefined;
}): SQL[] {
	const conditions: SQL[] = [];
	if (range.from) conditions.push(gte(journals.entryDate, range.from));
	if (range.to) conditions.push(lte(journals.entryDate, range.to));
	if (range.before) conditions.push(lt(journals.entryDate, range.before));
	return conditions;
}

// better-sqlite3 transactions are synchronous: no async callbacks and no await inside them.
export function createSqliteAccountingRepository(db: SqliteDb): AccountingRepository {
	return {
		async listAccounts(): Promise<AccountRecord[]> {
			return db.select().from(accounts).orderBy(asc(accounts.code));
		},

		async findAccount(id) {
			const [row] = await db.select().from(accounts).where(eq(accounts.id, id)).limit(1);
			return row ?? null;
		},

		async findAccountByCode(code) {
			const [row] = await db.select().from(accounts).where(eq(accounts.code, code)).limit(1);
			return row ?? null;
		},

		async insertAccountIfAbsent(account) {
			await db.insert(accounts).values(account).onConflictDoNothing({ target: accounts.code });
		},

		async updateAccount(id, patch) {
			await db.update(accounts).set(patch).where(eq(accounts.id, id));
		},

		async insertAccount(account) {
			await db.insert(accounts).values(account);
		},

		async listSettings() {
			const rows = await db.select().from(settings);
			return Object.fromEntries(rows.map((row) => [row.key, row.value]));
		},

		async insertSettingIfAbsent(key, value) {
			await db
				.insert(settings)
				.values({ key, value })
				.onConflictDoNothing({ target: settings.key });
		},

		async upsertSetting(key, value) {
			await db
				.insert(settings)
				.values({ key, value })
				.onConflictDoUpdate({ target: settings.key, set: { value } });
		},

		async getVariantCosts(variantIds) {
			const costs = new Map<string, { cost: number; updatedAt: Date }>();
			if (variantIds.length === 0) return costs;
			const rows = await db
				.select()
				.from(variantCosts)
				.where(inArray(variantCosts.variantId, [...variantIds]));
			for (const row of rows)
				costs.set(row.variantId, { cost: row.cost, updatedAt: row.updatedAt });
			return costs;
		},

		async upsertVariantCosts(rows) {
			if (rows.length === 0) return;
			db.transaction((tx) => {
				for (const row of rows) {
					tx.insert(variantCosts)
						.values(row)
						.onConflictDoUpdate({
							target: variantCosts.variantId,
							set: { cost: row.cost, updatedAt: row.updatedAt }
						})
						.run();
				}
			});
		},

		async findJournal(id) {
			const [row] = await db.select().from(journals).where(eq(journals.id, id)).limit(1);
			return row ?? null;
		},

		async findJournalBySource(sourceType, sourceId, sourceEvent) {
			const [row] = await db
				.select()
				.from(journals)
				.where(
					and(
						eq(journals.sourceType, sourceType),
						eq(journals.sourceId, sourceId),
						eq(journals.sourceEvent, sourceEvent)
					)
				)
				.limit(1);
			return row ?? null;
		},

		async listJournalLines(journalId) {
			return db
				.select()
				.from(lines)
				.where(eq(lines.journalId, journalId))
				.orderBy(asc(lines.lineNo));
		},

		async postJournal(journal, options) {
			return db.transaction((tx) => {
				if (options?.voidsJournalId) {
					const stamped = tx
						.update(journals)
						.set({ voidedByJournalId: journal.id })
						.where(and(eq(journals.id, options.voidsJournalId), isNull(journals.voidedByJournalId)))
						.returning({ id: journals.id })
						.all();
					if (stamped.length === 0) {
						throw new JournalConflictError('Journal is already voided or does not exist');
					}
				}

				if (journal.kind === 'opening_balance') {
					const [existing] = tx
						.select({ id: journals.id })
						.from(journals)
						.where(and(eq(journals.kind, 'opening_balance'), isNull(journals.voidedByJournalId)))
						.limit(1)
						.all();
					if (existing) throw new JournalConflictError('An opening balance already exists');
				}

				if (journal.sourceType && journal.sourceId && journal.sourceEvent) {
					const [existing] = tx
						.select({ id: journals.id })
						.from(journals)
						.where(
							and(
								eq(journals.sourceType, journal.sourceType),
								eq(journals.sourceId, journal.sourceId),
								eq(journals.sourceEvent, journal.sourceEvent)
							)
						)
						.limit(1)
						.all();
					if (existing) throw new JournalConflictError('A journal already exists for this source');
				}

				const period = journalPeriod(journal.entryDate);
				const [sequence] = tx
					.insert(sequences)
					.values({ period, lastNumber: 1 })
					.onConflictDoUpdate({
						target: sequences.period,
						set: { lastNumber: sql`${sequences.lastNumber} + 1` }
					})
					.returning({ lastNumber: sequences.lastNumber })
					.all();
				if (!sequence) throw new Error('Journal number sequence is unavailable');

				const { lines: newLines, ...fields } = journal;
				const number = journalNumber(period, sequence.lastNumber);
				try {
					tx.insert(journals)
						.values({ ...fields, number, voidedByJournalId: null })
						.run();
				} catch (error) {
					if (isUniqueViolation(error)) {
						throw new JournalConflictError('A journal already exists for this source');
					}
					throw error;
				}

				if (newLines.length) {
					tx.insert(lines)
						.values(newLines.map((line) => ({ ...line, journalId: journal.id })))
						.run();
				}

				const record: JournalRecord = { ...fields, number, voidedByJournalId: null };
				return record;
			});
		},

		async listJournals(filter, page) {
			const conditions = rangeConditions(filter);
			if (filter.kind) conditions.push(eq(journals.kind, filter.kind as JournalKind));
			if (filter.q) {
				const term = `%${filter.q}%`;
				const search = or(
					like(journals.number, term),
					like(journals.description, term),
					like(journals.counterparty, term)
				);
				if (search) conditions.push(search);
			}
			const where = whereAll(conditions);

			const [totalRow] = await db.select({ value: count() }).from(journals).where(where);
			const data = await db
				.select()
				.from(journals)
				.where(where)
				.orderBy(desc(journals.entryDate), desc(journals.number))
				.limit(page.pageSize)
				.offset((page.page - 1) * page.pageSize);

			const amounts = new Map<string, number>();
			const ids = data.map((journal) => journal.id);
			if (ids.length) {
				const rows = await db
					.select({ journalId: lines.journalId, debit: sum(lines.debit) })
					.from(lines)
					.where(inArray(lines.journalId, ids))
					.groupBy(lines.journalId);
				for (const row of rows) amounts.set(row.journalId, Number(row.debit ?? 0));
			}

			return { data, total: Number(totalRow?.value ?? 0), amounts };
		},

		async sumLines(filter: LineFilter) {
			const conditions = rangeConditions(filter);
			if (filter.accountIds) {
				if (filter.accountIds.length === 0) return [];
				conditions.push(inArray(lines.accountId, [...filter.accountIds]));
			}
			const rows = await db
				.select({
					accountId: lines.accountId,
					debit: sum(lines.debit),
					credit: sum(lines.credit)
				})
				.from(lines)
				.innerJoin(journals, eq(journals.id, lines.journalId))
				.where(whereAll(conditions))
				.groupBy(lines.accountId);
			return rows.map((row) => ({
				accountId: row.accountId,
				debit: Number(row.debit ?? 0),
				credit: Number(row.credit ?? 0)
			}));
		},

		async ledgerLines(accountId, filter): Promise<LedgerLineRecord[]> {
			return db
				.select({
					entryDate: journals.entryDate,
					journalId: journals.id,
					journalNumber: journals.number,
					description: journals.description,
					kind: journals.kind,
					memo: lines.memo,
					debit: lines.debit,
					credit: lines.credit,
					lineNo: lines.lineNo
				})
				.from(lines)
				.innerJoin(journals, eq(journals.id, lines.journalId))
				.where(and(eq(lines.accountId, accountId), ...rangeConditions(filter)))
				.orderBy(asc(journals.entryDate), asc(journals.number), asc(lines.lineNo));
		},

		async cashLines(filter): Promise<CashLineRecord[]> {
			return db
				.select({
					journalId: journals.id,
					journalNumber: journals.number,
					entryDate: journals.entryDate,
					description: journals.description,
					category: journals.category,
					accountId: lines.accountId,
					debit: lines.debit,
					credit: lines.credit
				})
				.from(lines)
				.innerJoin(journals, eq(journals.id, lines.journalId))
				.innerJoin(accounts, eq(accounts.id, lines.accountId))
				.where(and(eq(accounts.isCash, true), ...rangeConditions(filter)))
				.orderBy(asc(journals.entryDate), asc(journals.number), asc(lines.lineNo));
		},

		async countJournals(filter) {
			const [row] = await db
				.select({ value: count() })
				.from(journals)
				.where(whereAll(rangeConditions(filter)));
			return Number(row?.value ?? 0);
		},

		async countUnbalancedJournals() {
			const rows = await db
				.select({ journalId: lines.journalId })
				.from(lines)
				.groupBy(lines.journalId)
				.having(sql`sum(${lines.debit}) <> sum(${lines.credit})`);
			return rows.length;
		}
	};
}
