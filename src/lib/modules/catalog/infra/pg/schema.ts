import { relations } from 'drizzle-orm';

import type { AccountFormField } from '#shared/account-form.ts';
import {
	type AnyPgColumn,
	boolean,
	foreignKey,
	index,
	integer,
	jsonb,
	pgSchema,
	text,
	timestamp,
	uniqueIndex
} from 'drizzle-orm/pg-core';

const shop = pgSchema('shop');

const timestamps = {
	createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull(),
	updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
		.$onUpdate(() => new Date())
		.notNull()
};

export const brands = shop.table(
	'catalog_brands',
	{
		id: text('id').primaryKey(),
		name: text('name').notNull(),
		slug: text('slug').notNull().unique(),
		logoUrl: text('logo_url'),
		description: text('description'),
		status: text('status').$type<'active' | 'inactive'>().notNull().default('active'),
		...timestamps
	},
	(table) => [index('catalog_brands_status_idx').on(table.status)]
);

export const categories = shop.table(
	'catalog_categories',
	{
		id: text('id').primaryKey(),
		name: text('name').notNull(),
		slug: text('slug').notNull().unique(),
		parentId: text('parent_id').references((): AnyPgColumn => categories.id, {
			onDelete: 'set null'
		}),
		description: text('description'),
		imageUrl: text('image_url'),
		position: integer('position').notNull().default(0),
		status: text('status').$type<'active' | 'inactive'>().notNull().default('active'),
		...timestamps
	},
	(table) => [
		index('catalog_categories_parent_idx').on(table.parentId),
		index('catalog_categories_position_idx').on(table.position)
	]
);

export const products = shop.table(
	'catalog_products',
	{
		id: text('id').primaryKey(),
		sku: text('sku').notNull().unique(),
		name: text('name').notNull(),
		slug: text('slug').notNull().unique(),
		description: text('description'),
		shortDescription: text('short_description'),
		brandId: text('brand_id').references(() => brands.id, { onDelete: 'set null' }),
		categoryId: text('category_id').references(() => categories.id, { onDelete: 'set null' }),
		status: text('status').$type<'draft' | 'active' | 'archived'>().notNull().default('draft'),
		price: integer('price').notNull(),
		compareAtPrice: integer('compare_at_price'),
		currency: text('currency').notNull().default('USD'),
		ratingAvg: integer('rating_avg').notNull().default(0),
		ratingCount: integer('rating_count').notNull().default(0),
		soldCount: integer('sold_count').notNull().default(0),
		isFeatured: boolean('is_featured').notNull().default(false),
		isNewArrival: boolean('is_new_arrival').notNull().default(false),
		isDeal: boolean('is_deal').notNull().default(false),
		dealEndsAt: timestamp('deal_ends_at', { withTimezone: true, mode: 'date' }),
		specsJson: jsonb('specs_json').$type<Record<string, unknown>>(),
		shippingInfo: text('shipping_info'),
		returnPolicy: text('return_policy'),
		// Logical reference to identity until the identity module owns its schema.
		createdBy: text('created_by'),
		...timestamps
	},
	(table) => [
		index('catalog_products_status_idx').on(table.status),
		index('catalog_products_category_idx').on(table.categoryId),
		index('catalog_products_brand_idx').on(table.brandId),
		index('catalog_products_slug_idx').on(table.slug)
	]
);

export const productImages = shop.table(
	'catalog_product_images',
	{
		id: text('id').primaryKey(),
		productId: text('product_id')
			.notNull()
			.references(() => products.id, { onDelete: 'cascade' }),
		url: text('url').notNull(),
		path: text('path'),
		alt: text('alt'),
		position: integer('position').notNull().default(0),
		...timestamps
	},
	(table) => [index('catalog_product_images_product_idx').on(table.productId)]
);

export const productOptions = shop.table(
	'catalog_product_options',
	{
		id: text('id').primaryKey(),
		productId: text('product_id')
			.notNull()
			.references(() => products.id, { onDelete: 'cascade' }),
		name: text('name').notNull(),
		position: integer('position').notNull().default(0),
		...timestamps
	},
	(table) => [index('catalog_product_options_product_idx').on(table.productId)]
);

export const productOptionValues = shop.table(
	'catalog_product_option_values',
	{
		id: text('id').primaryKey(),
		optionId: text('option_id').notNull(),
		value: text('value').notNull(),
		colorHex: text('color_hex'),
		position: integer('position').notNull().default(0),
		...timestamps
	},
	(table) => [
		index('catalog_product_option_values_option_idx').on(table.optionId),
		// Explicit name: the generated one exceeds Postgres's 63-character identifier limit.
		foreignKey({
			name: 'catalog_option_values_option_id_fk',
			columns: [table.optionId],
			foreignColumns: [productOptions.id]
		}).onDelete('cascade')
	]
);

