<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { Badge } from '#lib/frontend/components/ui/badge/index.ts';
	import * as Field from '#lib/frontend/components/ui/field/index.ts';
	import { Input } from '#lib/frontend/components/ui/input/index.ts';
	import * as RadioGroup from '#lib/frontend/components/ui/radio-group/index.ts';
	import * as Select from '#lib/frontend/components/ui/select/index.ts';
	import { Textarea } from '#lib/frontend/components/ui/textarea/index.ts';
	import { checkout } from '#lib/frontend/modules/commerce/checkout.svelte.ts';
	import {
		accountInputId,
		selectedProductForm
	} from '#lib/frontend/modules/commerce/account-form.ts';
	import type {
		AccountFieldType,
		PublicProductForm
	} from '#lib/frontend/modules/commerce/models.ts';

	interface Props {
		productId: string;
		/** Heading above the picker; omit when the surrounding page already names the product. */
		productName?: string;
		forms: PublicProductForm[];
		/** Field errors of the selected form, keyed by field id. */
		errors?: Record<string, string>;
		/** Prefix for input ids, so the same product can render on several pages without clashing. */
		idPrefix?: string;
	}

	let { productId, productName, forms, errors = {}, idPrefix = 'account' }: Props = $props();

	// Reads and writes the shared checkout store, so every instance shows the same values live.
	const form = $derived(selectedProductForm({ productId, forms }, checkout.chosenForm));
	const choiceLabelId = $derived(`${idPrefix}-form-choice-${productId}`);

	const inputTypes: Partial<Record<AccountFieldType, string>> = {
		email: 'email',
		tel: 'tel'
	};

	function valueOf(formId: string, fieldId: string): string {
		return checkout.formValues[formId]?.[fieldId] ?? '';
	}

	function setValue(formId: string, fieldId: string, value: string) {
		checkout.setFormValues(formId, { ...checkout.formValues[formId], [fieldId]: value });
	}
</script>

<div class="flex flex-col gap-6">
	{#if productName}
		<h3 class="flex items-center gap-2 text-sm font-semibold text-foreground">{productName}</h3>
	{/if}

	{#if forms.length > 1}
		<div class="flex flex-col gap-3">
			<p id={choiceLabelId} class="text-sm font-medium text-foreground">
				{m.checkout_account_choose_form()}
			</p>
			<RadioGroup.Root
				value={form?.id ?? ''}
				onValueChange={(value) => checkout.chooseForm(productId, value)}
				aria-labelledby={choiceLabelId}
				class="flex flex-col gap-3"
			>
				{#each forms as option (option.id)}
					<label
						class="flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition-colors {form?.id ===
						option.id
							? 'border-primary bg-muted/30 ring-1 ring-primary/20'
							: 'hover:bg-muted/30'}"
					>
						<RadioGroup.Item value={option.id} aria-label={option.name} />
						<span class="flex flex-wrap items-center gap-2 text-sm font-medium text-foreground">
							{option.name}
							{#if option.isDefault}
								<Badge variant="secondary">{m.checkout_account_form_default()}</Badge>
							{/if}
						</span>
					</label>
				{/each}
			</RadioGroup.Root>
		</div>
	{/if}

	{#if form}
		<div class="flex flex-col gap-4">
			<div class="flex flex-col gap-1">
				<p class="text-sm font-semibold text-foreground">{form.name}</p>
				{#if form.description}
					<p class="text-sm text-muted-foreground">{form.description}</p>
				{/if}
			</div>

			<Field.Group>
				{#each form.fields as field (field.id)}
					{@const id = accountInputId(idPrefix, form.id, field.id)}
					{@const fieldError = errors[field.id]}
					<Field.Field data-invalid={fieldError ? true : undefined}>
						<Field.Label for={id}>
							{field.label}
							{#if field.required}
								<span class="text-destructive" aria-hidden="true">*</span>
							{/if}
						</Field.Label>
						{#if field.type === 'select'}
							<Select.Root
								type="single"
								value={valueOf(form.id, field.id)}
								onValueChange={(value) => setValue(form.id, field.id, value)}
							>
								<Select.Trigger {id} class="w-full" aria-invalid={fieldError ? true : undefined}>
									{valueOf(form.id, field.id) || field.placeholder || m.checkout_account_select()}
								</Select.Trigger>
								<Select.Content>
									{#each field.options as option (option)}
										<Select.Item value={option} label={option}>{option}</Select.Item>
									{/each}
								</Select.Content>
							</Select.Root>
						{:else if field.type === 'textarea'}
							<Textarea
								{id}
								value={valueOf(form.id, field.id)}
								oninput={(event) => setValue(form.id, field.id, event.currentTarget.value)}
								placeholder={field.placeholder}
								required={field.required}
								aria-invalid={fieldError ? true : undefined}
							/>
						{:else}
							<Input
								{id}
								type={inputTypes[field.type] ?? 'text'}
								inputmode={field.type === 'number' ? 'decimal' : undefined}
								value={valueOf(form.id, field.id)}
								oninput={(event) => setValue(form.id, field.id, event.currentTarget.value)}
								placeholder={field.placeholder}
								required={field.required}
								aria-invalid={fieldError ? true : undefined}
							/>
						{/if}
						{#if field.helpText}
							<Field.Description>{field.helpText}</Field.Description>
						{/if}
						{#if fieldError}
							<Field.Error>{fieldError}</Field.Error>
						{/if}
					</Field.Field>
				{/each}
			</Field.Group>
		</div>
	{/if}
</div>
