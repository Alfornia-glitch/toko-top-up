<script lang="ts" module>
	import { m } from '#lib/paraglide/messages.js';
	import type { AccountFormField } from '#lib/frontend/modules/commerce/models.ts';
	import { validateFormFields } from '#lib/frontend/components/admin/forms/form-fields.ts';

	/** One account form on a product. Linked forms (`templateId` set) show the template's fields read-only. */
	export type ProductFormRow = {
		clientId: string;
		id?: string;
		templateId: string | null;
		templateName: string | null;
		name: string;
		description: string;
		isDefault: boolean;
		fields: AccountFormField[];
	};

	/** Returns a translated problem with the product's forms, or an empty string when they can be saved. */
	export function validateProductForms(forms: ProductFormRow[]): string {
		for (const form of forms) {
			if (!form.name.trim()) return m.components_product_forms_name_required();
			if (!form.templateId) {
				const problem = validateFormFields(form.fields);
				if (problem) return `${form.name.trim()}: ${problem}`;
			}
		}

		return '';
	}
</script>

<script lang="ts">
	import { onMount } from 'svelte';
	import { ArrowDown, ArrowUp, Plus, Trash2 } from '@lucide/svelte';
	import { errorMessage } from '#lib/frontend/i18n/index.ts';
	import FormFieldsEditor from '#lib/frontend/components/admin/forms/FormFieldsEditor.svelte';
	import { fieldTypeLabel } from '#lib/frontend/components/admin/forms/form-fields.ts';
	import * as Card from '#lib/frontend/components/ui/card/index.ts';
	import * as Field from '#lib/frontend/components/ui/field/index.ts';
	import * as RadioGroup from '#lib/frontend/components/ui/radio-group/index.ts';
	import * as Select from '#lib/frontend/components/ui/select/index.ts';
	import { Badge } from '#lib/frontend/components/ui/badge/index.ts';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import { Input } from '#lib/frontend/components/ui/input/index.ts';
	import { Skeleton } from '#lib/frontend/components/ui/skeleton/index.ts';
	import { Textarea } from '#lib/frontend/components/ui/textarea/index.ts';
	import { PRODUCT_FORMS_MAX } from '#shared/account-form.ts';

	type TemplateOption = {
		id: string;
		name: string;
		description: string | null;
		fieldCount: number;
	};

	let { forms = $bindable([]) }: { forms?: ProductFormRow[] } = $props();

	let templates = $state<TemplateOption[]>([]);
	let templatesLoading = $state(true);
	let templatesError = $state('');
	let attaching = $state(false);
	let error = $state('');

	const canAdd = $derived(forms.length < PRODUCT_FORMS_MAX);
	const defaultKey = $derived(forms.find((form) => form.isDefault)?.clientId ?? '');
	const available = $derived(
		templates.filter((template) => !forms.some((form) => form.templateId === template.id))
	);

	onMount(() => {
		void loadTemplates();
	});

	async function loadTemplates() {
		templatesLoading = true;
		templatesError = '';

		try {
			const response = await fetch('/api/admin/form-templates');
			const payload = await response.json().catch(() => ({}));

			if (!response.ok) throw payload;

			templates = payload.data ?? [];
		} catch (cause) {
			templatesError = errorMessage(cause, 'components_product_forms_load_failed');
		} finally {
			templatesLoading = false;
		}
	}

	/** The first form on an empty list becomes the default so the buyer has a preselected choice. */
	function addCustom() {
		if (!canAdd) return;

		forms.push({
			clientId: crypto.randomUUID(),
			templateId: null,
			templateName: null,
			name: '',
			description: '',
			isDefault: forms.length === 0,
			fields: []
		});
	}

	async function attach(templateId: string) {
		const template = available.find((option) => option.id === templateId);
		if (!template || !canAdd || attaching) return;

		attaching = true;
		error = '';

		try {
			const response = await fetch(`/api/admin/form-templates/${template.id}`);
			const payload = await response.json().catch(() => ({}));

			if (!response.ok) throw payload;

			forms.push({
				clientId: crypto.randomUUID(),
				templateId: template.id,
				templateName: template.name,
				name: template.name,
				description: template.description ?? '',
				isDefault: forms.length === 0,
				fields: payload.data.fields
			});
		} catch (cause) {
			error = errorMessage(cause, 'components_product_forms_attach_failed');
		} finally {
			attaching = false;
		}
	}

	function detach(form: ProductFormRow) {
		// Copy the template fields so the product owns them; the link to the template is dropped.
		form.fields = form.fields.map((field) => ({ ...field, options: [...field.options] }));
		form.templateId = null;
		form.templateName = null;
	}

	function setDefault(clientId: string) {
		for (const form of forms) form.isDefault = form.clientId === clientId;
	}

	function move(index: number, delta: number) {
		const target = index + delta;
		if (target < 0 || target >= forms.length) return;
		const [row] = forms.splice(index, 1);
		forms.splice(target, 0, row);
	}

	function remove(index: number) {
		forms.splice(index, 1);
	}
</script>

