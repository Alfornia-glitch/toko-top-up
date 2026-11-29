import { and, asc, countDistinct, eq, ne } from 'drizzle-orm';
import type { SqliteDb } from '#db/core.ts';
import { formTemplates, productForms, products } from '../schema.ts';
import type { FormTemplate, FormTemplateSummary } from '../../../modules/form-templates/index.ts';
import type { FormTemplateRepository } from '../../../modules/form-templates/server.ts';

export function createSqliteFormTemplateRepository(db: SqliteDb): FormTemplateRepository {
	return {
		async list(): Promise<FormTemplateSummary[]> {
			const rows = await db
				.select({
					id: formTemplates.id,
					name: formTemplates.name,
					description: formTemplates.description,
					fieldsJson: formTemplates.fieldsJson,
					updatedAt: formTemplates.updatedAt
				})
				.from(formTemplates)
				.orderBy(asc(formTemplates.name));

			const linkedRows = await db
				.select({
					templateId: productForms.templateId,
					value: countDistinct(productForms.productId)
				})
				.from(productForms)
				.groupBy(productForms.templateId);
			const linked = new Map(
				linkedRows.flatMap((row) => (row.templateId ? [[row.templateId, Number(row.value)]] : []))
			);

			return rows.map((row) => ({
				id: row.id,
				name: row.name,
				description: row.description,
				fieldCount: row.fieldsJson.length,
				linkedProductCount: linked.get(row.id) ?? 0,
				updatedAt: row.updatedAt
			}));
		},

		async findById(id) {
			const [row] = await db.select().from(formTemplates).where(eq(formTemplates.id, id)).limit(1);
			return row ? toTemplate(row) : null;
		},

		async findByName(name, excludeId) {
			const where = excludeId
				? and(eq(formTemplates.name, name), ne(formTemplates.id, excludeId))
				: eq(formTemplates.name, name);
			const [row] = await db
				.select({ id: formTemplates.id })
				.from(formTemplates)
				.where(where)
				.limit(1);
			return row ?? null;
		},

		async findLinkedProducts(templateId) {
			const rows = await db
				.select({ id: products.id, name: products.name })
				.from(productForms)
				.innerJoin(products, eq(productForms.productId, products.id))
				.where(eq(productForms.templateId, templateId))
				.orderBy(asc(products.name));
			// A product can hold several forms on the same template; list it once.
			return [...new Map(rows.map((row) => [row.id, row])).values()];
		},

		async insert(template: FormTemplate) {
			await db.insert(formTemplates).values({
				id: template.id,
				name: template.name,
				description: template.description,
				fieldsJson: template.fields,
				createdBy: template.createdBy,
				createdAt: template.createdAt,
				updatedAt: template.updatedAt
			});
		},

		async update(id, input) {
			const [row] = await db
				.update(formTemplates)
				.set({
					name: input.name,
					description: input.description,
					fieldsJson: input.fields,
					updatedAt: input.updatedAt
				})
				.where(eq(formTemplates.id, id))
				.returning();
			return row ? toTemplate(row) : null;
		},

		async delete(id) {
			await db.delete(formTemplates).where(eq(formTemplates.id, id));
		}
	};
}

function toTemplate(row: typeof formTemplates.$inferSelect): FormTemplate {
	return {
		id: row.id,
		name: row.name,
		description: row.description,
		fields: row.fieldsJson,
		createdBy: row.createdBy,
		createdAt: row.createdAt,
		updatedAt: row.updatedAt
	};
}
