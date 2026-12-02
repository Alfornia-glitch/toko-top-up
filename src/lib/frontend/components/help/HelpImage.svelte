<script lang="ts">
	import { currentLocale } from '#lib/frontend/i18n/locale.ts';
	import { cn } from '#lib/frontend/utils.ts';
	import { localize, type Localized } from '#shared/help.ts';

	let {
		url,
		alt,
		caption = null,
		class: className
	}: { url: string; alt: Localized; caption?: Localized | null; class?: string } = $props();

	const locale = currentLocale();
	const captionText = $derived(caption ? localize(caption, locale) : '');
</script>

<figure class={cn('flex flex-col gap-2', className)} data-name="Help image">
	<div class="relative aspect-[16/9] w-full overflow-hidden rounded-xl bg-muted">
		<img
			src={url}
			alt={localize(alt, locale)}
			loading="lazy"
			decoding="async"
			class="absolute inset-0 size-full object-cover"
		/>
	</div>
	{#if captionText}
		<figcaption class="text-xs leading-5 text-muted-foreground">{captionText}</figcaption>
	{/if}
</figure>
