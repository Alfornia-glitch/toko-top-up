<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import type { Snippet } from 'svelte';
	import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight } from '@lucide/svelte';
	import * as Table from '#lib/frontend/components/ui/table/index.ts';
	import * as Select from '#lib/frontend/components/ui/select/index.ts';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import { Skeleton } from '#lib/frontend/components/ui/skeleton/index.ts';
	import { cn } from '#lib/frontend/utils.ts';

	export type DataTableColumn = {
		key: string;
		label: string;
		sortable?: boolean;
		class?: string;
		/**
		 * How the column renders in the mobile card list (below md).
		 * - title: heading of the card (default: first column)
		 * - subtitle: muted line under the title
		 * - badge: right side of the card header row (status badges)
		 * - meta: `label: value` row (default)
		 * - actions: full-width action row at the bottom of the card
		 * - hide: not shown on mobile
		 */
		mobile?: 'title' | 'subtitle' | 'badge' | 'meta' | 'actions' | 'hide';
	};

	export type DataTableRow = Record<string, unknown>;

	let {
		columns,
		rows,
		loading = false,
		emptyMessage = m.components_data_table_empty(),
		page = 1,
		pageSize = 25,
		total = 0,
		sortKey,
		sortDir,
		onSort,
		onPageChange,
		cell
	}: {
		columns: DataTableColumn[];
		rows: DataTableRow[];
		loading?: boolean;
		emptyMessage?: string;
		page?: number;
		pageSize?: number;
		total?: number;
		sortKey?: string;
		sortDir?: 'asc' | 'desc';
		onSort?: (key: string) => void;
		onPageChange?: (page: number) => void;
		cell?: Snippet<[DataTableRow, DataTableColumn]>;
	} = $props();

	const totalPages = $derived(Math.max(1, Math.ceil(total / pageSize)));
	const from = $derived(total === 0 ? 0 : (page - 1) * pageSize + 1);
	const to = $derived(Math.min(page * pageSize, total));

	// Mobile card mode: the title falls back to the first column when none is marked.
	const titleKey = $derived(
		(columns.find((column) => column.mobile === 'title') ?? columns[0])?.key
	);
	const mobileTitle = $derived(columns.find((column) => column.key === titleKey));
	const mobileSubtitles = $derived(
		columns.filter((column) => column.key !== titleKey && column.mobile === 'subtitle')
	);
	const mobileBadges = $derived(
		columns.filter((column) => column.key !== titleKey && column.mobile === 'badge')
	);
	const mobileMeta = $derived(
		columns.filter(
			(column) =>
				column.key !== titleKey && (column.mobile === undefined || column.mobile === 'meta')
		)
	);
	const mobileActions = $derived(
		columns.filter((column) => column.key !== titleKey && column.mobile === 'actions')
	);
	const sortableColumns = $derived(columns.filter((column) => column.sortable));
	const sortLabel = $derived(sortableColumns.find((column) => column.key === sortKey)?.label);
</script>

