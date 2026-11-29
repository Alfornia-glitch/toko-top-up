// @vitest-environment node
import { describe, test } from 'vitest';
import { createCatalogServices } from '#modules/catalog/server.ts';
import { runFormTemplateContract } from './form-templates.contract.ts';
import { createTestClock } from '../support/clock.ts';
import { createPostgresCatalogTestContext } from '../support/database.ts';

const testDatabaseUrl = process.env.TEST_DATABASE_URL;

if (testDatabaseUrl) {
	describe('form templates contract (postgres)', () => {
		const clock = createTestClock(new Date('2026-01-01T00:00:00.000Z'));
		const { db, context } = createPostgresCatalogTestContext(testDatabaseUrl);
		const services = createCatalogServices({ provider: 'postgres', db, clock });

		runFormTemplateContract({
			formTemplates: services.formTemplates,
			products: services.products,
			clock,
			reset: context.reset
		});
	});
} else {
	describe.skip('form templates contract (postgres)', () => {
		test('requires TEST_DATABASE_URL', () => {});
	});
}
