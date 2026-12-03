<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { Input } from '#lib/frontend/components/ui/input/index.ts';
	import { Label } from '#lib/frontend/components/ui/label/index.ts';
	import { Textarea } from '#lib/frontend/components/ui/textarea/index.ts';
	import { cn } from '#lib/frontend/utils.ts';
	import type { Localized } from '#shared/help.ts';

	/** Indonesian and English inputs for one `Localized` value, side by side from md up. */
	let {
		id,
		label,
		value = $bindable(),
		path,
		errors = {},
		maxLength,
		multiline = false,
		rows = 3,
		class: className
	}: {
		id: string;
		label: string;
		value: Localized;
		/** Dotted path of the field in the content (`home.hero.title`), used for server errors. */
		path: string;
		errors?: Record<string, string>;
		maxLength: number;
		multiline?: boolean;
		rows?: number;
		class?: string;
	} = $props();
</script>

{#snippet side(lang: 'id' | 'en', name: string)}
	{@const fieldId = `${id}-${lang}`}
	{@const hintId = `${fieldId}-hint`}
	{@const error = errors[`${path}.${lang}`]}
	{@const empty = value[lang].trim() === ''}
	<div class="min-w-0 space-y-1">
		<div class="flex items-center justify-between gap-2">
			<Label for={fieldId} class="text-xs font-normal text-muted-foreground">{name}</Label>
			<span class="text-xs text-muted-foreground tabular-nums">
				{value[lang].length}/{maxLength}
			</span>
		</div>
		{#if multiline}
			<Textarea
				id={fieldId}
				bind:value={value[lang]}
				{rows}
				maxlength={maxLength}
				aria-invalid={error ? true : undefined}
				aria-describedby={hintId}
			/>
		{:else}
			<Input
				id={fieldId}
				bind:value={value[lang]}
				maxlength={maxLength}
				class="h-11 md:h-9"
				aria-invalid={error ? true : undefined}
				aria-describedby={hintId}
			/>
		{/if}
		{#if error || empty}
			<p id={hintId} class={cn('text-xs', error ? 'text-destructive' : 'text-warning')}>
				{error ??
					(lang === 'en' ? m.admin_super_help_missing_en() : m.admin_super_help_missing_id())}
			</p>
		{/if}
	</div>
{/snippet}

<div role="group" aria-label={label} class={cn('space-y-1.5', className)}>
	<p class="text-sm leading-none font-medium">{label}</p>
	<div class="grid gap-3 md:grid-cols-2 md:gap-4">
		{@render side('id', m.admin_super_help_lang_id())}
		{@render side('en', m.admin_super_help_lang_en())}
	</div>
</div>
