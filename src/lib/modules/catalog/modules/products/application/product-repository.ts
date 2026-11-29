import type {
	ProductDetail,
	ProductIdentity,
	ProductListQuery,
	ProductStatus,
	ProductSummary,
	ProductWrite,
	ResolvedProductForm,
	VariantSnapshot
} from '../domain/product.ts';

export interface ProductListRecord {
	data: ProductSummary[];
	total: number;
}

export interface ProductCreateMeta {
	id: string;
	slug: string;
	now: Date;
	createdBy: string;
}

export interface ProductUpdateMeta {
	slug: string;
	now: Date;
}

export interface ProductRepository {
	list(query: ProductListQuery): Promise<ProductListRecord>;
	findDetail(id: string): Promise<ProductDetail | null>;
	findById(id: string): Promise<ProductIdentity | null>;
	findBySlug(slug: string, excludeId?: string): Promise<ProductIdentity | null>;
	findBySku(sku: string, excludeId?: string): Promise<ProductIdentity | null>;
	create(input: ProductWrite, meta: ProductCreateMeta): Promise<void>;
	update(id: string, input: ProductWrite, meta: ProductUpdateMeta): Promise<ProductDetail | null>;
	setStatus(id: string, status: ProductStatus, updatedAt: Date): Promise<ProductDetail | null>;
	findVariantSnapshots(variantIds: string[]): Promise<VariantSnapshot[]>;
	/** The ids among these that name an existing form template. */
	findExistingTemplateIds(templateIds: string[]): Promise<Set<string>>;
	/** Each product's account forms with resolved fields, ordered by position. */
	findResolvedForms(productIds: string[]): Promise<Map<string, ResolvedProductForm[]>>;
	findNames(productIds: string[]): Promise<Map<string, string>>;
	listIdsByStatus(status: ProductStatus): Promise<string[]>;
	/** Deletes the products with these ids that are archived; returns how many were removed. */
	deleteArchived(productIds: string[]): Promise<number>;
}
