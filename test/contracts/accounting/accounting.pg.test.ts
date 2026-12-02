// @vitest-environment node
import { describe, test } from 'vitest';
import { createPostgresDb } from '#db/core.ts';
import { createPostgresAccountingRepository } from '#modules/accounting/infra/pg/accounting-repository.ts';
import {
	accountingAccounts,
	accountingJournalLines,
	accountingJournals,
	accountingSequences,
	accountingSettings,
	accountingVariantCosts
} from '#modules/accounting/infra/pg/schema.ts';
import { createTestClock } from '../support/clock.ts';
import { runAccountingContract } from './accounting.contract.ts';

const testDatabaseUrl = process.env.TEST_DATABASE_URL;

if (testDatabaseUrl) {
	describe('accounting contract (postgres)', () => {
		const clock = createTestClock(new Date('2026-03-15T03:00:00.000Z'));
		const { db } = createPostgresDb(testDatabaseUrl);
		const repository = createPostgresAccountingRepository(db);

		async function reset() {
			for (const table of [
				accountingJournalLines,
				accountingJournals,
				accountingSequences,
				accountingVariantCosts,
				accountingSettings,
				accountingAccounts
			]) {
				await db.delete(table);
			}
		}

		runAccountingContract({ repository, clock, reset });
	});
} else {
	describe.skip('accounting contract (postgres)', () => {
		test('requires TEST_DATABASE_URL', () => {});
	});
}
