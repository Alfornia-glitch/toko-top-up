<script lang="ts">
	import { ArrowLeft, Plus, Trash2 } from '@lucide/svelte';
	import { m } from '#lib/paraglide/messages.js';
	import * as Card from '#lib/frontend/components/ui/card/index.ts';
	import * as DropdownMenu from '#lib/frontend/components/ui/dropdown-menu/index.ts';
	import * as Select from '#lib/frontend/components/ui/select/index.ts';
	import { Button, buttonVariants } from '#lib/frontend/components/ui/button/index.ts';
	import { Input } from '#lib/frontend/components/ui/input/index.ts';
	import { Label } from '#lib/frontend/components/ui/label/index.ts';
	import { Switch } from '#lib/frontend/components/ui/switch/index.ts';
	import LocalizedField from './LocalizedField.svelte';
	import HelpImageField from './HelpImageField.svelte';
	import HelpBlockEditor from './HelpBlockEditor.svelte';
	import { articleGaps, BLOCK_TYPES, moveItem, newBlock, type BlockType } from './draft.ts';
	import {
		HELP_ICONS,
		HELP_LIMITS,
		emptyLocalized,
		isHelpSlug,
		type HelpArticle,
		type HelpIcon
	} from '#shared/help.ts';

	let {
		article = $bindable(),
		path,
		locked,
		errors = {},
		onBack,
		onDelete
	}: {
		article: HelpArticle;
		/** `articles.N`, the article's dotted path in the content. */
		path: string;
		/** True when the article is in the saved content: its slug can no longer change. */
		locked: boolean;
		errors?: Record<string, string>;
		onBack: () => void;
		onDelete: () => void;
	} = $props();

	const gaps = $derived(articleGaps(article));
	const publishBlocked = $derived(!article.published && gaps.length > 0);
	const slugError = $derived(errors[`${path}.slug`]);
	const slugInvalid = $derived(!locked && article.slug !== '' && !isHelpSlug(article.slug));

	const blockLabels: Record<BlockType, () => string> = {
		heading: () => m.admin_super_help_block_heading(),
		paragraph: () => m.admin_super_help_block_paragraph(),
		list: () => m.admin_super_help_block_list(),
		steps: () => m.admin_super_help_block_steps(),
		callout: () => m.admin_super_help_block_callout(),
		faq: () => m.admin_super_help_block_faq(),
		cards: () => m.admin_super_help_block_cards(),
		shippingRates: () => m.admin_super_help_block_shipping_rates(),
		cta: () => m.admin_super_help_block_cta(),
		image: () => m.admin_super_help_block_image()
	};

	function addBlock(type: BlockType) {
		if (article.blocks.length >= HELP_LIMITS.blocks) return;
		article.blocks.push(newBlock(type));
	}
</script>

