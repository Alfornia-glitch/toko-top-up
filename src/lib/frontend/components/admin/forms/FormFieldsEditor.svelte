<script lang="ts">
	import { ArrowDown, ArrowUp, Plus, Trash2 } from '@lucide/svelte';
	import * as Card from '#lib/frontend/components/ui/card/index.ts';
	import * as Field from '#lib/frontend/components/ui/field/index.ts';
	import * as Select from '#lib/frontend/components/ui/select/index.ts';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import { Input } from '#lib/frontend/components/ui/input/index.ts';
	import { Switch } from '#lib/frontend/components/ui/switch/index.ts';
	import { Textarea } from '#lib/frontend/components/ui/textarea/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import type {
		AccountFieldType,
		AccountFormField
	} from '#lib/frontend/modules/commerce/models.ts';
	import { ACCOUNT_FORM_MAX_FIELDS, accountFieldId } from '#shared/account-form.ts';
	import { fieldTypeLabel } from './form-fields.ts';

	/** Editor row: options are edited as one-per-line text; `idTouched` stops auto-ids. */
	interface Draft {
		key: number;
		id: string;
		idTouched: boolean;
		label: string;
		type: AccountFieldType;
		required: boolean;
		placeholder: string;
		helpText: string;
		options: string;
	}

	let {
		fields = $bindable([]),
		max = ACCOUNT_FORM_MAX_FIELDS
	}: { fields?: AccountFormField[]; max?: number } = $props();

	const uid = $props.id();
	let drafts = $state<Draft[]>([]);
	let nextKey = 0;
	/** JSON of the fields this editor last saw or wrote, so the two sync effects below do not echo. */
	let synced = '';

	const FIELD_TYPES: AccountFieldType[] = ['text', 'number', 'email', 'tel', 'select', 'textarea'];
	const typeOptions = FIELD_TYPES.map((value) => ({ value, label: fieldTypeLabel(value) }));

	function toDraft(field: AccountFormField): Draft {
		return {
			key: nextKey++,
			id: field.id,
			idTouched: true,
			label: field.label,
			type: field.type,
			required: field.required,
			placeholder: field.placeholder,
			helpText: field.helpText,
			options: field.options.join('\n')
		};
	}

	function optionList(draft: Draft): string[] {
		return [
			...new Set(
				draft.options
					.split('\n')
					.map((option) => option.trim())
					.filter(Boolean)
			)
		];
	}

	function toFields(rows: Draft[]): AccountFormField[] {
		return rows.map((draft) => ({
			id: draft.id.trim(),
			label: draft.label.trim(),
			type: draft.type,
			required: draft.required,
			placeholder: draft.placeholder.trim(),
			helpText: draft.helpText.trim(),
			options: draft.type === 'select' ? optionList(draft) : []
		}));
	}

	// Parent -> rows: a new `fields` value (one this editor did not just write) replaces the rows.
	$effect(() => {
		const json = JSON.stringify(fields);
		if (json === synced) return;
		synced = json;
		drafts = fields.map(toDraft);
	});

	// Rows -> parent: every edit is written back as normalised fields.
	$effect(() => {
		const next = toFields(drafts);
		const json = JSON.stringify(next);
		if (json === synced) return;
		synced = json;
		fields = next;
	});

	function updateLabel(draft: Draft, value: string) {
		draft.label = value;
		if (!draft.idTouched) draft.id = accountFieldId(value);
	}

	function updateId(draft: Draft, value: string) {
		draft.id = value;
		draft.idTouched = true;
	}

	function addField() {
		if (drafts.length >= max) return;
		drafts.push({
			key: nextKey++,
			id: '',
			idTouched: false,
			label: '',
			type: 'text',
			required: false,
			placeholder: '',
			helpText: '',
			options: ''
		});
	}

	function move(index: number, delta: number) {
		const target = index + delta;
		if (target < 0 || target >= drafts.length) return;
		const [row] = drafts.splice(index, 1);
		drafts.splice(target, 0, row);
	}

	function remove(index: number) {
		drafts.splice(index, 1);
	}
</script>

