<script lang="ts">
	import { Plus } from '@lucide/svelte';
	import { m } from '#lib/paraglide/messages.js';
	import * as Select from '#lib/frontend/components/ui/select/index.ts';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import { Label } from '#lib/frontend/components/ui/label/index.ts';
	import LocalizedField from './LocalizedField.svelte';
	import HelpImageField from './HelpImageField.svelte';
	import HelpLinkFields from './HelpLinkFields.svelte';
	import IconSelect from './IconSelect.svelte';
	import ListControls from './ListControls.svelte';
	import { moveItem } from './draft.ts';
	import { HELP_LIMITS, emptyLocalized, type HelpBlock } from '#shared/help.ts';

	/** One block of an article: its form by type, then move and remove. */
	let {
		block = $bindable(),
		path,
		label,
		index,
		count,
		errors = {},
		onMove,
		onRemove
	}: {
		block: HelpBlock;
		/** `articles.N.blocks.M`. */
		path: string;
		/** Block type name, e.g. "Heading". */
		label: string;
		index: number;
		count: number;
		errors?: Record<string, string>;
		onMove: (delta: -1 | 1) => void;
		onRemove: () => void;
	} = $props();

	/** The `items` array of the block, or an empty list for block types without one. */
	function itemList(): unknown[] {
		return 'items' in block ? block.items : [];
	}

	function pushListItem() {
		if (block.type === 'list' && block.items.length < HELP_LIMITS.items) {
			block.items.push(emptyLocalized());
		}
	}

	function pushStep() {
		if (block.type === 'steps' && block.items.length < HELP_LIMITS.items) {
			block.items.push({ title: emptyLocalized(), description: emptyLocalized() });
		}
	}

	function pushQuestion() {
		if (block.type === 'faq' && block.items.length < HELP_LIMITS.items) {
			block.items.push({ question: emptyLocalized(), answer: emptyLocalized() });
		}
	}

	function pushCard() {
		if (block.type === 'cards' && block.items.length < HELP_LIMITS.items) {
			block.items.push({ icon: 'circle-help', title: emptyLocalized(), body: emptyLocalized() });
		}
	}

	function toggleSecondary() {
		if (block.type !== 'cta') return;
		if (block.secondary) delete block.secondary;
		else block.secondary = { label: emptyLocalized(), href: '/' };
	}

	const itemsFull = $derived(itemList().length >= HELP_LIMITS.items);
	const rowName = (n: number) => m.admin_super_help_item_n({ n });
</script>