<div class="space-y-4">
	<div class="flex flex-wrap items-center justify-between gap-2">
		<Button type="button" variant="ghost" class="h-11 md:h-8" onclick={onBack}>
			<ArrowLeft class="size-4" />
			{m.admin_super_help_back_articles()}
		</Button>
		<Button
			type="button"
			variant="ghost"
			class="h-11 text-destructive hover:bg-destructive/10 md:h-8"
			onclick={onDelete}
		>
			<Trash2 class="size-4" />
			{m.admin_super_help_delete_article()}
		</Button>
	</div>

	<Card.Root>
		<Card.Header>
			<Card.Title>{m.admin_super_help_article_details()}</Card.Title>
		</Card.Header>
		<Card.Content class="space-y-5">
			<div class="grid gap-4 md:grid-cols-[minmax(0,1fr)_14rem_auto] md:items-start">
				<div class="min-w-0 space-y-1.5">
					<Label for="article-slug" class="text-sm">{m.admin_super_help_slug()}</Label>
					<Input
						id="article-slug"
						bind:value={article.slug}
						readonly={locked}
						maxlength={HELP_LIMITS.slug}
						class="h-11 font-mono text-sm md:h-9"
						aria-invalid={slugError || slugInvalid ? true : undefined}
						aria-describedby="article-slug-hint"
					/>
					<p
						id="article-slug-hint"
						class={slugError || slugInvalid
							? 'text-xs text-destructive'
							: 'text-xs text-muted-foreground'}
					>
						{slugError ??
							(slugInvalid
								? m.admin_super_help_slug_invalid()
								: locked
									? m.admin_super_help_slug_locked_hint()
									: m.admin_super_help_slug_hint())}
					</p>
				</div>
				<div class="min-w-0 space-y-1.5">
					<Label for="article-icon" class="text-sm">{m.admin_super_help_icon()}</Label>
					<Select.Root
						type="single"
						value={article.icon}
						onValueChange={(value) => (article.icon = value as HelpIcon)}
					>
						<Select.Trigger id="article-icon" class="h-11 w-full md:h-9">
							{article.icon}
						</Select.Trigger>
						<Select.Content>
							{#each HELP_ICONS as icon (icon)}
								<Select.Item value={icon} label={icon}>{icon}</Select.Item>
							{/each}
						</Select.Content>
					</Select.Root>
				</div>
				<div class="space-y-1.5">
					<span class="text-sm leading-none font-medium">{m.admin_super_help_published()}</span>
					<label class="flex min-h-11 items-center gap-3 text-sm md:min-h-9">
						<Switch
							id="article-published"
							bind:checked={article.published}
							disabled={publishBlocked}
						/>
						{article.published
							? m.admin_super_help_published_on()
							: m.admin_super_help_published_off()}
					</label>
					{#if publishBlocked}
						<p class="text-xs text-warning">
							{m.admin_super_help_publish_blocked({ count: gaps.length })}
						</p>
					{/if}
				</div>
			</div>

			<LocalizedField
				id="article-title"
				label={m.admin_super_help_field_title()}
				bind:value={article.title}
				path={`${path}.title`}
				{errors}
				maxLength={HELP_LIMITS.shortText}
			/>
			<LocalizedField
				id="article-summary"
				label={m.admin_super_help_summary()}
				bind:value={article.summary}
				path={`${path}.summary`}
				{errors}
				maxLength={HELP_LIMITS.summary}
				multiline
				rows={3}
			/>

			<div class="space-y-2">
				<p class="text-sm leading-none font-medium">{m.admin_super_help_cover()}</p>
				<p class="text-xs text-muted-foreground">{m.admin_super_help_cover_hint()}</p>
				{#if article.coverImage}
					<HelpImageField
						path={`${path}.coverImage`}
						url={article.coverImage.url}
						bind:alt={article.coverImage.alt}
						{errors}
						onPick={(url) => {
							if (article.coverImage) article.coverImage.url = url;
						}}
						onRemove={() => (article.coverImage = null)}
					/>
				{:else}
					<HelpImageField
						path={`${path}.coverImage`}
						url=""
						{errors}
						onPick={(url) => (article.coverImage = { url, alt: emptyLocalized() })}
					/>
				{/if}
			</div>

			<div class="grid gap-5">
				{#if article.seoTitle}
					<div class="space-y-2">
						<LocalizedField
							id="article-seo-title"
							label={m.admin_super_help_seo_title()}
							bind:value={article.seoTitle}
							path={`${path}.seoTitle`}
							{errors}
							maxLength={HELP_LIMITS.seoTitle}
						/>
						<Button
							type="button"
							variant="ghost"
							class="h-11 md:h-8"
							onclick={() => (article.seoTitle = null)}
						>
							{m.admin_super_help_seo_remove()}
						</Button>
					</div>
				{:else}
					<Button
						type="button"
						variant="outline"
						class="h-11 justify-self-start md:h-8"
						onclick={() => (article.seoTitle = emptyLocalized())}
					>
						{m.admin_super_help_seo_title_add()}
					</Button>
				{/if}

				{#if article.seoDescription}
					<div class="space-y-2">
						<LocalizedField
							id="article-seo-description"
							label={m.admin_super_help_seo_description()}
							bind:value={article.seoDescription}
							path={`${path}.seoDescription`}
							{errors}
							maxLength={HELP_LIMITS.seoDescription}
							multiline
							rows={2}
						/>
						<Button
							type="button"
							variant="ghost"
							class="h-11 md:h-8"
							onclick={() => (article.seoDescription = null)}
						>
							{m.admin_super_help_seo_remove()}
						</Button>
					</div>
				{:else}
					<Button
						type="button"
						variant="outline"
						class="h-11 justify-self-start md:h-8"
						onclick={() => (article.seoDescription = emptyLocalized())}
					>
						{m.admin_super_help_seo_description_add()}
					</Button>
				{/if}
				<p class="text-xs text-muted-foreground">{m.admin_super_help_seo_hint()}</p>
			</div>
		</Card.Content>
	</Card.Root>

	<Card.Root>
		<Card.Header>
			<Card.Title>{m.admin_super_help_blocks()}</Card.Title>
			<Card.Description>
				{m.admin_super_help_blocks_desc()}
				<span class="tabular-nums">{article.blocks.length}/{HELP_LIMITS.blocks}</span>
			</Card.Description>
			<Card.Action>
				<DropdownMenu.Root>
					<DropdownMenu.Trigger
						class={buttonVariants({ variant: 'outline' }) + ' h-11 md:h-8'}
						disabled={article.blocks.length >= HELP_LIMITS.blocks}
					>
						<Plus class="size-4" />
						{m.admin_super_help_add_block()}
					</DropdownMenu.Trigger>
					<DropdownMenu.Content align="end">
						{#each BLOCK_TYPES as type (type)}
							<DropdownMenu.Item onSelect={() => addBlock(type)}>
								{blockLabels[type]()}
							</DropdownMenu.Item>
						{/each}
					</DropdownMenu.Content>
				</DropdownMenu.Root>
			</Card.Action>
		</Card.Header>
		<Card.Content class="space-y-4">
			{#if article.blocks.length === 0}
				<p class="text-sm text-muted-foreground">{m.admin_super_help_blocks_empty()}</p>
			{/if}
			{#each article.blocks as block, b (block)}
				<HelpBlockEditor
					bind:block={article.blocks[b]}
					path={`${path}.blocks.${b}`}
					label={blockLabels[block.type]()}
					index={b}
					count={article.blocks.length}
					{errors}
					onMove={(delta) => moveItem(article.blocks, b, delta)}
					onRemove={() => article.blocks.splice(b, 1)}
				/>
			{/each}
		</Card.Content>
	</Card.Root>
</div>