<div class="space-y-4">
	<div>
		<p class="text-sm text-muted-foreground">{m.components_product_forms_helper()}</p>
	</div>

	{#if forms.length === 0}
		<div class="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
			{m.components_product_forms_empty()}
		</div>
	{:else}
		<RadioGroup.Root value={defaultKey} onValueChange={setDefault} class="gap-3">
			{#each forms as form, index (form.clientId)}
				{@const prefix = `product-form-${form.clientId}`}
				<Card.Root class="gap-4 py-4">
					<Card.Content class="grid gap-4 px-4">
						<div class="flex flex-wrap items-center justify-between gap-2">
							<div class="flex items-center gap-2">
								<RadioGroup.Item id="{prefix}-default" value={form.clientId} />
								<Field.Label for="{prefix}-default" class="font-normal">
									{m.components_product_forms_default()}
								</Field.Label>
								<Badge variant="secondary">
									{form.templateId
										? m.components_product_forms_kind_linked()
										: m.components_product_forms_kind_custom()}
								</Badge>
							</div>
							<div class="flex items-center gap-1">
								<Button
									type="button"
									variant="ghost"
									size="icon-sm"
									aria-label={m.components_product_forms_move_up()}
									disabled={index === 0}
									onclick={() => move(index, -1)}
								>
									<ArrowUp class="size-4" />
								</Button>
								<Button
									type="button"
									variant="ghost"
									size="icon-sm"
									aria-label={m.components_product_forms_move_down()}
									disabled={index === forms.length - 1}
									onclick={() => move(index, 1)}
								>
									<ArrowDown class="size-4" />
								</Button>
								<Button
									type="button"
									variant="ghost"
									size="icon-sm"
									class="text-destructive hover:bg-destructive/10"
									aria-label={m.components_product_forms_remove()}
									onclick={() => remove(index)}
								>
									<Trash2 class="size-4" />
								</Button>
							</div>
						</div>

						<div class="grid gap-4 sm:grid-cols-2">
							<Field.Field>
								<Field.Label for="{prefix}-name">{m.components_product_forms_name()}</Field.Label>
								<Input
									id="{prefix}-name"
									bind:value={form.name}
									maxlength={80}
									placeholder={m.components_product_forms_name_placeholder()}
								/>
							</Field.Field>
							<Field.Field>
								<Field.Label for="{prefix}-description">{m.common_description()}</Field.Label>
								<Textarea
									id="{prefix}-description"
									bind:value={form.description}
									maxlength={200}
									rows={2}
								/>
							</Field.Field>
						</div>

						{#if form.templateId}
							<div class="space-y-3 rounded-lg bg-muted/40 p-3">
								<div class="flex flex-wrap items-center justify-between gap-2">
									<p class="text-sm font-medium">
										{m.components_product_forms_template_label({ name: form.templateName ?? '' })}
									</p>
									<Button type="button" variant="outline" size="sm" onclick={() => detach(form)}>
										{m.components_product_forms_detach()}
									</Button>
								</div>
								<p class="text-xs text-muted-foreground">
									{m.components_product_forms_template_fields()}
								</p>
								<ul class="divide-y rounded-md border bg-card text-sm">
									{#each form.fields as field (field.id)}
										<li class="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
											<span>
												{field.label}
												{#if field.required}
													<span class="text-destructive">*</span>
												{/if}
											</span>
											<span class="text-xs text-muted-foreground">{fieldTypeLabel(field.type)}</span
											>
										</li>
									{/each}
								</ul>
							</div>
						{:else}
							<FormFieldsEditor bind:fields={form.fields} />
						{/if}
					</Card.Content>
				</Card.Root>
			{/each}
		</RadioGroup.Root>
	{/if}

	{#if error}
		<div
			class="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
			role="alert"
		>
			{error}
		</div>
	{/if}

	<div class="flex flex-wrap items-end gap-3 border-t pt-4">
		<div class="min-w-56 flex-1 space-y-2">
			<span class="text-sm font-medium">{m.components_product_forms_attach_label()}</span>
			{#if templatesLoading}
				<Skeleton class="h-9 w-full rounded-md" />
			{:else if templatesError}
				<p class="text-sm text-destructive" role="alert">{templatesError}</p>
			{:else}
				<Select.Root
					type="single"
					value=""
					onValueChange={(value) => void attach(value)}
					disabled={!canAdd || attaching || available.length === 0}
				>
					<Select.Trigger class="w-full" aria-label={m.components_product_forms_attach_label()}>
						{available.length === 0
							? m.components_product_forms_no_templates()
							: m.components_product_forms_attach_placeholder()}
					</Select.Trigger>
					<Select.Content>
						{#each available as template (template.id)}
							<Select.Item value={template.id} label={template.name}>
								{template.name}
							</Select.Item>
						{/each}
					</Select.Content>
				</Select.Root>
			{/if}
		</div>
		<Button type="button" variant="outline" onclick={addCustom} disabled={!canAdd}>
			<Plus class="size-4" />
			{m.components_product_forms_add_custom()}
		</Button>
	</div>

	{#if !canAdd}
		<p class="text-xs text-muted-foreground">
			{m.components_product_forms_max({ max: PRODUCT_FORMS_MAX })}
		</p>
	{/if}
</div>
