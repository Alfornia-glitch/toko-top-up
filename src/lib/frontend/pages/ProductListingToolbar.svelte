<script lang="ts">
	import type { Snippet } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import type { ProductQuery } from '#lib/frontend/modules/commerce/products.ts';
	import * as Sheet from '#lib/frontend/components/ui/sheet/index.ts';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import { LayoutGrid, List, SlidersHorizontal } from '@lucide/svelte';

	type SortValue = NonNullable<ProductQuery['sort']>;

	let {
		sort,
		isList,
		gridHref,
		listHref,
		onSort,
		filters
	}: {
		sort: SortValue;
		isList: boolean;
		gridHref: string;
		listHref: string;
		onSort: (value: SortValue) => void;
		filters: Snippet;
	} = $props();

	const imgSelectIcon = '/assets/2ea59.svg';
</script>

<!-- Mobile-only sticky toolbar: Filter, sort and grid/list toggle on one 40px row. -->
<div
	class="sticky top-14 z-30 -mx-4 flex w-[calc(100%+2rem)] items-center gap-2 border-b border-border bg-card px-4 py-2 md:hidden"
	data-name="Mobile listing toolbar"
>
	<Sheet.Root>
		<Sheet.Trigger>
			{#snippet child({ props })}
				<Button variant="outline" class="h-10 shrink-0 gap-2 px-3" {...props}>
					<SlidersHorizontal class="size-4" />
					{m.common_filter()}
				</Button>
			{/snippet}
		</Sheet.Trigger>
		<Sheet.Content side="left" class="w-full overflow-y-auto p-4 sm:max-w-sm">
			<Sheet.Header class="pr-10">
				<Sheet.Title>{m.common_filters()}</Sheet.Title>
			</Sheet.Header>
			{@render filters()}
		</Sheet.Content>
	</Sheet.Root>

	<div class="relative min-w-0 flex-1">
		<select
			aria-label={m.common_sort()}
			class="h-10 w-full cursor-pointer appearance-none rounded-lg border border-border bg-background pr-8 pl-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
			value={sort}
			onchange={(event) => onSort(event.currentTarget.value as SortValue)}
		>
			<option value="recommended">{m.storefront_listing_sort_recommended()}</option>
			<option value="popular">{m.storefront_listing_sort_popular()}</option>
			<option value="price_asc">{m.storefront_listing_sort_price_asc()}</option>
			<option value="price_desc">{m.storefront_listing_sort_price_desc()}</option>
			<option value="newest">{m.storefront_listing_sort_newest()}</option>
		</select>
		<span
			aria-hidden="true"
			class="pointer-events-none absolute top-1/2 right-2.5 block size-4 -translate-y-1/2 bg-foreground mask-no-repeat"
			style="mask-image: url('{imgSelectIcon}')"
		></span>
	</div>

	<div
		class="flex h-10 shrink-0 items-center gap-0.5 rounded-lg border border-border bg-background p-0.5"
	>
		<a
			href={gridHref}
			aria-label={m.storefront_listing_view_grid()}
			aria-current={isList ? undefined : 'page'}
			class={`flex size-9 items-center justify-center rounded-md ${isList ? '' : 'bg-muted'}`}
		>
			<LayoutGrid class={`size-4 ${isList ? 'opacity-50' : ''}`} aria-hidden="true" />
		</a>
		<a
			href={listHref}
			aria-label={m.storefront_listing_view_list()}
			aria-current={isList ? 'page' : undefined}
			class={`flex size-9 items-center justify-center rounded-md ${isList ? 'bg-muted' : ''}`}
		>
			<List class={`size-4 ${isList ? '' : 'opacity-50'}`} aria-hidden="true" />
		</a>
	</div>
</div>
