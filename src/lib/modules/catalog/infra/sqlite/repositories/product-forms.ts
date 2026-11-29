import { asc, eq, inArray } from 'drizzle-orm';
import type { SqliteDb } from '#db/core.ts';
import { formTemplates, productForms } from '../schema.ts';
import type { ProductFormWrite, ResolvedProductForm } from '../../../modules/products/index.ts';
import {
	groupProductForms,
	toProductFormRecords,
	type ProductFormRow
} from '../../../modules/products/server.ts';

/** The transaction handle drizzle passes to `db.transaction` on better-sqlite3. */
export type SqliteTransaction = Parameters<Parameters<SqliteDb['transaction']>[0]>[0];

/**
 * Replaces a product's account forms inside the caller's transaction. Product writes call this
 * in the same transaction as the product itself. The callback is synchronous: no `await` here.
 */
export function replaceProductForms(
	tx: SqliteTransaction,
	productId: string,
	forms: ProductFormWrite[],
	now: Date
): void {
	const existing = tx
		.select({ id: productForms.id })
		.from(productForms)
		.where(eq(productForms.productId, productId))
		.all();
	tx.delete(productForms).where(eq(productForms.productId, productId)).run();

	const existingIds = new Set(existing.map((row) => row.id));
	const records = toProductFormRecords(forms, productId, now, existingIds);
	if (records.length) tx.insert(productForms).values(records).run();
}

export function createSqliteProductFormRepository(db: SqliteDb) {
	return {
		/** Resolved forms for these products, ordered by position. Products without forms are absent. */
		async listByProductIds(productIds: string[]): Promise<Map<string, ResolvedProductForm[]>> {
			if (!productIds.length) return new Map();

			const rows: ProductFormRow[] = await db
				.select({
					id: productForms.id,
					productId: productForms.productId,
					templateId: productForms.templateId,
					templateName: formTemplates.name,
					templateFields: formTemplates.fieldsJson,
					name: productForms.name,
					description: productForms.description,
					isDefault: productForms.isDefault,
					position: productForms.position,
					fieldsJson: productForms.fieldsJson
				})
				.from(productForms)
				.leftJoin(formTemplates, eq(productForms.templateId, formTemplates.id))
				.where(inArray(productForms.productId, productIds))
				.orderBy(asc(productForms.position), asc(productForms.createdAt));

			return groupProductForms(rows);
		}
	};
}