export const productVariants = shop.table(
	'catalog_product_variants',
	{
		id: text('id').primaryKey(),
		productId: text('product_id')
			.notNull()
			.references(() => products.id, { onDelete: 'cascade' }),
		sku: text('sku').notNull().unique(),
		name: text('name').notNull(),
		price: integer('price').notNull(),
		compareAtPrice: integer('compare_at_price'),
		stock: integer('stock').notNull().default(0),
		weightGrams: integer('weight_grams'),
		status: text('status').$type<'active' | 'inactive'>().notNull().default('active'),
		optionValuesJson: jsonb('option_values_json').$type<Record<string, string>>(),
		...timestamps
	},
	(table) => [index('catalog_product_variants_product_idx').on(table.productId)]
);

export const formTemplates = shop.table('catalog_form_templates', {
	id: text('id').primaryKey(),
	name: text('name').notNull().unique(),
	description: text('description'),
	fieldsJson: jsonb('fields_json').$type<AccountFormField[]>().notNull(),
	// Logical reference to identity until the identity module owns its schema.
	createdBy: text('created_by'),
	...timestamps
});

export const productForms = shop.table(
	'catalog_product_forms',
	{
		id: text('id').primaryKey(),
		productId: text('product_id')
			.notNull()
			.references(() => products.id, { onDelete: 'cascade' }),
		// Set for linked forms (fields come from the template); null for custom forms.
		templateId: text('template_id').references(() => formTemplates.id, { onDelete: 'restrict' }),
		name: text('name').notNull(),
		description: text('description'),
		isDefault: boolean('is_default').notNull().default(false),
		position: integer('position').notNull().default(0),
		// Only for custom forms (templateId null).
		fieldsJson: jsonb('fields_json').$type<AccountFormField[]>(),
		...timestamps
	},
	(table) => [
		index('catalog_product_forms_product_position_idx').on(table.productId, table.position)
	]
);

export const inventoryMovements = shop.table(
	'catalog_inventory_movements',
	{
		id: text('id').primaryKey(),
		variantId: text('variant_id').notNull(),
		delta: integer('delta').notNull(),
		reason: text('reason').notNull(),
		referenceType: text('reference_type'),
		referenceId: text('reference_id'),
		// Logical reference to identity until the identity module owns its schema.
		adminUserId: text('admin_user_id'),
		createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull()
	},
	(table) => [
		index('catalog_inventory_movements_variant_idx').on(table.variantId),
		// Explicit name: the generated one exceeds Postgres's 63-character identifier limit.
		foreignKey({
			name: 'catalog_inventory_movements_variant_id_fk',
			columns: [table.variantId],
			foreignColumns: [productVariants.id]
		}).onDelete('cascade')
	]
);

export const brandsRelations = relations(brands, ({ many }) => ({
	products: many(products)
}));

export const categoriesRelations = relations(categories, ({ one, many }) => ({
	parent: one(categories, {
		fields: [categories.parentId],
		references: [categories.id]
	}),
	children: many(categories),
	products: many(products)
}));

export const productsRelations = relations(products, ({ one, many }) => ({
	brand: one(brands, { fields: [products.brandId], references: [brands.id] }),
	category: one(categories, { fields: [products.categoryId], references: [categories.id] }),
	images: many(productImages),
	options: many(productOptions),
	variants: many(productVariants),
	forms: many(productForms)
}));

export const productImagesRelations = relations(productImages, ({ one }) => ({
	product: one(products, { fields: [productImages.productId], references: [products.id] })
}));

export const productOptionsRelations = relations(productOptions, ({ one, many }) => ({
	product: one(products, { fields: [productOptions.productId], references: [products.id] }),
	values: many(productOptionValues)
}));

export const productOptionValuesRelations = relations(productOptionValues, ({ one }) => ({
	option: one(productOptions, {
		fields: [productOptionValues.optionId],
		references: [productOptions.id]
	})
}));

export const productVariantsRelations = relations(productVariants, ({ one, many }) => ({
	product: one(products, { fields: [productVariants.productId], references: [products.id] }),
	inventoryMovements: many(inventoryMovements)
}));

export const inventoryMovementsRelations = relations(inventoryMovements, ({ one }) => ({
	variant: one(productVariants, {
		fields: [inventoryMovements.variantId],
		references: [productVariants.id]
	})
}));

export const formTemplatesRelations = relations(formTemplates, ({ many }) => ({
	productForms: many(productForms)
}));

export const productFormsRelations = relations(productForms, ({ one }) => ({
	product: one(products, { fields: [productForms.productId], references: [products.id] }),
	template: one(formTemplates, {
		fields: [productForms.templateId],
		references: [formTemplates.id]
	})
}));
