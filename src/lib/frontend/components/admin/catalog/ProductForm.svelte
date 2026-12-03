<script lang="ts" module>
	import type { AccountFormField } from '#lib/frontend/modules/commerce/models.ts';

	export type AdminProductStatus = 'draft' | 'active' | 'archived';

	export type AdminProductImage = {
		id: string;
		url: string;
		path?: string | null;
		alt?: string | null;
		position?: number;
	};

	export type AdminProductOptionValue = {
		id: string;
		value: string;
		colorHex?: string | null;
		position?: number;
	};

	export type AdminProductOption = {
		id: string;
		name: string;
		position?: number;
		values: AdminProductOptionValue[];
	};

	export type AdminProductVariant = {
		id: string;
		sku: string;
		name: string;
		price: number;
		compareAtPrice?: number | null;
		stock: number;
		weightGrams?: number | null;
		status: 'active' | 'inactive';
		optionValuesJson?: Record<string, string> | null;
	};

	export type AdminProductForm = {
		id: string;
		templateId: string | null;
		templateName: string | null;
		name: string;
		description: string | null;
		isDefault: boolean;
		position: number;
		fields: AccountFormField[];
	};

	export type AdminProductDetail = {
		id: string;
		sku: string;
		name: string;
		slug: string;
		description: string | null;
		shortDescription: string | null;
		brandId: string | null;
		categoryId: string | null;
		status: AdminProductStatus;
		price: number;
		compareAtPrice: number | null;
		currency: string;
		isFeatured: boolean;
		isNewArrival: boolean;
		isDeal: boolean;
		dealEndsAt: string | null;
		specsJson: Record<string, unknown> | null;
		shippingInfo: string | null;
		returnPolicy: string | null;
		images: AdminProductImage[];
		options: AdminProductOption[];
		variants: AdminProductVariant[];
		forms: AdminProductForm[];
	};

	export type CatalogCategoryOption = {
		id: string;
		name: string;
		parentName?: string | null;
	};

	export type CatalogBrandOption = {
		id: string;
		name: string;
	};
</script>