<div class="space-y-3 rounded-lg border bg-muted/20 p-3 md:p-4">
	<div class="flex items-center justify-between gap-2">
		<p class="min-w-0 text-sm font-medium">
			{index + 1}. {label}
		</p>
		<ListControls name={label} {index} {count} {onMove} {onRemove} />
	</div>

	{#if block.type === 'heading'}
		<LocalizedField
			id={`${path}-text`}
			label={m.admin_super_help_text()}
			bind:value={block.text}
			path={`${path}.text`}
			{errors}
			maxLength={HELP_LIMITS.shortText}
		/>
	{:else if block.type === 'paragraph'}
		<LocalizedField
			id={`${path}-text`}
			label={m.admin_super_help_text()}
			bind:value={block.text}
			path={`${path}.text`}
			{errors}
			maxLength={HELP_LIMITS.longText}
			multiline
			rows={4}
		/>
	{:else if block.type === 'callout'}
		<div class="space-y-1.5">
			<Label for={`${path}-tone`} class="text-sm">{m.admin_super_help_tone()}</Label>
			<Select.Root
				type="single"
				value={block.tone}
				onValueChange={(value) => (block.tone = value as 'info' | 'warning')}
			>
				<Select.Trigger id={`${path}-tone`} class="h-11 w-full md:h-9 md:w-56">
					{block.tone === 'warning'
						? m.admin_super_help_tone_warning()
						: m.admin_super_help_tone_info()}
				</Select.Trigger>
				<Select.Content>
					<Select.Item value="info" label={m.admin_super_help_tone_info()}>
						{m.admin_super_help_tone_info()}
					</Select.Item>
					<Select.Item value="warning" label={m.admin_super_help_tone_warning()}>
						{m.admin_super_help_tone_warning()}
					</Select.Item>
				</Select.Content>
			</Select.Root>
		</div>
		<LocalizedField
			id={`${path}-text`}
			label={m.admin_super_help_text()}
			bind:value={block.text}
			path={`${path}.text`}
			{errors}
			maxLength={HELP_LIMITS.longText}
			multiline
			rows={3}
		/>
	{:else if block.type === 'list'}
		<div class="space-y-1.5">
			<Label for={`${path}-style`} class="text-sm">{m.admin_super_help_list_style()}</Label>
			<Select.Root
				type="single"
				value={block.style}
				onValueChange={(value) => (block.style = value as 'bullet' | 'check' | 'cross')}
			>
				<Select.Trigger id={`${path}-style`} class="h-11 w-full md:h-9 md:w-56">
					{block.style === 'check'
						? m.admin_super_help_style_check()
						: block.style === 'cross'
							? m.admin_super_help_style_cross()
							: m.admin_super_help_style_bullet()}
				</Select.Trigger>
				<Select.Content>
					<Select.Item value="bullet" label={m.admin_super_help_style_bullet()}>
						{m.admin_super_help_style_bullet()}
					</Select.Item>
					<Select.Item value="check" label={m.admin_super_help_style_check()}>
						{m.admin_super_help_style_check()}
					</Select.Item>
					<Select.Item value="cross" label={m.admin_super_help_style_cross()}>
						{m.admin_super_help_style_cross()}
					</Select.Item>
				</Select.Content>
			</Select.Root>
		</div>
		{#each block.items as item, i (item)}
			<div class="flex items-start gap-2">
				<div class="min-w-0 flex-1">
					<LocalizedField
						id={`${path}-item-${i}`}
						label={rowName(i + 1)}
						bind:value={block.items[i]}
						path={`${path}.items.${i}`}
						{errors}
						maxLength={HELP_LIMITS.summary}
					/>
				</div>
				<ListControls
					name={rowName(i + 1)}
					index={i}
					count={block.items.length}
					onMove={(delta) => moveItem(block.items, i, delta)}
					onRemove={() => block.items.splice(i, 1)}
				/>
			</div>
		{/each}
		<Button
			type="button"
			variant="outline"
			class="h-11 md:h-8"
			disabled={itemsFull}
			onclick={pushListItem}
		>
			<Plus class="size-4" />
			{m.admin_super_help_add_item()}
		</Button>
	{:else if block.type === 'steps'}
		{#each block.items as step, i (step)}
			<div class="space-y-3 rounded-lg border bg-background p-3">
				<div class="flex items-center justify-between gap-2">
					<p class="text-sm font-medium">{m.admin_super_help_step_n({ n: i + 1 })}</p>
					<ListControls
						name={m.admin_super_help_step_n({ n: i + 1 })}
						index={i}
						count={block.items.length}
						onMove={(delta) => moveItem(block.items, i, delta)}
						onRemove={() => block.items.splice(i, 1)}
					/>
				</div>
				<LocalizedField
					id={`${path}-step-${i}-title`}
					label={m.admin_super_help_step_title()}
					bind:value={step.title}
					path={`${path}.items.${i}.title`}
					{errors}
					maxLength={HELP_LIMITS.shortText}
				/>
				<LocalizedField
					id={`${path}-step-${i}-description`}
					label={m.admin_super_help_step_description()}
					bind:value={step.description}
					path={`${path}.items.${i}.description`}
					{errors}
					maxLength={HELP_LIMITS.longText}
					multiline
					rows={2}
				/>
			</div>
		{/each}
		<Button
			type="button"
			variant="outline"
			class="h-11 md:h-8"
			disabled={itemsFull}
			onclick={pushStep}
		>
			<Plus class="size-4" />
			{m.admin_super_help_add_step()}
		</Button>
	{:else if block.type === 'faq'}
		{#each block.items as qa, i (qa)}
			<div class="space-y-3 rounded-lg border bg-background p-3">
				<div class="flex items-center justify-between gap-2">
					<p class="text-sm font-medium">{m.admin_super_help_question_n({ n: i + 1 })}</p>
					<ListControls
						name={m.admin_super_help_question_n({ n: i + 1 })}
						index={i}
						count={block.items.length}
						onMove={(delta) => moveItem(block.items, i, delta)}
						onRemove={() => block.items.splice(i, 1)}
					/>
				</div>
				<LocalizedField
					id={`${path}-qa-${i}-question`}
					label={m.admin_super_help_question()}
					bind:value={qa.question}
					path={`${path}.items.${i}.question`}
					{errors}
					maxLength={HELP_LIMITS.shortText}
				/>
				<LocalizedField
					id={`${path}-qa-${i}-answer`}
					label={m.admin_super_help_answer()}
					bind:value={qa.answer}
					path={`${path}.items.${i}.answer`}
					{errors}
					maxLength={HELP_LIMITS.longText}
					multiline
					rows={3}
				/>
			</div>
		{/each}
		<Button
			type="button"
			variant="outline"
			class="h-11 md:h-8"
			disabled={itemsFull}
			onclick={pushQuestion}
		>
			<Plus class="size-4" />
			{m.admin_super_help_add_question()}
		</Button>
	{:else if block.type === 'cards'}
		{#each block.items as card, i (card)}
			<div class="space-y-3 rounded-lg border bg-background p-3">
				<div class="flex flex-wrap items-center justify-between gap-2">
					<div class="flex min-w-0 flex-1 flex-wrap items-center gap-2">
						<Label for={`${path}-card-${i}-icon`} class="text-sm font-medium">
							{m.admin_super_help_topic_icon()}
						</Label>
						<IconSelect id={`${path}-card-${i}-icon`} bind:value={card.icon} />
					</div>
					<ListControls
						name={m.admin_super_help_card_n({ n: i + 1 })}
						index={i}
						count={block.items.length}
						onMove={(delta) => moveItem(block.items, i, delta)}
						onRemove={() => block.items.splice(i, 1)}
					/>
				</div>
				<LocalizedField
					id={`${path}-card-${i}-title`}
					label={m.admin_super_help_field_title()}
					bind:value={card.title}
					path={`${path}.items.${i}.title`}
					{errors}
					maxLength={HELP_LIMITS.shortText}
				/>
				<LocalizedField
					id={`${path}-card-${i}-body`}
					label={m.admin_super_help_body()}
					bind:value={card.body}
					path={`${path}.items.${i}.body`}
					{errors}
					maxLength={HELP_LIMITS.summary}
					multiline
					rows={2}
				/>
			</div>
		{/each}
		<Button
			type="button"
			variant="outline"
			class="h-11 md:h-8"
			disabled={itemsFull}
			onclick={pushCard}
		>
			<Plus class="size-4" />
			{m.admin_super_help_add_card()}
		</Button>
	{:else if block.type === 'shippingRates'}
		<p class="text-sm text-muted-foreground">{m.admin_super_help_shipping_rates_hint()}</p>
	{:else if block.type === 'cta'}
		<LocalizedField
			id={`${path}-title`}
			label={m.admin_super_help_field_title()}
			bind:value={block.title}
			path={`${path}.title`}
			{errors}
			maxLength={HELP_LIMITS.shortText}
		/>
		<LocalizedField
			id={`${path}-body`}
			label={m.admin_super_help_body()}
			bind:value={block.body}
			path={`${path}.body`}
			{errors}
			maxLength={HELP_LIMITS.summary}
			multiline
			rows={2}
		/>
		<HelpLinkFields
			id={`${path}-primary`}
			title={m.admin_super_help_primary_button()}
			bind:link={block.primary}
			path={`${path}.primary`}
			{errors}
		/>
		{#if block.secondary}
			<HelpLinkFields
				id={`${path}-secondary`}
				title={m.admin_super_help_secondary_button()}
				bind:link={block.secondary}
				path={`${path}.secondary`}
				{errors}
			/>
			<Button type="button" variant="ghost" class="h-11 md:h-8" onclick={toggleSecondary}>
				{m.admin_super_help_remove_secondary()}
			</Button>
		{:else}
			<Button type="button" variant="outline" class="h-11 md:h-8" onclick={toggleSecondary}>
				<Plus class="size-4" />
				{m.admin_super_help_add_secondary()}
			</Button>
		{/if}
	{:else if block.type === 'image'}
		<HelpImageField
			{path}
			url={block.url}
			bind:alt={block.alt}
			{errors}
			onPick={(url) => {
				if (block.type === 'image') block.url = url;
			}}
		/>
		{#if block.caption}
			<LocalizedField
				id={`${path}-caption`}
				label={m.admin_super_help_image_caption()}
				bind:value={block.caption}
				path={`${path}.caption`}
				{errors}
				maxLength={HELP_LIMITS.imageCaption}
				multiline
				rows={2}
			/>
		{:else}
			<Button
				type="button"
				variant="outline"
				class="h-11 md:h-8"
				onclick={() => {
					if (block.type === 'image') block.caption = emptyLocalized();
				}}
			>
				<Plus class="size-4" />
				{m.admin_super_help_add_caption()}
			</Button>
		{/if}
	{/if}
</div>
