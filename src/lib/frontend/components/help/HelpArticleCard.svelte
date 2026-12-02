<script lang="ts">
	import { currentLocale } from '#lib/frontend/i18n/locale.ts';
	import { articlePath, localize, type HelpArticle } from '#shared/help.ts';
	import HelpIcon from './HelpIcon.svelte';

	let { article }: { article: HelpArticle } = $props();

	const locale = currentLocale();
	const title = $derived(localize(article.title, locale));
	const summary = $derived(localize(article.summary, locale));
</script>

<a
	href={articlePath(article.slug)}
	class="flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card transition-colors hover:bg-muted"
	data-name="Help article card"
>
	{#if article.coverImage}
		<div class="relative aspect-[16/9] w-full overflow-hidden bg-muted">
			<img
				src={article.coverImage.url}
				alt={localize(article.coverImage.alt, locale)}
				loading="lazy"
				decoding="async"
				class="absolute inset-0 size-full object-cover"
			/>
		</div>
	{:else}
		<div class="flex aspect-[16/9] w-full items-center justify-center bg-muted" aria-hidden="true">
			<HelpIcon name={article.icon} class="size-8 text-muted-foreground" />
		</div>
	{/if}
	<div class="flex flex-1 flex-col gap-1 p-4">
		<span class="font-medium text-foreground">{title}</span>
		{#if summary}
			<span class="line-clamp-2 text-sm leading-5 text-muted-foreground">{summary}</span>
		{/if}
	</div>
</a>