<script lang="ts">
	import { statusLabel } from '#lib/frontend/i18n/index.ts';
	import { errorMessage } from '#lib/frontend/i18n/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import { LoaderCircle } from '@lucide/svelte';
	import ProductFormsField, {
		validateProductForms
	} from '#lib/frontend/components/admin/catalog/ProductFormsField.svelte';
	import type { ProductFormRow } from '#lib/frontend/components/admin/catalog/ProductFormsField.svelte';
	import ProductImagesField from '#lib/frontend/components/admin/catalog/ProductImagesField.svelte';
	import ProductOptionsEditor from '#lib/frontend/components/admin/catalog/ProductOptionsEditor.svelte';
	import ProductStockPanel from '#lib/frontend/components/admin/catalog/ProductStockPanel.svelte';
	import ProductVariantsEditor from '#lib/frontend/components/admin/catalog/ProductVariantsEditor.svelte';
	import type { ProductImageRow } from '#lib/frontend/components/admin/catalog/ProductImagesField.svelte';
	import type { ProductOptionRow } from '#lib/frontend/components/admin/catalog/ProductOptionsEditor.svelte';
	import type { ProductVariantRow } from '#lib/frontend/components/admin/catalog/ProductVariantsEditor.svelte';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import * as Card from '#lib/frontend/components/ui/card/index.ts';
	import * as Field from '#lib/frontend/components/ui/field/index.ts';
	import { Input } from '#lib/frontend/components/ui/input/index.ts';
	import * as Select from '#lib/frontend/components/ui/select/index.ts';
	import { Separator } from '#lib/frontend/components/ui/separator/index.ts';
	import { Switch } from '#lib/frontend/components/ui/switch/index.ts';
	import * as Tabs from '#lib/frontend/components/ui/tabs/index.ts';
	import { Textarea } from '#lib/frontend/components/ui/textarea/index.ts';

	let {
		product = null,
		categories = [],
		brands = []
	}: {
		product?: AdminProductDetail | null;
		categories?: CatalogCategoryOption[];
		brands?: CatalogBrandOption[];
	} = $props();

	const initial = untrack(() => {
		const current = product;

		return {
			name: current?.name ?? '',
			sku: current?.sku ?? '',
			slug: current?.slug ?? '',
			shortDescription: current?.shortDescription ?? '',
			description: current?.description ?? '',
			status: current?.status ?? 'draft',
			brandId: current?.brandId ?? 'none',
			categoryId: current?.categoryId ?? 'none',
			price: current ? String(current.price) : '',
			compareAtPrice: current?.compareAtPrice != null ? String(current.compareAtPrice) : '',
			currency: current?.currency ?? 'IDR',
			isFeatured: current?.isFeatured ?? false,
			isNewArrival: current?.isNewArrival ?? false,
			isDeal: current?.isDeal ?? false,
			dealEndsAt: toDatetimeLocal(current?.dealEndsAt ?? null),
			shippingInfo: current?.shippingInfo ?? '',
			returnPolicy: current?.returnPolicy ?? '',
			specsJson: current?.specsJson ?? null,
			images: (current?.images ?? []).map((image, index) => ({
				clientId: crypto.randomUUID(),
				id: image.id,
				url: image.url,
				path: image.path ?? null,
				alt: image.alt ?? '',
				position: image.position ?? index
			})) as ProductImageRow[],
			options: (current?.options ?? []).map((option, index) => ({
				clientId: crypto.randomUUID(),
				id: option.id,
				name: option.name,
				position: option.position ?? index,
				values: (option.values ?? []).map((value, valueIndex) => ({
					clientId: crypto.randomUUID(),
					id: value.id,
					value: value.value,
					colorHex: value.colorHex ?? '',
					position: value.position ?? valueIndex
				}))
			})) as ProductOptionRow[],
			forms: (current?.forms ?? []).map((form) => ({
				clientId: crypto.randomUUID(),
				id: form.id,
				templateId: form.templateId,
				templateName: form.templateName,
				name: form.name,
				description: form.description ?? '',
				isDefault: form.isDefault,
				fields: form.fields.map((field) => ({ ...field, options: [...field.options] }))
			})) as ProductFormRow[],
			variants: (current?.variants ?? []).map((variant) => ({
				clientId: crypto.randomUUID(),
				id: variant.id,
				sku: variant.sku,
				name: variant.name,
				price: String(variant.price),
				compareAtPrice: variant.compareAtPrice != null ? String(variant.compareAtPrice) : '',
				stock: String(variant.stock),
				weightGrams: variant.weightGrams != null ? String(variant.weightGrams) : '',
				status: variant.status === 'inactive' ? 'inactive' : 'active',
				optionValuesJson: { ...(variant.optionValuesJson ?? {}) }
			})) as ProductVariantRow[]
		};
	});

	let name = $state(initial.name);
	let sku = $state(initial.sku);
	let slug = $state(initial.slug);
	let shortDescription = $state(initial.shortDescription);
	let description = $state(initial.description);
	let status = $state<string>(initial.status);
	let brandId = $state(initial.brandId);
	let categoryId = $state(initial.categoryId);
	let price = $state(initial.price);
	let compareAtPrice = $state(initial.compareAtPrice);
	let currency = $state(initial.currency);
	let isFeatured = $state(initial.isFeatured);
	let isNewArrival = $state(initial.isNewArrival);
	let isDeal = $state(initial.isDeal);
	let dealEndsAt = $state(initial.dealEndsAt);
	let shippingInfo = $state(initial.shippingInfo);
	let returnPolicy = $state(initial.returnPolicy);
	let specsJson = $state<Record<string, unknown> | null>(initial.specsJson);
	let activeTab = $state('general');

	let images = $state<ProductImageRow[]>(initial.images);
	let options = $state<ProductOptionRow[]>(initial.options);
	let variants = $state<ProductVariantRow[]>(initial.variants);
	let forms = $state<ProductFormRow[]>(initial.forms);

	let saving = $state(false);
	let error = $state('');

	const editing = $derived(Boolean(product?.id));

	function toInt(value: string) {
		const amount = Number(value);

		return Number.isFinite(amount) && amount >= 0 ? Math.round(amount) : 0;
	}

	function toDatetimeLocal(value: string | null) {
		if (!value) return '';

		const date = new Date(value);
		if (Number.isNaN(date.getTime())) return '';

		const pad = (part: number) => String(part).padStart(2, '0');

		return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
			date.getHours()
		)}:${pad(date.getMinutes())}`;
	}

	function describeError(payload: {
		error?: string;
		details?: { formErrors?: string[]; fieldErrors?: Record<string, string[]> };
	}) {
		const base = errorMessage(payload, 'components_product_form_save_failed');
		const messages = [
			...(payload.details?.formErrors ?? []),
			...Object.values(payload.details?.fieldErrors ?? {}).flat()
		];

		return messages.length ? `${base}: ${messages.join(', ')}` : base;
	}

	function buildPayload() {
		const trimmedSlug = slug.trim();

		return {
			name: name.trim(),
			sku: sku.trim(),
			...(trimmedSlug ? { slug: trimmedSlug } : {}),
			description: description.trim() || null,
			shortDescription: shortDescription.trim() || null,
			brandId: brandId === 'none' ? null : brandId,
			categoryId: categoryId === 'none' ? null : categoryId,
			status: status as AdminProductStatus,
			price: toInt(price),
			compareAtPrice: compareAtPrice.trim() ? toInt(compareAtPrice) : null,
			currency: currency.trim().toUpperCase() || 'IDR',
			isFeatured,
			isNewArrival,
			isDeal,
			dealEndsAt: isDeal && dealEndsAt ? new Date(dealEndsAt).toISOString() : null,
			specsJson,
			shippingInfo: shippingInfo.trim() || null,
			returnPolicy: returnPolicy.trim() || null,
			images: images.map((image, index) => ({
				...(image.id ? { id: image.id } : {}),
				url: image.url,
				path: image.path || null,
				alt: image.alt.trim() || null,
				position: index
			})),
			options: options.map((option, index) => ({
				...(option.id ? { id: option.id } : {}),
				name: option.name.trim(),
				position: index,
				values: option.values.map((value, valueIndex) => ({
					...(value.id ? { id: value.id } : {}),
					value: value.value.trim(),
					colorHex: value.colorHex.trim() || null,
					position: valueIndex
				}))
			})),
			variants: variants.map((variant) => ({
				...(variant.id ? { id: variant.id } : {}),
				sku: variant.sku.trim(),
				name: variant.name.trim(),
				price: toInt(variant.price),
				compareAtPrice: variant.compareAtPrice.trim() ? toInt(variant.compareAtPrice) : null,
				stock: toInt(variant.stock),
				weightGrams: variant.weightGrams.trim() ? toInt(variant.weightGrams) : null,
				status: variant.status,
				optionValuesJson: Object.fromEntries(
					options
						.map(
							(option) => [option.name.trim(), variant.optionValuesJson[option.name] ?? ''] as const
						)
						.filter(([key, value]) => Boolean(key) && Boolean(value))
				)
			})),
			forms: forms.map((form, index) => ({
				...(form.id ? { id: form.id } : {}),
				templateId: form.templateId,
				name: form.name.trim(),
				description: form.description.trim() || null,
				isDefault: form.isDefault,
				position: index,
				// Linked forms take their fields from the template, so only custom forms send them.
				...(form.templateId ? {} : { fields: form.fields })
			}))
		};
	}

	function validate() {
		if (!name.trim()) return m.components_product_form_name_required();
		if (!sku.trim()) return m.components_product_form_sku_required();
		if (!Number.isFinite(Number(price)) || Number(price) < 0)
			return m.components_product_form_price_invalid();

		if (
			compareAtPrice.trim() &&
			(!Number.isFinite(Number(compareAtPrice)) || Number(compareAtPrice) < 0)
		) {
			return m.components_product_form_compare_invalid();
		}

		if (dealEndsAt && Number.isNaN(new Date(dealEndsAt).getTime()))
			return m.components_product_form_deal_date_invalid();

		for (const option of options) {
			if (!option.name.trim()) return m.components_product_form_option_name_required();

			for (const value of option.values) {
				if (!value.value.trim()) return m.components_product_form_option_value_required();
			}
		}

		for (const variant of variants) {
			if (!variant.sku.trim() || !variant.name.trim())
				return m.components_product_form_variant_sku_name_required();
			if (!Number.isFinite(Number(variant.price)) || Number(variant.price) < 0)
				return m.components_product_form_variant_price_invalid();
		}

		return validateProductForms(forms);
	}

	// Stock changes go through inventory adjustments, so keep the form's
	// stock in step with the server to avoid saving a stale value back.
	function syncStock(stocks: Array<{ id: string; stock: number }>) {
		for (const { id, stock } of stocks) {
			const row = variants.find((variant) => variant.id === id);
			if (row) row.stock = String(stock);
		}
	}

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		error = '';

		const validationError = validate();
		if (validationError) {
			error = validationError;
			return;
		}

		saving = true;

		try {
			const endpoint = product?.id ? `/api/admin/products/${product.id}` : '/api/admin/products';
			const response = await fetch(endpoint, {
				method: product?.id ? 'PATCH' : 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify($state.snapshot(buildPayload()))
			});
			const payload = await response.json().catch(() => ({}));

			if (!response.ok) throw new Error(describeError(payload));

			await goto('/admin/products');
		} catch (err) {
			error = errorMessage(err, 'components_product_form_save_failed');
		} finally {
			saving = false;
		}
	}
</script>

<form class="space-y-5 pb-24 md:pb-0" onsubmit={handleSubmit}>
	<div class="flex flex-wrap items-start justify-between gap-3">
		<div>
			<h1 class="text-xl font-semibold tracking-tight md:text-2xl">
				{editing ? m.components_product_form_edit_title() : m.components_product_form_new_title()}
			</h1>
			<p class="text-sm text-muted-foreground">
				{editing ? product?.name : m.components_product_form_new_description()}
			</p>
		</div>
		<div class="flex items-center gap-2 max-md:hidden">
			<Button type="button" variant="outline" href="/admin/products">{m.common_cancel()}</Button>
			<Button type="submit" disabled={saving}>
				{#if saving}
					<LoaderCircle class="size-4 animate-spin" />
				{/if}
				{saving ? m.common_saving() : m.components_product_form_save()}
			</Button>
		</div>
	</div>

	{#if error}
		<div
			class="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
			role="alert"
		>
			{error}
		</div>
	{/if}

	<Tabs.Root bind:value={activeTab}>
		<Tabs.List
			class="max-md:w-full max-md:[scrollbar-width:none] max-md:justify-start max-md:overflow-x-auto [&::-webkit-scrollbar]:hidden"
		>
			<Tabs.Trigger value="general" class="max-md:shrink-0"
				>{m.components_product_form_tab_general()}</Tabs.Trigger
			>
			<Tabs.Trigger value="images" class="max-md:shrink-0">
				{m.components_product_images_title()}{images.length ? ` (${images.length})` : ''}
			</Tabs.Trigger>
			<Tabs.Trigger value="options" class="max-md:shrink-0">
				{m.components_options_title()}{options.length ? ` (${options.length})` : ''}
			</Tabs.Trigger>
			<Tabs.Trigger value="variants" class="max-md:shrink-0">
				{m.components_variants_title()}{variants.length ? ` (${variants.length})` : ''}
			</Tabs.Trigger>
			<Tabs.Trigger value="forms" class="max-md:shrink-0">
				{m.components_product_forms_title()}{forms.length ? ` (${forms.length})` : ''}
			</Tabs.Trigger>
			{#if editing && product}
				<Tabs.Trigger value="stock" class="max-md:shrink-0"
					>{m.components_form_stock()}</Tabs.Trigger
				>
			{/if}
		</Tabs.List>

		<Tabs.Content value="general" class="mt-4">
			<Card.Root>
				<Card.Header class="max-md:px-4 max-md:pt-4">
					<Card.Title>{m.components_product_form_general_title()}</Card.Title>
					<Card.Description>
						{m.components_product_form_general_description()}
					</Card.Description>
				</Card.Header>
				<Card.Content class="space-y-5 max-md:p-4">
					<Field.Group>
						<Field.Field>
							<Field.Label for="product-name">{m.common_name()}</Field.Label>
							<Input
								id="product-name"
								bind:value={name}
								placeholder={m.components_product_form_name_placeholder()}
								required
							/>
						</Field.Field>

						<div class="grid gap-4 sm:grid-cols-2">
							<Field.Field>
								<Field.Label for="product-sku">{m.components_form_sku()}</Field.Label>
								<Input
									id="product-sku"
									bind:value={sku}
									placeholder={m.components_product_form_sku_placeholder()}
									required
								/>
							</Field.Field>

							<Field.Field>
								<Field.Label for="product-slug">{m.components_form_slug()}</Field.Label>
								<Input
									id="product-slug"
									bind:value={slug}
									placeholder={m.components_form_slug_placeholder()}
								/>
								<Field.Description>{m.components_form_slug_hint()}</Field.Description>
							</Field.Field>
						</div>

						<Field.Field>
							<Field.Label for="product-short-description"
								>{m.components_product_form_short_description()}</Field.Label
							>
							<Textarea
								id="product-short-description"
								bind:value={shortDescription}
								placeholder={m.components_product_form_short_description_placeholder()}
								rows={2}
							/>
						</Field.Field>

						<Field.Field>
							<Field.Label for="product-description">{m.common_description()}</Field.Label>
							<Textarea
								id="product-description"
								bind:value={description}
								placeholder={m.components_product_form_description_placeholder()}
								rows={5}
							/>
						</Field.Field>
					</Field.Group>

					<Separator />

					<Field.Group>
						<div class="grid gap-4 sm:grid-cols-2">
							<Field.Field>
								<Field.Label for="product-status">{m.common_status()}</Field.Label>
								<Select.Root type="single" bind:value={status}>
									<Select.Trigger id="product-status" class="w-full">
										<Select.Value placeholder={m.components_form_select_status()} />
									</Select.Trigger>
									<Select.Content>
										<Select.Item value="draft" label={statusLabel('product', 'draft')}
											>{statusLabel('product', 'draft')}</Select.Item
										>
										<Select.Item value="active" label={statusLabel('product', 'active')}
											>{statusLabel('product', 'active')}</Select.Item
										>
										<Select.Item value="archived" label={statusLabel('product', 'archived')}
											>{statusLabel('product', 'archived')}</Select.Item
										>
									</Select.Content>
								</Select.Root>
							</Field.Field>

							<Field.Field>
								<Field.Label for="product-currency">{m.components_form_currency()}</Field.Label>
								<Input
									id="product-currency"
									bind:value={currency}
									maxlength={3}
									placeholder="IDR"
									class="uppercase"
								/>
							</Field.Field>
						</div>

						<div class="grid gap-4 sm:grid-cols-2">
							<Field.Field>
								<Field.Label for="product-price">{m.common_price()}</Field.Label>
								<Input
									id="product-price"
									type="number"
									min="0"
									step="0.01"
									bind:value={price}
									placeholder="0.00"
								/>
								<Field.Description>{m.components_form_amount_in_rupiah()}</Field.Description>
							</Field.Field>

							<Field.Field>
								<Field.Label for="product-compare-price"
									>{m.components_product_form_compare_price()}</Field.Label
								>
								<Input
									id="product-compare-price"
									type="number"
									min="0"
									step="0.01"
									bind:value={compareAtPrice}
									placeholder={m.common_optional()}
								/>
								<Field.Description>{m.components_product_form_compare_hint()}</Field.Description>
							</Field.Field>
						</div>

						<div class="grid gap-4 sm:grid-cols-2">
							<Field.Field>
								<Field.Label for="product-brand">{m.common_brand()}</Field.Label>
								<Select.Root type="single" bind:value={brandId}>
									<Select.Trigger id="product-brand" class="w-full">
										<Select.Value placeholder={m.components_product_form_no_brand()} />
									</Select.Trigger>
									<Select.Content>
										<Select.Item value="none" label={m.components_product_form_no_brand()}
											>{m.components_product_form_no_brand()}</Select.Item
										>
										{#each brands as brand (brand.id)}
											<Select.Item value={brand.id} label={brand.name}>{brand.name}</Select.Item>
										{/each}
									</Select.Content>
								</Select.Root>
							</Field.Field>

							<Field.Field>
								<Field.Label for="product-category">{m.common_category()}</Field.Label>
								<Select.Root type="single" bind:value={categoryId}>
									<Select.Trigger id="product-category" class="w-full">
										<Select.Value placeholder={m.components_product_form_no_category()} />
									</Select.Trigger>
									<Select.Content>
										<Select.Item value="none" label={m.components_product_form_no_category()}
											>{m.components_product_form_no_category()}</Select.Item
										>
										{#each categories as category (category.id)}
											<Select.Item value={category.id} label={category.name}>
												{category.parentName
													? `${category.parentName} / ${category.name}`
													: category.name}
											</Select.Item>
										{/each}
									</Select.Content>
								</Select.Root>
							</Field.Field>
						</div>
					</Field.Group>

					<Separator />

					<div class="grid gap-3 sm:grid-cols-3">
						<div class="flex items-center justify-between gap-3 rounded-lg border p-3">
							<div>
								<p class="text-sm font-medium">{m.components_product_form_featured()}</p>
								<p class="text-xs text-muted-foreground">
									{m.components_product_form_featured_hint()}
								</p>
							</div>
							<Switch
								bind:checked={isFeatured}
								aria-label={m.components_product_form_featured_label()}
							/>
						</div>

						<div class="flex items-center justify-between gap-3 rounded-lg border p-3">
							<div>
								<p class="text-sm font-medium">{m.components_product_form_new_arrival()}</p>
								<p class="text-xs text-muted-foreground">
									{m.components_product_form_new_arrival_hint()}
								</p>
							</div>
							<Switch
								bind:checked={isNewArrival}
								aria-label={m.components_product_form_new_arrival()}
							/>
						</div>

						<div class="flex items-center justify-between gap-3 rounded-lg border p-3">
							<div>
								<p class="text-sm font-medium">{m.components_product_form_deal()}</p>
								<p class="text-xs text-muted-foreground">{m.components_product_form_deal_hint()}</p>
							</div>
							<Switch bind:checked={isDeal} aria-label={m.components_product_form_deal_label()} />
						</div>
					</div>

					<Field.Field>
						<Field.Label for="product-deal-ends"
							>{m.components_product_form_deal_ends()}</Field.Label
						>
						<Input
							id="product-deal-ends"
							type="datetime-local"
							bind:value={dealEndsAt}
							disabled={!isDeal}
						/>
					</Field.Field>

					<Separator />

					<Field.Group>
						<Field.Field>
							<Field.Label for="product-shipping"
								>{m.components_product_form_shipping_info()}</Field.Label
							>
							<Textarea
								id="product-shipping"
								bind:value={shippingInfo}
								placeholder={m.components_product_form_shipping_placeholder()}
								rows={3}
							/>
						</Field.Field>

						<Field.Field>
							<Field.Label for="product-returns"
								>{m.components_product_form_return_policy()}</Field.Label
							>
							<Textarea
								id="product-returns"
								bind:value={returnPolicy}
								placeholder={m.components_product_form_return_placeholder()}
								rows={3}
							/>
						</Field.Field>
					</Field.Group>
				</Card.Content>
			</Card.Root>
		</Tabs.Content>

		<Tabs.Content value="images" class="mt-4">
			<Card.Root>
				<Card.Content class="max-md:p-4">
					<ProductImagesField bind:images />
				</Card.Content>
			</Card.Root>
		</Tabs.Content>

		<Tabs.Content value="options" class="mt-4">
			<Card.Root>
				<Card.Content class="max-md:p-4">
					<ProductOptionsEditor bind:options />
				</Card.Content>
			</Card.Root>
		</Tabs.Content>

		<Tabs.Content value="variants" class="mt-4">
			<Card.Root>
				<Card.Content class="max-md:p-4">
					<ProductVariantsEditor bind:variants {options} />
				</Card.Content>
			</Card.Root>
		</Tabs.Content>

		<Tabs.Content value="forms" class="mt-4">
			<Card.Root>
				<Card.Content class="max-md:p-4">
					<ProductFormsField bind:forms />
				</Card.Content>
			</Card.Root>
		</Tabs.Content>

		{#if editing && product}
			<Tabs.Content value="stock" class="mt-4">
				<Card.Root>
					<Card.Content class="max-md:p-4">
						<ProductStockPanel productId={product.id} onstockchange={syncStock} />
					</Card.Content>
				</Card.Root>
			</Tabs.Content>
		{/if}
	</Tabs.Root>

	<div
		class="fixed inset-x-0 bottom-0 z-20 flex gap-2 border-t bg-background p-3 md:static md:z-auto md:justify-end md:p-0 md:pt-4"
	>
		<Button type="button" variant="outline" href="/admin/products" class="max-md:h-11 max-md:flex-1"
			>{m.common_cancel()}</Button
		>
		<Button type="submit" disabled={saving} class="max-md:h-11 max-md:flex-1">
			{saving ? m.common_saving() : m.components_product_form_save()}
		</Button>
	</div>
</form>
