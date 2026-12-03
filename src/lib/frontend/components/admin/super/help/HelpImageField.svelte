<script lang="ts">
	import { ImagePlus } from '@lucide/svelte';
	import { m } from '#lib/paraglide/messages.js';
	import MediaPicker from '#lib/frontend/components/admin/MediaPicker.svelte';
	import LocalizedField from './LocalizedField.svelte';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import { HELP_LIMITS, emptyLocalized, type Localized } from '#shared/help.ts';

	/** Image picked from the media library (folder `media`), with its alt text. */
	let {
		url,
		alt = $bindable(emptyLocalized()),
		path,
		errors = {},
		onPick,
		onRemove
	}: {
		url: string;
		alt?: Localized;
		/** Dotted path of the image object (`articles.0.coverImage`); `.url` and `.alt` are derived. */
		path: string;
		errors?: Record<string, string>;
		onPick: (url: string) => void;
		onRemove?: () => void;
	} = $props();

	let pickerOpen = $state(false);
	const urlError = $derived(errors[`${path}.url`]);
</script>

<div class="space-y-3">
	<div class="flex flex-wrap items-center gap-3">
		<div
			class="flex aspect-[1.91/1] w-40 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted/40"
		>
			{#if url}
				<img src={url} alt={alt.en || alt.id} class="size-full object-cover" />
			{:else}
				<ImagePlus class="size-6 text-muted-foreground" aria-hidden="true" />
			{/if}
		</div>
		<div class="flex flex-wrap gap-2">
			<Button
				type="button"
				variant="outline"
				class="h-11 md:h-8"
				onclick={() => (pickerOpen = true)}
			>
				{url ? m.admin_super_help_image_replace() : m.admin_super_help_image_choose()}
			</Button>
			{#if url && onRemove}
				<Button type="button" variant="ghost" class="h-11 md:h-8" onclick={onRemove}>
					{m.admin_super_help_image_remove()}
				</Button>
			{/if}
		</div>
	</div>
	{#if urlError}
		<p class="text-xs text-destructive">{urlError}</p>
	{/if}
	{#if url}
		<LocalizedField
			id={`${path}-alt`}
			label={m.admin_super_help_image_alt()}
			bind:value={alt}
			path={`${path}.alt`}
			{errors}
			maxLength={HELP_LIMITS.imageAlt}
		/>
	{/if}
</div>

<MediaPicker bind:open={pickerOpen} folder="media" onSelect={(asset) => onPick(asset.url)} />