<div class="space-y-3">
	{#if drafts.length === 0}
		<div class="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
			{m.components_form_fields_empty()}
		</div>
	{:else}
		<div class="grid gap-3">
			{#each drafts as draft, index (draft.key)}
				{@const prefix = `${uid}-field-${draft.key}`}
				<Card.Root
					class="gap-3 py-3 md:gap-4 md:py-4 max-md:[&_button[role=combobox]]:h-10 max-md:[&_input]:h-10"
				>
					<Card.Content class="grid gap-3 px-3 md:gap-4 md:px-4">
						<div class="flex items-center justify-between gap-2">
							<span class="text-sm font-medium text-muted-foreground">
								{m.admin_super_account_form_field_n({ position: index + 1 })}
							</span>
							<div class="flex items-center gap-1">
								<Button
									type="button"
									variant="ghost"
									size="icon-sm"
									aria-label={m.admin_super_account_form_move_up()}
									disabled={index === 0}
									onclick={() => move(index, -1)}
								>
									<ArrowUp class="size-4" />
								</Button>
								<Button
									type="button"
									variant="ghost"
									size="icon-sm"
									aria-label={m.admin_super_account_form_move_down()}
									disabled={index === drafts.length - 1}
									onclick={() => move(index, 1)}
								>
									<ArrowDown class="size-4" />
								</Button>
								<Button
									type="button"
									variant="ghost"
									size="icon-sm"
									class="text-destructive hover:bg-destructive/10"
									aria-label={m.admin_super_account_form_remove()}
									onclick={() => remove(index)}
								>
									<Trash2 class="size-4" />
								</Button>
							</div>
						</div>

						<div class="grid gap-3 sm:grid-cols-2 md:gap-4 lg:grid-cols-4">
							<Field.Field>
								<Field.Label for="{prefix}-label">{m.admin_super_account_form_label()}</Field.Label>
								<Input
									id="{prefix}-label"
									value={draft.label}
									oninput={(event) => updateLabel(draft, event.currentTarget.value)}
									placeholder={m.admin_super_account_form_label_placeholder()}
									maxlength={80}
								/>
							</Field.Field>
							<Field.Field>
								<Field.Label for="{prefix}-id">{m.admin_super_account_form_id()}</Field.Label>
								<Input
									id="{prefix}-id"
									value={draft.id}
									oninput={(event) => updateId(draft, event.currentTarget.value)}
									class="font-mono text-xs"
									maxlength={40}
									spellcheck="false"
								/>
							</Field.Field>
							<Field.Field>
								<Field.Label for="{prefix}-type">{m.admin_super_account_form_type()}</Field.Label>
								<Select.Root
									type="single"
									value={draft.type}
									onValueChange={(value) => (draft.type = value as AccountFieldType)}
								>
									<Select.Trigger id="{prefix}-type" class="w-full">
										{typeOptions.find((option) => option.value === draft.type)?.label}
									</Select.Trigger>
									<Select.Content>
										{#each typeOptions as option (option.value)}
											<Select.Item value={option.value} label={option.label}>
												{option.label}
											</Select.Item>
										{/each}
									</Select.Content>
								</Select.Root>
							</Field.Field>
							<Field.Field orientation="horizontal" class="items-center self-end pb-2">
								<Switch id="{prefix}-required" bind:checked={draft.required} />
								<Field.Label for="{prefix}-required" class="font-normal">
									{m.admin_super_account_form_required()}
								</Field.Label>
							</Field.Field>
						</div>

						<div class="grid gap-3 sm:grid-cols-2 md:gap-4">
							<Field.Field>
								<Field.Label for="{prefix}-placeholder">
									{m.admin_super_account_form_placeholder()}
								</Field.Label>
								<Input id="{prefix}-placeholder" bind:value={draft.placeholder} maxlength={120} />
							</Field.Field>
							<Field.Field>
								<Field.Label for="{prefix}-help">{m.admin_super_account_form_help()}</Field.Label>
								<Input id="{prefix}-help" bind:value={draft.helpText} maxlength={200} />
							</Field.Field>
						</div>

						{#if draft.type === 'select'}
							<Field.Field>
								<Field.Label for="{prefix}-options">
									{m.admin_super_account_form_options()}
								</Field.Label>
								<Textarea
									id="{prefix}-options"
									bind:value={draft.options}
									class="min-h-24"
									placeholder={m.admin_super_account_form_options_placeholder()}
								/>
								<Field.Description>{m.admin_super_account_form_options_hint()}</Field.Description>
							</Field.Field>
						{/if}
					</Card.Content>
				</Card.Root>
			{/each}
		</div>
	{/if}

	<div class="flex flex-wrap items-center justify-between gap-2">
		<Button
			type="button"
			variant="outline"
			onclick={addField}
			disabled={drafts.length >= max}
			class="h-10 w-full md:h-9 md:w-auto"
		>
			<Plus class="size-4" />
			{m.admin_super_account_form_add()}
		</Button>
		<span class="text-xs text-muted-foreground">
			{m.components_form_fields_count({ count: drafts.length, max })}
		</span>
	</div>
</div>