{#snippet value(row: DataTableRow, column: DataTableColumn)}
	{#if cell}
		{@render cell(row, column)}
	{:else}
		{String(row[column.key] ?? '—')}
	{/if}
{/snippet}

<div class="space-y-3">
	{#if onSort && sortableColumns.length > 0}
		<div class="flex items-center gap-2 md:hidden">
			<Select.Root
				type="single"
				value={sortKey ?? ''}
				onValueChange={(next) => {
					if (next) onSort?.(next);
				}}
			>
				<Select.Trigger
					class="h-10 min-w-0 flex-1 justify-between"
					aria-label={m.components_data_table_sort_by()}
				>
					<span class="flex min-w-0 items-center gap-1.5">
						<span class="shrink-0 text-muted-foreground">{m.components_data_table_sort_by()}:</span>
						<span class="truncate font-medium">{sortLabel ?? ''}</span>
					</span>
				</Select.Trigger>
				<Select.Content>
					{#each sortableColumns as column (column.key)}
						<Select.Item value={column.key} label={column.label}>{column.label}</Select.Item>
					{/each}
				</Select.Content>
			</Select.Root>
			<Button
				variant="outline"
				size="icon"
				class="size-10 shrink-0"
				disabled={!sortKey}
				aria-label={m.components_data_table_sort_direction()}
				onclick={() => {
					if (sortKey) onSort?.(sortKey);
				}}
			>
				{#if sortDir === 'asc'}
					<ArrowUp />
				{:else}
					<ArrowDown />
				{/if}
			</Button>
		</div>
	{/if}

	<!-- Mobile: card list -->
	<div class="space-y-2 md:hidden">
		{#if loading}
			{#each Array(3) as _, index (index)}
				<div class="space-y-3 rounded-xl border bg-card p-4">
					<Skeleton class="h-4 w-40" />
					<Skeleton class="h-3 w-full" />
					<Skeleton class="h-3 w-2/3" />
				</div>
			{/each}
		{:else if rows.length === 0}
			<div class="rounded-xl border bg-card p-6 text-center text-sm text-muted-foreground">
				{emptyMessage}
			</div>
		{:else}
			{#each rows as row, index (String(row.id ?? index))}
				<article class="space-y-3 rounded-xl border bg-card p-4">
					<div class="flex items-start justify-between gap-3">
						<div class="min-w-0 flex-1 space-y-0.5">
							{#if mobileTitle}
								<div class="font-medium break-words">
									{@render value(row, mobileTitle)}
								</div>
							{/if}
							{#each mobileSubtitles as column (column.key)}
								<div class="truncate text-xs text-muted-foreground">
									{@render value(row, column)}
								</div>
							{/each}
						</div>
						{#if mobileBadges.length > 0}
							<div class="flex shrink-0 flex-wrap justify-end gap-1">
								{#each mobileBadges as column (column.key)}
									{@render value(row, column)}
								{/each}
							</div>
						{/if}
					</div>

					{#if mobileMeta.length > 0}
						<dl class="grid gap-1.5 text-sm">
							{#each mobileMeta as column (column.key)}
								<div class="flex items-start justify-between gap-3">
									<dt class="shrink-0 text-muted-foreground">{column.label}</dt>
									<dd class="min-w-0 text-right break-words">
										{@render value(row, column)}
									</dd>
								</div>
							{/each}
						</dl>
					{/if}

					{#if mobileActions.length > 0}
						<div class="flex flex-wrap gap-2 border-t pt-3">
							{#each mobileActions as column (column.key)}
								{@render value(row, column)}
							{/each}
						</div>
					{/if}
				</article>
			{/each}
		{/if}
	</div>

	<!-- Desktop and tablet: table -->
	<div class="hidden min-w-0 overflow-hidden rounded-lg border bg-card md:block">
		<Table.Root>
			<Table.Header>
				<Table.Row>
					{#each columns as column (column.key)}
						<Table.Head class={column.class}>
							{#if column.sortable && onSort}
								<button
									type="button"
									class="inline-flex items-center gap-1.5 hover:text-foreground"
									onclick={() => onSort(column.key)}
								>
									{column.label}
									{#if sortKey === column.key}
										{#if sortDir === 'asc'}
											<ArrowUp class="size-3.5" />
										{:else}
											<ArrowDown class="size-3.5" />
										{/if}
									{:else}
										<ArrowUpDown class="size-3.5 text-muted-foreground" />
									{/if}
								</button>
							{:else}
								{column.label}
							{/if}
						</Table.Head>
					{/each}
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#if loading}
					{#each Array(5) as _, index (index)}
						<Table.Row>
							{#each columns as column (column.key)}
								<Table.Cell>
									<Skeleton class="h-4 w-full max-w-32" />
								</Table.Cell>
							{/each}
						</Table.Row>
					{/each}
				{:else if rows.length === 0}
					<Table.Row>
						<Table.Cell colspan={columns.length} class="h-24 text-center text-muted-foreground">
							{emptyMessage}
						</Table.Cell>
					</Table.Row>
				{:else}
					{#each rows as row, index (String(row.id ?? index))}
						<Table.Row>
							{#each columns as column (column.key)}
								<Table.Cell class={cn('whitespace-nowrap', column.class)}>
									{@render value(row, column)}
								</Table.Cell>
							{/each}
						</Table.Row>
					{/each}
				{/if}
			</Table.Body>
		</Table.Root>
	</div>

	<!-- Mobile: compact pager -->
	<div class="flex items-center justify-between gap-2 text-sm text-muted-foreground md:hidden">
		<span>{m.components_data_table_range({ from, to, total })}</span>
		<div class="flex items-center gap-2">
			<Button
				variant="outline"
				size="icon"
				class="size-10"
				aria-label={m.common_previous()}
				disabled={page <= 1 || loading}
				onclick={() => onPageChange?.(page - 1)}
			>
				<ChevronLeft />
			</Button>
			<Button
				variant="outline"
				size="icon"
				class="size-10"
				aria-label={m.common_next()}
				disabled={page >= totalPages || loading}
				onclick={() => onPageChange?.(page + 1)}
			>
				<ChevronRight />
			</Button>
		</div>
	</div>

	<!-- Desktop and tablet: full pager -->
	<div
		class="hidden flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground md:flex"
	>
		<span>{m.components_data_table_range({ from, to, total })}</span>
		<div class="flex items-center gap-2">
			<Button
				variant="outline"
				size="sm"
				disabled={page <= 1 || loading}
				onclick={() => onPageChange?.(page - 1)}
			>
				<ChevronLeft class="size-4" />
				{m.common_previous()}
			</Button>
			<span>{m.common_page_of({ page, total: totalPages })}</span>
			<Button
				variant="outline"
				size="sm"
				disabled={page >= totalPages || loading}
				onclick={() => onPageChange?.(page + 1)}
			>
				{m.common_next()}
				<ChevronRight class="size-4" />
			</Button>
		</div>
	</div>
</div>
