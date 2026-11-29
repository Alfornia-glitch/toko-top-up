import { asc, eq, inArray } from 'drizzle-orm';
import type { PostgresDb } from '#db/core.ts';
import { formTemplates, productForms } from '../schema.ts';
import type { ProductFormWrite, ResolvedProductForm } from '../../../modules/products/index.ts';
import {
	groupProductForms,
	toProductFormRecords,
	type ProductFormRow
} from '../../../modules/products/server.ts';

/** The transaction handle drizzle passes to `db.transaction` on postgres-js. */
export type PostgresTransaction = Parameters<Parameters<PostgresDb['transaction']>[0]>[0];

/** Replaces a product's account forms inside the caller's transaction. */
export async function replaceProductForms(
	tx: PostgresTransaction,
	productId: string,
	forms: ProductFormWrite[],
	now: Date
): Promise<void> {
	const existing = await tx
		.select({ id: productForms.id })
		.from(productForms)
		.where(eq(productForms.productId, productId));
	await tx.delete(productForms).where(eq(productForms.productId, productId));

	const existingIds = new Set(existing.map((row) => row.id));
	const records = toProductFormRecords(forms, productId, now, existingIds);
	if (records.length) await tx.insert(productForms).values(records);
}

export function createPostgresProductFormRepository(db: PostgresDb) {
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
