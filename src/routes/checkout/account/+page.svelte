<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { ArrowRight, UserRound } from '@lucide/svelte';
	import SiteHeader from '#lib/frontend/components/SiteHeader.svelte';
	import SiteFooter from '#lib/frontend/components/SiteFooter.svelte';
	import ImagePlaceholder from '#lib/frontend/components/ui/ImagePlaceholder.svelte';
	import { Badge } from '#lib/frontend/components/ui/badge/index.ts';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import * as Card from '#lib/frontend/components/ui/card/index.ts';
	import * as Field from '#lib/frontend/components/ui/field/index.ts';
	import { Input } from '#lib/frontend/components/ui/input/index.ts';
	import * as RadioGroup from '#lib/frontend/components/ui/radio-group/index.ts';
	import * as Select from '#lib/frontend/components/ui/select/index.ts';
	import { Separator } from '#lib/frontend/components/ui/separator/index.ts';
	import { Skeleton } from '#lib/frontend/components/ui/skeleton/index.ts';
	import { Textarea } from '#lib/frontend/components/ui/textarea/index.ts';
	import CheckoutSteps from '#lib/frontend/modules/commerce/components/CheckoutSteps.svelte';
	import { cart } from '#lib/frontend/modules/commerce/cart.svelte.ts';
	import { cartForms } from '#lib/frontend/modules/commerce/cart-forms.svelte.ts';
	import { site } from '#lib/frontend/modules/commerce/site.svelte.ts';
	import { checkout } from '#lib/frontend/modules/commerce/checkout.svelte.ts';
	import { formatMoney } from '#lib/frontend/modules/commerce/format.ts';
	import {
		selectedProductForm,
		validateAccountForm
	} from '#lib/frontend/modules/commerce/account-form.ts';
	import type {
		AccountFieldType,
		PublicProductForm
	} from '#lib/frontend/modules/commerce/models.ts';

	/** Values per product form id, so switching a product's form keeps what was typed. */
	let values = $state<Record<string, Record<string, string>>>({});
	/** The form picked per product id; a missing entry means the default form. */
	let chosen = $state<Record<string, string>>({});
	/** Error messages keyed by input element id. */
	let errors = $state<Record<string, string>>({});
	let ready = $state(false);

	const isTopup = $derived(site.storefrontLayout === 'topup');
	// Forms are the last thing this step asks for; the next step depends on the layout.
	const nextStep = $derived(isTopup ? '/checkout/payment' : '/checkout/address');

	const inputTypes: Partial<Record<AccountFieldType, string>> = {
		email: 'email',
		tel: 'tel'
	};

	function inputId(formId: string, fieldId: string): string {
		return `account-${formId}-${fieldId}`;
	}

	function valueOf(form: PublicProductForm, fieldId: string): string {
		return values[form.id]?.[fieldId] ?? '';
	}

	function update(formId: string, fieldId: string, value: string) {
		values = { ...values, [formId]: { ...values[formId], [fieldId]: value } };

		const id = inputId(formId, fieldId);
		if (errors[id]) {
			const { [id]: _removed, ...rest } = errors;
			errors = rest;
		}
	}

	function chooseForm(productId: string, formId: string) {
		chosen = { ...chosen, [productId]: formId };
	}

	async function continueToNext(event: SubmitEvent) {
		event.preventDefault();

		const nextErrors: Record<string, string> = {};
		for (const group of cartForms.groups) {
			const form = selectedProductForm(group, chosen);
			if (!form) continue;
			const found = validateAccountForm(form.fields, values[form.id] ?? {});
			for (const [fieldId, message] of Object.entries(found)) {
				nextErrors[inputId(form.id, fieldId)] = message;
			}
		}

		errors = nextErrors;
		const firstError = Object.keys(nextErrors)[0];
		if (firstError) {
			document.getElementById(firstError)?.focus();
			return;
		}

		// Store only the forms the cart still offers, and the picks for each product.
		const offered = new Set(
			cartForms.groups.flatMap((group) => group.forms.map((form) => form.id))
		);
		for (const [formId, formValues] of Object.entries(values)) {
			if (offered.has(formId)) checkout.setFormValues(formId, formValues);
		}
		for (const group of cartForms.groups) {
			const form = selectedProductForm(group, chosen);
			if (form) checkout.chooseForm(group.productId, form.id);
		}

		await goto(nextStep);
	}

	async function init() {
		checkout.load();
		values = { ...checkout.formValues };
		chosen = { ...checkout.chosenForm };

		await Promise.all([cart.refresh(), site.ensure(), cartForms.load()]);

		// Nothing to ask for: go straight on. An empty cart keeps this page's empty state.
		if (cart.items.length > 0 && !cartForms.needed) {
			await goto(nextStep, { replaceState: true });
			return;
		}

		ready = true;
	}

	onMount(() => {
		void init();
	});
</script>

