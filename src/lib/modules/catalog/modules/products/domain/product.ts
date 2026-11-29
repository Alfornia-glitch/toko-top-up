import { z } from 'zod';
import {
	ACCOUNT_FORM_MAX_FIELDS,
	PRODUCT_FORMS_MAX,
	sanitizeAccountForm,
	type AccountFormField
} from '#shared/account-form.ts';

export const productStatusSchema = z.enum(['draft', 'active', 'archived']);

export const productVariantStatusSchema = z.enum(['active', 'inactive']);

const productPaginationSchema = z.object({
	page: z.coerce.number().int().min(1).default(1),
	pageSize: z.coerce.number().int().min(1).max(100).default(25),
	q: z.string().trim().max(200).optional(),
	status: z.string().trim().max(40).optional(),
	sort: z.string().trim().max(40).optional()
});

export const productListSchema = productPaginationSchema.extend({
	categoryId: z.string().trim().max(100).optional(),
	brandId: z.string().trim().max(100).optional()
});

export const productImageSchema = z.object({
	id: z.string().trim().max(100).optional(),
	url: z.string().trim().min(1).max(2000),
	path: z.string().trim().max(500).nullable().optional(),
	alt: z.string().trim().max(250).nullable().optional(),
	position: z.number().int().min(0).default(0)
});

export const productOptionValueSchema = z.object({
	id: z.string().trim().max(100).optional(),
	value: z.string().trim().min(1).max(100),
	colorHex: z.string().trim().max(20).nullable().optional(),
	position: z.number().int().min(0).default(0)
});

export const productOptionSchema = z.object({
	id: z.string().trim().max(100).optional(),
	name: z.string().trim().min(1).max(100),
	position: z.number().int().min(0).default(0),
	values: z.array(productOptionValueSchema).max(100).default([])
});

export const productVariantSchema = z.object({
	id: z.string().trim().max(100).optional(),
	sku: z.string().trim().min(1).max(100),
	name: z.string().trim().min(1).max(200),
	price: z.number().int().min(0),
	compareAtPrice: z.number().int().min(0).nullable().optional(),
	stock: z.number().int().min(0).default(0),
	weightGrams: z.number().int().min(0).nullable().optional(),
	status: productVariantStatusSchema.default('active'),
	optionValuesJson: z.record(z.string(), z.string()).nullable().optional()
});

/**
 * One account form attached to a product. A linked form (`templateId` set) takes its fields from the
 * template; a custom form carries its own `fields`. Input fields are checked here, then normalised.
 */
const productFormInputSchema = z.object({
	id: z.string().trim().max(100).optional(),
	templateId: z.string().trim().min(1).max(100).nullable().optional(),
	name: z.string().trim().min(1).max(80),
	description: z.string().trim().max(200).nullable().optional(),
	isDefault: z.boolean().default(false),
	position: z.number().int().min(0).default(0),
	fields: z.array(z.unknown()).max(ACCOUNT_FORM_MAX_FIELDS).nullable().optional()
});

export const productFormSchema = productFormInputSchema
	.refine((form) => !(form.templateId && form.fields?.length), {
		message: 'A linked form takes its fields from the template',
		path: ['fields']
	})
	.refine((form) => Boolean(form.templateId) || sanitizeAccountForm(form.fields ?? []).length > 0, {
		message: 'A custom form needs at least one valid field',
		path: ['fields']
	})
	.transform((form): ProductFormWrite => ({
		id: form.id,
		templateId: form.templateId || null,
		name: form.name,
		description: form.description || null,
		isDefault: form.isDefault,
		position: form.position,
		fields: form.templateId ? undefined : sanitizeAccountForm(form.fields)
	}));

/** `forms` is optional: omitting it leaves the product's forms unchanged (unlike `options`/`variants`). */
const productFormsSchema = z
	.array(productFormSchema)
	.max(PRODUCT_FORMS_MAX)
	.refine((forms) => forms.filter((form) => form.isDefault).length <= 1, {
		message: 'At most one form can be the default',
		path: []
	});

