<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { Save } from '@lucide/svelte';
	import type { AccountingPage, VariantCost } from '#modules/accounting/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import ErrorAlert from '#lib/frontend/components/admin/accounting/ErrorAlert.svelte';
	import {
		accountingFetch,
		buildQuery,
		failure,
		money
	} from '#lib/frontend/components/admin/accounting/format.ts';
	import DataTable from '#lib/frontend/components/admin/DataTable.svelte';
	import { formatPercent } from '#lib/frontend/modules/commerce/format.ts';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import * as Card from '#lib/frontend/components/ui/card/index.ts';
	import { Input } from '#lib/frontend/components/ui/input/index.ts';
	import { Label } from '#lib/frontend/components/ui/label/index.ts';

	const pageSize = 25;

	const columns = $derived([
		{ key: 'product', label: m.admin_accounting_costs_product(), mobile: 'title' as const },
		{ key: 'sku', label: m.admin_accounting_costs_sku(), mobile: 'subtitle' as const },
		{
			key: 'price',
			label: m.admin_accounting_costs_price(),
			class: 'text-right',
			mobile: 'meta' as const
		},
		{
			key: 'cost',
			label: m.admin_accounting_costs_cost(),
			class: 'text-right',
			mobile: 'meta' as const
		},
		{
			key: 'margin',
			label: m.admin_accounting_costs_margin(),
			class: 'text-right',
			mobile: 'meta' as const
		}
	]);

	let rows = $state<(VariantCost & { id: string })[]>([]);
	let loading = $state(true);
	let error = $state('');
	let saving = $state(false);
	let q = $state('');
	let page = $state(1);
	let total = $state(0);
	/** Edited cost text by variant id; survives paging and reloads until saved. */
	let edits = $state<Record<string, string>>({});
	/** Last known saved cost for every variant seen, to tell real changes from untouched rows. */
	let original = $state<Record<string, number | null>>({});
	let searchTimer: ReturnType<typeof setTimeout> | undefined;

	function parsed(value: string | undefined): number | null {
		if (value === undefined || value.trim() === '') return null;
		const n = Number(value);
		return Number.isInteger(n) && n >= 0 ? n : null;
	}

	const dirtyItems = $derived(
		Object.entries(edits).flatMap(([variantId, text]) => {
			const cost = parsed(text);
			return cost !== null && cost !== (original[variantId] ?? null) ? [{ variantId, cost }] : [];
		})
	);

	onMount(() => {
		void load();
	});

	onDestroy(() => {
		if (searchTimer) clearTimeout(searchTimer);
	});

	async function load() {
		loading = true;
		error = '';
		try {
			const payload = await accountingFetch<AccountingPage<VariantCost>>(
				`costs${buildQuery({ page, pageSize, q: q.trim() })}`
			);
			const data = payload.data ?? [];
			rows = data.map((row) => ({ ...row, id: row.variantId }));
			total = Number(payload.total ?? 0);
			for (const row of data) original[row.variantId] = row.cost;
		} catch (err) {
			error = failure(err, 'admin_accounting_load_failed');
		} finally {
			loading = false;
		}
	}

	function handleSearch() {
		if (searchTimer) clearTimeout(searchTimer);
		searchTimer = setTimeout(() => {
			page = 1;
			void load();
		}, 300);
	}

	function shown(row: VariantCost): string {
		return edits[row.variantId] ?? (row.cost === null ? '' : String(row.cost));
	}

	function margin(row: VariantCost): string {
		const cost = parsed(shown(row));
		if (cost === null || row.price <= 0) return '—';
		return formatPercent((row.price - cost) / row.price, 1);
	}

	function isDirty(variantId: string): boolean {
		return dirtyItems.some((item) => item.variantId === variantId);
	}

	async function save() {
		saving = true;
		try {
			await accountingFetch('costs', { method: 'PUT', body: { items: dirtyItems } });
			toast.success(m.admin_accounting_costs_saved({ count: dirtyItems.length }));
			edits = {};
			await load();
		} catch (err) {
			toast.error(failure(err, 'admin_accounting_costs_save_failed'));
		} finally {
			saving = false;
		}
	}
</script>

<div class="space-y-6">
	<div class="flex flex-wrap items-start justify-between gap-3">
		<div>
			<h1 class="text-xl font-semibold tracking-tight md:text-2xl">
				{m.admin_accounting_costs_title()}
			</h1>
			<p class="text-sm text-muted-foreground">{m.admin_accounting_costs_subtitle()}</p>
		</div>
		<Button onclick={save} disabled={dirtyItems.length === 0 || saving}>
			<Save class="size-4" />
			{saving ? m.admin_accounting_saving() : m.common_save_changes()}
			{#if dirtyItems.length > 0}({dirtyItems.length}){/if}
		</Button>
	</div>

	<ErrorAlert message={error} />

	<Card.Root>
		<Card.Content class="space-y-1.5">
			<Label for="cost-search">{m.common_search()}</Label>
			<Input
				id="cost-search"
				bind:value={q}
				oninput={handleSearch}
				placeholder={m.admin_accounting_costs_search_placeholder()}
				class="w-full max-w-md"
			/>
		</Card.Content>
	</Card.Root>

	<DataTable
		{columns}
		rows={rows as unknown as Record<string, unknown>[]}
		{loading}
		emptyMessage={m.admin_accounting_costs_empty()}
		{page}
		{pageSize}
		{total}
		onPageChange={(next) => {
			page = next;
			void load();
		}}
	>
		{#snippet cell(row, column)}
			{@const variant = row as unknown as VariantCost}
			{#if column.key === 'product'}
				<div class="min-w-0">
					<p class="font-medium">{variant.productName}</p>
					{#if variant.name && variant.name !== variant.productName}
						<p class="text-xs text-muted-foreground">{variant.name}</p>
					{/if}
				</div>
			{:else if column.key === 'sku'}
				<span class="font-mono text-xs text-muted-foreground">{variant.sku}</span>
			{:else if column.key === 'price'}
				<span class="tabular-nums">{money(variant.price)}</span>
			{:else if column.key === 'cost'}
				<Input
					type="number"
					inputmode="numeric"
					min="0"
					step="1"
					class={`ml-auto w-36 text-right tabular-nums ${isDirty(variant.variantId) ? 'border-primary' : ''}`}
					aria-label={m.admin_accounting_costs_cost()}
					value={shown(variant)}
					oninput={(event) => (edits[variant.variantId] = event.currentTarget.value)}
				/>
			{:else if column.key === 'margin'}
				<span class="tabular-nums">{margin(variant)}</span>
			{/if}
		{/snippet}
	</DataTable>
</div>
