// @vitest-environment node
import { createCatalogServices } from '#modules/catalog/server.ts';
import { runFormTemplateContract } from './form-templates.contract.ts';
import { createTestClock } from '../support/clock.ts';
import { createSqliteCatalogTestContext } from '../support/database.ts';

const sqlitePath = process.env.TEST_SQLITE_PATH;

if (!sqlitePath) {
	throw new Error('TEST_SQLITE_PATH is missing; run tests through pnpm run test');
}

const clock = createTestClock(new Date('2026-01-01T00:00:00.000Z'));
const { db, context } = createSqliteCatalogTestContext(sqlitePath);
const services = createCatalogServices({ provider: 'sqlite', db, clock });

runFormTemplateContract({
	formTemplates: services.formTemplates,
	products: services.products,
	clock,
	reset: context.reset
});
