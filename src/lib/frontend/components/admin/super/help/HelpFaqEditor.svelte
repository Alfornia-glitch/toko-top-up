<script lang="ts">
	import { Plus } from '@lucide/svelte';
	import { m } from '#lib/paraglide/messages.js';
	import * as Card from '#lib/frontend/components/ui/card/index.ts';
	import * as Select from '#lib/frontend/components/ui/select/index.ts';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import { Label } from '#lib/frontend/components/ui/label/index.ts';
	import LocalizedField from './LocalizedField.svelte';
	import ListControls from './ListControls.svelte';
	import { moveItem, uniqueId, type ConfirmSpec } from './draft.ts';
	import { HELP_LIMITS, emptyLocalized, type HelpHome } from '#shared/help.ts';

	let {
		home = $bindable(),
		errors = {},
		onAsk
	}: {
		home: HelpHome;
		errors?: Record<string, string>;
		onAsk: (spec: ConfirmSpec) => void;
	} = $props();

	const categoryIds = $derived(home.faqCategories.map((category) => category.id));

	function categoryName(id: string): string {
		const category = home.faqCategories.find((item) => item.id === id);
		return category ? category.label.en || category.label.id : m.admin_super_help_pick_category();
	}

	function addCategory() {
		if (home.faqCategories.length >= HELP_LIMITS.faqCategories) return;
		home.faqCategories.push({
			id: uniqueId('', categoryIds, 'category'),
			label: emptyLocalized()
		});
	}

	function addQuestion() {
		const categoryId = categoryIds[0];
		if (!categoryId || home.faqs.length >= HELP_LIMITS.faqs) return;
		home.faqs.push({
			id: uniqueId(
				'',
				home.faqs.map((faq) => faq.id),
				'question'
			),
			categoryId,
			question: emptyLocalized(),
			answer: emptyLocalized()
		});
	}

	/** Questions of a deleted category move to the first category that is left. */
	function askRemoveCategory(index: number) {
		const id = home.faqCategories[index]?.id;
		onAsk({
			title: m.admin_super_help_delete_category_title(),
			description: m.admin_super_help_delete_category_desc(),
			confirmLabel: m.common_delete(),
			destructive: true,
			action: () => {
				const at = home.faqCategories.findIndex((category) => category.id === id);
				if (at < 0) return;
				home.faqCategories.splice(at, 1);
				const fallback = home.faqCategories[0]?.id ?? '';
				for (const faq of home.faqs) {
					if (faq.categoryId === id) faq.categoryId = fallback;
				}
			}
		});
	}

	function askRemoveQuestion(index: number) {
		const id = home.faqs[index]?.id;
		onAsk({
			title: m.admin_super_help_delete_question_title(),
			description: m.admin_super_help_delete_desc(),
			confirmLabel: m.common_delete(),
			destructive: true,
			action: () => {
				const at = home.faqs.findIndex((faq) => faq.id === id);
				if (at >= 0) home.faqs.splice(at, 1);
			}
		});
	}
</script>

<div class="space-y-6">
	<Card.Root>
		<Card.Header>
			<Card.Title>{m.admin_super_help_categories()}</Card.Title>
			<Card.Description>{m.admin_super_help_categories_desc()}</Card.Description>
			<Card.Action>
				<Button
					type="button"
					variant="outline"
					class="h-11 md:h-8"
					disabled={home.faqCategories.length >= HELP_LIMITS.faqCategories}
					onclick={addCategory}
				>
					<Plus class="size-4" />
					{m.admin_super_help_add_category()}
				</Button>
			</Card.Action>
		</Card.Header>
		<Card.Content class="space-y-4">
			{#if home.faqCategories.length === 0}
				<p class="text-sm text-muted-foreground">{m.admin_super_help_categories_empty()}</p>
			{/if}
			{#each home.faqCategories as category, i (category)}
				<div class="flex items-start gap-2">
					<div class="min-w-0 flex-1">
						<LocalizedField
							id={`faq-category-${i}`}
							label={m.admin_super_help_category_name()}
							bind:value={category.label}
							path={`home.faqCategories.${i}.label`}
							{errors}
							maxLength={HELP_LIMITS.shortText}
						/>
					</div>
					<ListControls
						name={m.admin_super_help_category_n({ n: i + 1 })}
						index={i}
						count={home.faqCategories.length}
						onMove={(delta) => moveItem(home.faqCategories, i, delta)}
						onRemove={() => askRemoveCategory(i)}
					/>
				</div>
			{/each}
		</Card.Content>
	</Card.Root>

	<Card.Root>
		<Card.Header>
			<Card.Title>{m.admin_super_help_questions()}</Card.Title>
			<Card.Description>{m.admin_super_help_questions_desc()}</Card.Description>
			<Card.Action>
				<Button
					type="button"
					variant="outline"
					class="h-11 md:h-8"
					disabled={categoryIds.length === 0 || home.faqs.length >= HELP_LIMITS.faqs}
					onclick={addQuestion}
				>
					<Plus class="size-4" />
					{m.admin_super_help_add_question()}
				</Button>
			</Card.Action>
		</Card.Header>
		<Card.Content class="space-y-4">
			{#if categoryIds.length === 0}
				<p class="text-sm text-muted-foreground">{m.admin_super_help_questions_need_category()}</p>
			{:else if home.faqs.length === 0}
				<p class="text-sm text-muted-foreground">{m.admin_super_help_questions_empty()}</p>
			{/if}
			{#each home.faqs as faq, i (faq)}
				<div class="space-y-3 rounded-lg border p-3 md:p-4">
					<div class="flex flex-wrap items-center justify-between gap-2">
						<div class="flex min-w-0 flex-1 flex-wrap items-center gap-2">
							<Label for={`faq-category-select-${i}`} class="text-sm font-medium">
								{m.admin_super_help_category()}
							</Label>
							<Select.Root
								type="single"
								value={faq.categoryId}
								onValueChange={(value) => (faq.categoryId = value)}
							>
								<Select.Trigger id={`faq-category-select-${i}`} class="h-11 w-full md:h-9 md:w-64">
									{categoryName(faq.categoryId)}
								</Select.Trigger>
								<Select.Content>
									{#each home.faqCategories as category (category)}
										<Select.Item value={category.id} label={category.label.en || category.label.id}>
											{category.label.en || category.label.id || category.id}
										</Select.Item>
									{/each}
								</Select.Content>
							</Select.Root>
						</div>
						<ListControls
							name={m.admin_super_help_question_n({ n: i + 1 })}
							index={i}
							count={home.faqs.length}
							onMove={(delta) => moveItem(home.faqs, i, delta)}
							onRemove={() => askRemoveQuestion(i)}
						/>
					</div>
					<LocalizedField
						id={`faq-${i}-question`}
						label={m.admin_super_help_question()}
						bind:value={faq.question}
						path={`home.faqs.${i}.question`}
						{errors}
						maxLength={HELP_LIMITS.shortText}
					/>
					<LocalizedField
						id={`faq-${i}-answer`}
						label={m.admin_super_help_answer()}
						bind:value={faq.answer}
						path={`home.faqs.${i}.answer`}
						{errors}
						maxLength={HELP_LIMITS.longText}
						multiline
						rows={4}
					/>
				</div>
			{/each}
		</Card.Content>
	</Card.Root>
</div>
