import {
	boolean,
	index,
	integer,
	pgSchema,
	text,
	timestamp,
	uniqueIndex
} from 'drizzle-orm/pg-core';
import type {
	AccountSubtype,
	AccountType,
	JournalCategory,
	JournalKind,
	JournalSourceEvent,
	JournalSourceType,
	NormalBalance
} from '../../domain/accounting.ts';

const shop = pgSchema('shop');

const timestamps = {
	createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull(),
	updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
		.$onUpdate(() => new Date())
		.notNull()
};

export const accountingAccounts = shop.table(
	'accounting_accounts',
	{
		id: text('id').primaryKey(),
		code: text('code').notNull().unique(),
		name: text('name').notNull(),
		type: text('type').$type<AccountType>().notNull(),
		subtype: text('subtype').$type<AccountSubtype>().notNull(),
		normalBalance: text('normal_balance').$type<NormalBalance>().notNull(),
		isCash: boolean('is_cash').notNull().default(false),
		isSystem: boolean('is_system').notNull().default(false),
		active: boolean('active').notNull().default(true),
		...timestamps
	},
	(table) => [index('accounting_accounts_type_idx').on(table.type)]
);

export const accountingJournals = shop.table(
	'accounting_journals',
	{
		id: text('id').primaryKey(),
		number: text('number').notNull().unique(),
		entryDate: text('entry_date').notNull(),
		description: text('description').notNull(),
		category: text('category').$type<JournalCategory>().notNull().default('operating'),
		kind: text('kind').$type<JournalKind>().notNull(),
		sourceType: text('source_type').$type<JournalSourceType>(),
		sourceId: text('source_id'),
		sourceEvent: text('source_event').$type<JournalSourceEvent>(),
		reversesJournalId: text('reverses_journal_id'),
		voidedByJournalId: text('voided_by_journal_id'),
		counterparty: text('counterparty'),
		memoJson: text('memo_json'),
		createdBy: text('created_by'),
		createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull()
	},
	(table) => [
		uniqueIndex('accounting_journals_source_uidx').on(
			table.sourceType,
			table.sourceId,
			table.sourceEvent
		),
		index('accounting_journals_entry_date_idx').on(table.entryDate),
		index('accounting_journals_kind_idx').on(table.kind)
	]
);

export const accountingJournalLines = shop.table(
	'accounting_journal_lines',
	{
		id: text('id').primaryKey(),
		journalId: text('journal_id')
			.notNull()
			.references(() => accountingJournals.id, { onDelete: 'cascade' }),
		accountId: text('account_id')
			.notNull()
			.references(() => accountingAccounts.id),
		debit: integer('debit').notNull().default(0),
		credit: integer('credit').notNull().default(0),
		memo: text('memo'),
		lineNo: integer('line_no').notNull()
	},
	(table) => [
		index('accounting_journal_lines_account_idx').on(table.accountId),
		index('accounting_journal_lines_journal_idx').on(table.journalId)
	]
);

export const accountingSequences = shop.table('accounting_sequences', {
	period: text('period').primaryKey(),
	lastNumber: integer('last_number').notNull().default(0)
});

export const accountingVariantCosts = shop.table('accounting_variant_costs', {
	variantId: text('variant_id').primaryKey(),
	cost: integer('cost').notNull(),
	updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).notNull()
});

export const accountingSettings = shop.table('accounting_settings', {
	key: text('key').primaryKey(),
	value: text('value').notNull()
});