{#snippet formFields(form: PublicProductForm)}
	<Field.Group>
		{#each form.fields as field (field.id)}
			{@const id = inputId(form.id, field.id)}
			{@const fieldError = errors[id]}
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
						value={valueOf(form, field.id)}
						onValueChange={(value) => update(form.id, field.id, value)}
					>
						<Select.Trigger {id} class="w-full" aria-invalid={fieldError ? true : undefined}>
							{valueOf(form, field.id) || field.placeholder || m.checkout_account_select()}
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
						value={valueOf(form, field.id)}
						oninput={(event) => update(form.id, field.id, event.currentTarget.value)}
						placeholder={field.placeholder}
						required={field.required}
						aria-invalid={fieldError ? true : undefined}
					/>
				{:else}
					<Input
						{id}
						type={inputTypes[field.type] ?? 'text'}
						inputmode={field.type === 'number' ? 'decimal' : undefined}
						value={valueOf(form, field.id)}
						oninput={(event) => update(form.id, field.id, event.currentTarget.value)}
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
{/snippet}

<div
	class="relative flex size-full flex-col items-center bg-background"
	data-name="Shopix - Account details"
>
	<SiteHeader />
	<div class="flex w-full flex-col items-center bg-card py-10 sm:py-14">
		<main class="mx-auto w-full max-w-[1280px] px-4 sm:px-8">
			<div class="flex flex-col gap-1">
				<h1 class="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
					{m.checkout_account_title()}
				</h1>
				<p class="text-sm text-muted-foreground">
					{m.checkout_account_subtitle()}
				</p>
			</div>

			<CheckoutSteps current="account" />

			{#if !ready}
				<div
					class="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start"
					aria-busy="true"
					aria-live="polite"
				>
					<Skeleton class="h-80 w-full rounded-xl" />
					<Skeleton class="h-96 w-full rounded-xl" />
				</div>
			{:else if cart.items.length === 0}
				<Card.Root class="mt-8">
					<Card.Content class="flex flex-col items-center gap-4 py-12 text-center">
						<Card.Title class="text-lg">{m.cart_empty_title()}</Card.Title>
						<Card.Description>{m.checkout_address_empty_description()}</Card.Description>
						<Button href="/products">{m.common_browse_products()}</Button>
					</Card.Content>
				</Card.Root>
			{:else}
				<form
					class="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start"
					novalidate
					onsubmit={continueToNext}
				>
					<div class="flex flex-col gap-6">
						{#each cartForms.groups as group (group.productId)}
							{@const form = selectedProductForm(group, chosen)}
							<Card.Root>
								<Card.Header>
									<Card.Title class="flex items-center gap-2">
										<UserRound class="size-4" aria-hidden="true" />
										{group.productName}
									</Card.Title>
									<Card.Description>{m.checkout_account_card_description()}</Card.Description>
								</Card.Header>
								<Card.Content class="flex flex-col gap-6">
									{#if group.forms.length > 1}
										<div class="flex flex-col gap-3">
											<p
												id="form-choice-{group.productId}"
												class="text-sm font-medium text-foreground"
											>
												{m.checkout_account_choose_form()}
											</p>
											<RadioGroup.Root
												value={form?.id ?? ''}
												onValueChange={(value) => chooseForm(group.productId, value)}
												aria-labelledby="form-choice-{group.productId}"
												class="flex flex-col gap-3"
											>
												{#each group.forms as option (option.id)}
													<label
														class="flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition-colors {form?.id ===
														option.id
															? 'border-primary bg-muted/30 ring-1 ring-primary/20'
															: 'hover:bg-muted/30'}"
													>
														<RadioGroup.Item value={option.id} aria-label={option.name} />
														<span
															class="flex flex-wrap items-center gap-2 text-sm font-medium text-foreground"
														>
															{option.name}
															{#if option.isDefault}
																<Badge variant="secondary"
																	>{m.checkout_account_form_default()}</Badge
																>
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
												<h2 class="text-sm font-semibold text-foreground">{form.name}</h2>
												{#if form.description}
													<p class="text-sm text-muted-foreground">{form.description}</p>
												{/if}
											</div>
											{@render formFields(form)}
										</div>
									{/if}
								</Card.Content>
							</Card.Root>
						{/each}
					</div>

					<Card.Root class="lg:sticky lg:top-24">
						<Card.Header>
							<Card.Title>{m.cart_order_summary()}</Card.Title>
							<Card.Description>{m.cart_items_in_cart({ count: cart.count })}</Card.Description>
						</Card.Header>
						<Card.Content class="flex flex-col gap-4">
							{#each cart.items as item (item.id)}
								<div class="flex items-center gap-4">
									<div class="relative size-16 shrink-0 overflow-hidden rounded-lg bg-muted">
										{#if item.imageUrl}
											<img
												src={item.imageUrl}
												alt={item.productName}
												loading="lazy"
												class="size-full object-contain p-1.5"
											/>
										{:else}
											<ImagePlaceholder class="size-full" label={item.productName} />
										{/if}
									</div>
									<div class="flex min-w-0 flex-1 flex-col gap-0.5">
										<p class="truncate text-sm font-semibold text-foreground">
											{item.productName}
										</p>
										<p class="truncate text-xs text-muted-foreground">{item.variantName}</p>
										<p class="text-xs font-medium text-muted-foreground">
											{formatMoney(item.unitPrice, cart.currency)} × {item.quantity}
										</p>
									</div>
								</div>
							{/each}

							<Separator />

							<dl class="flex flex-col gap-2.5 text-sm">
								<div class="flex items-start justify-between gap-4">
									<dt class="text-muted-foreground">{m.common_subtotal()}</dt>
									<dd class="font-medium text-foreground">
										{formatMoney(cart.subtotal, cart.currency)}
									</dd>
								</div>
								<div class="flex items-start justify-between gap-4">
									<dt class="text-muted-foreground">{m.cart_discount()}</dt>
									<dd class="font-medium text-foreground">
										{formatMoney(cart.discount, cart.currency)}
									</dd>
								</div>
							</dl>

							<Separator />

							<div
								class="flex items-start justify-between gap-4 text-base font-semibold text-foreground"
							>
								<span>{m.cart_total_payable()}</span>
								<span>{formatMoney(cart.total, cart.currency)}</span>
							</div>
						</Card.Content>
						<Card.Footer>
							<Button type="submit" size="lg" class="h-10 w-full">
								{isTopup ? m.checkout_account_continue() : m.checkout_account_continue_address()}
								<ArrowRight class="size-4" />
							</Button>
						</Card.Footer>
					</Card.Root>
				</form>
			{/if}
		</main>
	</div>
	<SiteFooter />
</div>
