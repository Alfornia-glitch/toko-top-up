<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { LoaderCircle } from '@lucide/svelte';
	import FormFieldsEditor from '#lib/frontend/components/admin/forms/FormFieldsEditor.svelte';
	import { validateFormFields } from '#lib/frontend/components/admin/forms/form-fields.ts';
	import * as Card from '#lib/frontend/components/ui/card/index.ts';
	import * as Field from '#lib/frontend/components/ui/field/index.ts';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import { Input } from '#lib/frontend/components/ui/input/index.ts';
	import { Skeleton } from '#lib/frontend/components/ui/skeleton/index.ts';
	import { Textarea } from '#lib/frontend/components/ui/textarea/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { errorMessage } from '#lib/frontend/i18n/index.ts';
	import type { AccountFormField } from '#lib/frontend/modules/commerce/models.ts';
	import { ACCOUNT_FORM_MAX_FIELDS } from '#shared/account-form.ts';

	const isNew = $derived(page.params.id === 'new');

	let name = $state('');
	let description = $state('');
	let fields = $state<AccountFormField[]>([]);
	let loading = $state(true);
	let saving = $state(false);
	let error = $state('');

	onMount(() => {
		void load();
	});

	async function load() {
		loading = true;
		error = '';

		if (isNew) {
			loading = false;
			return;
		}

		try {
			const response = await fetch(`/api/admin/super/form-templates/${page.params.id}`);
			const payload = await response.json().catch(() => ({}));

			if (!response.ok) throw payload;

			name = payload.data.name;
			description = payload.data.description ?? '';
			fields = payload.data.fields;
		} catch (cause) {
			error = errorMessage(cause, 'admin_super_forms_load_failed');
		} finally {
			loading = false;
		}
	}

	async function save(event: SubmitEvent) {
		event.preventDefault();
		error = '';

		const trimmedName = name.trim();
		if (!trimmedName) {
			error = m.admin_super_forms_name_required();
			return;
		}

		const problem = validateFormFields(fields);
		if (problem) {
			error = problem;
			return;
		}

		saving = true;

		try {
			const response = await fetch(
				isNew
					? '/api/admin/super/form-templates'
					: `/api/admin/super/form-templates/${page.params.id}`,
				{
					method: isNew ? 'POST' : 'PUT',
					headers: { 'content-type': 'application/json' },
					body: JSON.stringify({
						name: trimmedName,
						description: description.trim() || null,
						fields
					})
				}
			);
			const payload = await response.json().catch(() => ({}));

			if (response.status === 409) {
				error = m.admin_super_forms_name_in_use();
				return;
			}
			if (!response.ok) throw payload;

			await goto('/admin/super/forms');
		} catch (cause) {
			error = errorMessage(cause, 'admin_super_forms_save_failed');
		} finally {
			saving = false;
		}
	}
</script>

<form class="space-y-6" onsubmit={save}>
	<div class="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-start md:justify-between">
		<div>
			<h1 class="text-xl font-semibold tracking-tight md:text-2xl">
				{isNew ? m.admin_super_forms_new_title() : m.admin_super_forms_edit_title()}
			</h1>
			<p class="text-sm text-muted-foreground">{m.admin_super_forms_editor_desc()}</p>
		</div>
		<div class="flex items-center gap-2 max-md:[&>*]:h-10 max-md:[&>*]:flex-1">
			<Button type="button" variant="outline" href="/admin/super/forms">
				{m.common_back()}
			</Button>
			<Button type="submit" disabled={loading || saving}>
				{#if saving}
					<LoaderCircle class="size-4 animate-spin" />
				{/if}
				{saving ? m.common_saving() : m.admin_super_forms_save()}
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

	{#if loading}
		<Skeleton class="h-64 w-full rounded-xl" />
	{:else}
		<Card.Root>
			<Card.Header>
				<Card.Title>{m.admin_super_forms_details_title()}</Card.Title>
			</Card.Header>
			<Card.Content>
				<Field.Group>
					<Field.Field>
						<Field.Label for="form-template-name">{m.admin_super_forms_name()}</Field.Label>
						<Input
							id="form-template-name"
							bind:value={name}
							maxlength={80}
							placeholder={m.admin_super_forms_name_placeholder()}
							required
						/>
					</Field.Field>
					<Field.Field>
						<Field.Label for="form-template-description">{m.common_description()}</Field.Label>
						<Textarea
							id="form-template-description"
							bind:value={description}
							maxlength={200}
							rows={2}
						/>
						<Field.Description>{m.admin_super_forms_description_hint()}</Field.Description>
					</Field.Field>
				</Field.Group>
			</Card.Content>
		</Card.Root>

		<Card.Root>
			<Card.Header>
				<Card.Title>{m.admin_super_forms_fields_title()}</Card.Title>
				<Card.Description>{m.admin_super_forms_fields_desc()}</Card.Description>
			</Card.Header>
			<Card.Content>
				<FormFieldsEditor bind:fields max={ACCOUNT_FORM_MAX_FIELDS} />
			</Card.Content>
		</Card.Root>
	{/if}
</form>
