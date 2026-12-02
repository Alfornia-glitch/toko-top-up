import { z } from 'zod';
import {
	ACCOUNT_SUBTYPES_BY_TYPE,
	ACCOUNT_TYPES,
	JOURNAL_CATEGORIES,
	JOURNAL_KINDS,
	NORMAL_BALANCES,
	type AccountSubtype
} from '#modules/accounting/index.ts';

const MAX_MONEY = Number.MAX_SAFE_INTEGER;
const ENTRY_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const ACCOUNT_CODE_PATTERN = /^\d{3,6}$/;

/** A real calendar date in `YYYY-MM-DD` form (rejects e.g. 2026-02-30). */
function isCalendarDate(value: string): boolean {
	if (!ENTRY_DATE_PATTERN.test(value)) return false;
	const parsed = new Date(`${value}T00:00:00Z`);
	return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export const entryDateSchema = z
	.string()
	.trim()
	.refine(isCalendarDate, 'Expected a date in YYYY-MM-DD form');

/** Optional query date. An empty value (`?from=`) counts as absent. */
const optionalQueryDate = z.preprocess(
	(value) => (value === '' ? undefined : value),
	entryDateSchema.optional()
);

const moneySchema = z.number().int().min(0).max(MAX_MONEY);

const accountCodeSchema = z
	.string()
	.trim()
	.regex(ACCOUNT_CODE_PATTERN, 'Account code must be 3 to 6 digits');

const accountSubtypeSchema = z.enum([
	...new Set(Object.values(ACCOUNT_SUBTYPES_BY_TYPE).flat())
] as [AccountSubtype, ...AccountSubtype[]]);

const paginationQuerySchema = {
	page: z.coerce.number().int().min(1).default(1),
	pageSize: z.coerce.number().int().min(1).max(100).default(25)
};

export const accountCreateSchema = z.object({
	code: accountCodeSchema,
	name: z.string().trim().min(1).max(200),
	type: z.enum(ACCOUNT_TYPES),
	subtype: accountSubtypeSchema,
	normalBalance: z.enum(NORMAL_BALANCES).optional(),
	isCash: z.boolean().optional()
});

export const accountUpdateSchema = z
	.object({
		name: z.string().trim().min(1).max(200).optional(),
		subtype: accountSubtypeSchema.optional(),
		active: z.boolean().optional(),
		isCash: z.boolean().optional()
	})
	.refine((value) => Object.keys(value).length > 0, 'Nothing to update');

export const journalListQuerySchema = z.object({
	...paginationQuerySchema,
	from: optionalQueryDate,
	to: optionalQueryDate,
	kind: z.enum(JOURNAL_KINDS).optional(),
	q: z.preprocess(
		(value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
		z.string().trim().max(200).optional()
	)
});

export const manualJournalLineSchema = z.object({
	accountId: z.string().trim().min(1).max(100),
	debit: moneySchema,
	credit: moneySchema,
	memo: z.string().trim().max(500).nullable().optional()
});

/** Shared by manual journals and opening balances. Balance and account checks run in the service. */
export const manualJournalSchema = z.object({
	entryDate: entryDateSchema,
	description: z.string().trim().min(1).max(500),
	category: z.enum(JOURNAL_CATEGORIES).optional(),
	counterparty: z.string().trim().max(200).nullable().optional(),
	lines: z.array(manualJournalLineSchema).min(2).max(200)
});

export const journalVoidSchema = z.object({
	reason: z.string().trim().min(1).max(500)
});

export const variantCostListQuerySchema = z.object({
	...paginationQuerySchema,
	q: z.preprocess(
		(value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
		z.string().trim().max(200).optional()
	)
});

export const variantCostUpdateSchema = z.object({
	items: z
		.array(
			z.object({
				variantId: z.string().trim().min(1).max(100),
				cost: moneySchema
			})
		)
		.min(1)
		.max(500)
});

export const accountingSettingsUpdateSchema = z
	.object({
		cashAccountManual: accountCodeSchema.optional(),
		cashAccountQris: accountCodeSchema.optional(),
		cashAccountIpaymu: accountCodeSchema.optional(),
		cashAccountDefault: accountCodeSchema.optional(),
		autoPost: z.boolean().optional()
	})
	.refine((value) => Object.keys(value).length > 0, 'Nothing to update');

export const reportRangeQuerySchema = z.object({
	from: optionalQueryDate,
	to: optionalQueryDate
});

export const balanceSheetQuerySchema = z.object({
	asOf: optionalQueryDate
});

export const ledgerQuerySchema = z.object({
	accountId: z.string().trim().min(1).max(100),
	from: optionalQueryDate,
	to: optionalQueryDate
});

export type AccountCreateBody = z.infer<typeof accountCreateSchema>;
export type AccountUpdateBody = z.infer<typeof accountUpdateSchema>;
export type JournalListQueryParams = z.infer<typeof journalListQuerySchema>;
export type ManualJournalBody = z.infer<typeof manualJournalSchema>;
export type JournalVoidBody = z.infer<typeof journalVoidSchema>;
export type VariantCostListQueryParams = z.infer<typeof variantCostListQuerySchema>;
export type VariantCostUpdateBody = z.infer<typeof variantCostUpdateSchema>;
export type AccountingSettingsUpdateBody = z.infer<typeof accountingSettingsUpdateSchema>;
export type ReportRangeQuery = z.infer<typeof reportRangeQuerySchema>;
export type BalanceSheetQuery = z.infer<typeof balanceSheetQuerySchema>;
export type LedgerQuery = z.infer<typeof ledgerQuerySchema>;
