<script lang="ts">
	import { onMount } from 'svelte';
	import { Pencil, Plus, Trash2 } from '@lucide/svelte';
	import DataTable, { type DataTableColumn } from '#lib/frontend/components/admin/DataTable.svelte';
	import * as AlertDialog from '#lib/frontend/components/ui/alert-dialog/index.ts';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { errorMessage } from '#lib/frontend/i18n/index.ts';
	import { formatDateTime } from '#lib/frontend/modules/commerce/format.ts';

	type TemplateRow = {
		id: string;
		name: string;
		description: string | null;
		fieldCount: number;
		linkedProductCount: number;
		updatedAt: string;
	};

	const columns = $derived<DataTableColumn[]>([
		{ key: 'name', label: m.common_name(), mobile: 'title' },
		{ key: 'fieldCount', label: m.admin_super_forms_col_fields(), mobile: 'meta' },
		{ key: 'linkedProductCount', label: m.admin_super_forms_col_products(), mobile: 'meta' },
		{ key: 'updatedAt', label: m.admin_super_col_updated(), mobile: 'meta' },
		{ key: 'actions', label: '', class: 'text-right', mobile: 'actions' }
	]);

	let templates = $state<TemplateRow[]>([]);
	let loading = $state(true);
	let error = $state('');

	let deleteOpen = $state(false);
	let deleting = $state(false);
	let deletingTemplate = $state<TemplateRow | null>(null);
	let deleteError = $state('');

	onMount(() => {
		void load();
	});

	async function load() {
		loading = true;
		error = '';

		try {
			const response = await fetch('/api/admin/super/form-templates');
			const payload = await response.json().catch(() => ({}));

			if (!response.ok) throw payload;

			templates = payload.data ?? [];
		} catch (cause) {
			error = errorMessage(cause, 'admin_super_forms_load_failed');
		} finally {
			loading = false;
		}
	}

	function findTemplate(row: Record<string, unknown>) {
		return templates.find((template) => template.id === String(row.id));
	}

	function openDelete(row: Record<string, unknown>) {
		const template = findTemplate(row);
		if (!template) return;

		deletingTemplate = template;
		deleteError = '';
		deleteOpen = true;
	}

	async function confirmDelete() {
		if (!deletingTemplate) return;

		deleting = true;
		deleteError = '';

		try {
			const response = await fetch(`/api/admin/super/form-templates/${deletingTemplate.id}`, {
				method: 'DELETE'
			});
			const payload = await response.json().catch(() => ({}));

			if (response.status === 409) {
				// The server lists the products still linked to this form; show them so the admin knows what to detach.
				const products: Array<{ name: string }> = payload.details?.products ?? [];
				deleteError = m.admin_super_forms_in_use({
					products: products.map((product) => product.name).join(', ')
				});
				return;
			}
			if (!response.ok) throw payload;

			deleteOpen = false;
			deletingTemplate = null;
			await load();
		} catch (cause) {
			deleteError = errorMessage(cause, 'admin_super_forms_delete_failed');
		} finally {
			deleting = false;
		}
	}
</script>

<div class="space-y-6">
	<div class="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-start md:justify-between">
		<div>
			<h1 class="text-xl font-semibold tracking-tight md:text-2xl">
				{m.admin_super_forms_title()}
			</h1>
			<p class="text-sm text-muted-foreground">{m.admin_super_forms_desc()}</p>
		</div>
		<Button href="/admin/super/forms/new" class="h-10 w-full md:h-9 md:w-auto">
			<Plus class="size-4" />
			{m.admin_super_forms_new()}
		</Button>
	</div>

	{#if error}
		<div
			class="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
			role="alert"
		>
			{error}
		</div>
	{/if}

	<DataTable
		{columns}
		rows={templates as unknown as Record<string, unknown>[]}
		{loading}
		emptyMessage={m.admin_super_forms_empty()}
		pageSize={Math.max(1, templates.length)}
		total={templates.length}
	>
		{#snippet cell(row, column)}
			{#if column.key === 'name'}
				<a href={`/admin/super/forms/${String(row.id)}`} class="font-medium hover:underline">
					{String(row.name ?? '')}
				</a>
			{:else if column.key === 'fieldCount' || column.key === 'linkedProductCount'}
				<span class="text-muted-foreground">{String(row[column.key] ?? 0)}</span>
			{:else if column.key === 'updatedAt'}
				<span class="text-muted-foreground"
					>{formatDateTime(String(row.updatedAt ?? '')) || m.common_dash()}</span
				>
			{:else if column.key === 'actions'}
				<div class="flex justify-end gap-1">
					<Button
						variant="ghost"
						size="icon-sm"
						href={`/admin/super/forms/${String(row.id)}`}
						aria-label={m.common_edit()}
					>
						<Pencil class="size-4" />
					</Button>
					<Button
						variant="ghost"
						size="icon-sm"
						class="text-destructive hover:bg-destructive/10"
						aria-label={m.common_delete()}
						onclick={() => openDelete(row)}
					>
						<Trash2 class="size-4" />
					</Button>
				</div>
			{:else}
				{String(row[column.key] ?? m.common_dash())}
			{/if}
		{/snippet}
	</DataTable>
</div>

<AlertDialog.Root bind:open={deleteOpen}>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>{m.admin_super_forms_delete_title()}</AlertDialog.Title>
			<AlertDialog.Description>
				{m.admin_super_forms_delete_desc({ name: deletingTemplate?.name ?? '' })}
			</AlertDialog.Description>
		</AlertDialog.Header>

		{#if deleteError}
			<div
				class="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
				role="alert"
			>
				{deleteError}
			</div>
		{/if}

		<AlertDialog.Footer>
			<AlertDialog.Cancel>{m.common_cancel()}</AlertDialog.Cancel>
			<Button
				type="button"
				class="bg-destructive text-white hover:bg-destructive/90"
				disabled={deleting}
				onclick={confirmDelete}
			>
				{deleting ? m.common_deleting() : m.common_delete()}
			</Button>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