export const productWriteSchema = z.object({
	sku: z.string().trim().min(1).max(100),
	name: z.string().trim().min(1).max(250),
	slug: z.string().trim().min(1).max(250).optional(),
	description: z.string().trim().max(20000).nullable().optional(),
	shortDescription: z.string().trim().max(1000).nullable().optional(),
	brandId: z.string().trim().max(100).nullable().optional(),
	categoryId: z.string().trim().max(100).nullable().optional(),
	status: productStatusSchema.default('draft'),
	price: z.number().int().min(0),
	compareAtPrice: z.number().int().min(0).nullable().optional(),
	currency: z.string().trim().length(3).default('USD'),
	isFeatured: z.boolean().default(false),
	isNewArrival: z.boolean().default(false),
	isDeal: z.boolean().default(false),
	dealEndsAt: z.string().datetime().nullable().optional(),
	specsJson: z.record(z.string(), z.unknown()).nullable().optional(),
	shippingInfo: z.string().trim().max(5000).nullable().optional(),
	returnPolicy: z.string().trim().max(5000).nullable().optional(),
	images: z.array(productImageSchema).max(30).default([]),
	options: z.array(productOptionSchema).max(20).default([]),
	variants: z.array(productVariantSchema).max(500).default([]),
	forms: productFormsSchema.optional()
});

export type ProductStatus = z.infer<typeof productStatusSchema>;
export type ProductVariantStatus = z.infer<typeof productVariantStatusSchema>;
export type ProductListQuery = z.infer<typeof productListSchema>;
export type ProductWriteInput = z.input<typeof productWriteSchema>;
export type ProductWrite = z.infer<typeof productWriteSchema>;

/** A product form after validation: `fields` is set only for custom forms. */
export interface ProductFormWrite {
	id: string | undefined;
	templateId: string | null;
	name: string;
	description: string | null;
	isDefault: boolean;
	position: number;
	fields: AccountFormField[] | undefined;
}

export interface Product {
	id: string;
	sku: string;
	name: string;
	slug: string;
	description: string | null;
	shortDescription: string | null;
	brandId: string | null;
	categoryId: string | null;
	status: ProductStatus;
	price: number;
	compareAtPrice: number | null;
	currency: string;
	isFeatured: boolean;
	isNewArrival: boolean;
	isDeal: boolean;
	dealEndsAt: Date | null;
	specsJson: Record<string, unknown> | null;
	shippingInfo: string | null;
	returnPolicy: string | null;
	createdAt: Date;
	updatedAt: Date;
}

export interface ProductImage {
	id: string;
	productId: string;
	url: string;
	path: string | null;
	alt: string | null;
	position: number;
	createdAt: Date;
	updatedAt: Date;
}

export interface ProductOptionValue {
	id: string;
	optionId: string;
	value: string;
	colorHex: string | null;
	position: number;
	createdAt: Date;
	updatedAt: Date;
}

export interface ProductOption {
	id: string;
	productId: string;
	name: string;
	position: number;
	createdAt: Date;
	updatedAt: Date;
	values: ProductOptionValue[];
}

export interface ProductVariant {
	id: string;
	productId: string;
	sku: string;
	name: string;
	price: number;
	compareAtPrice: number | null;
	stock: number;
	weightGrams: number | null;
	status: ProductVariantStatus;
	optionValuesJson: Record<string, string> | null;
	createdAt: Date;
	updatedAt: Date;
}

/** An account form as the admin sees it on a product; linked forms carry their template's fields. */
export interface ProductFormDetail {
	id: string;
	templateId: string | null;
	templateName: string | null;
	name: string;
	description: string | null;
	isDefault: boolean;
	position: number;
	fields: AccountFormField[];
}

/** A product form with its fields resolved, keyed by the product it belongs to (checkout, browse). */
export interface ResolvedProductForm extends ProductFormDetail {
	productId: string;
}

export interface ProductDetail extends Product {
	brandName: string | null;
	categoryName: string | null;
	images: ProductImage[];
	options: ProductOption[];
	variants: ProductVariant[];
	forms: ProductFormDetail[];
}

export interface ProductSummary {
	id: string;
	sku: string;
	name: string;
	slug: string;
	status: ProductStatus;
	price: number;
	compareAtPrice: number | null;
	currency: string;
	isFeatured: boolean;
	updatedAt: Date;
	brandName: string | null;
	categoryName: string | null;
	imageUrl: string | null;
	stock: number;
}

export interface ProductListResult {
	data: ProductSummary[];
	page: number;
	pageSize: number;
	total: number;
}

export interface ProductIdentity {
	id: string;
}

/** Everything a cart or checkout needs to know about a variant, read in one call. */
export interface VariantSnapshot {
	variantId: string;
	sku: string;
	name: string;
	status: 'active' | 'inactive';
	price: number;
	compareAtPrice: number | null;
	stock: number;
	/** Parcel weight in grams; `null` when the merchant has not set it. */
	weightGrams: number | null;
	productId: string;
	productSlug: string;
	productName: string;
	productCurrency: string;
	brandName: string | null;
	imageUrl: string | null;
}
