<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import HelpBlocks from './HelpBlocks.svelte';
	import HelpIcon from './HelpIcon.svelte';
	import HelpImage from './HelpImage.svelte';
	import HelpArticleCard from './HelpArticleCard.svelte';
	import * as Breadcrumb from '#lib/frontend/components/ui/breadcrumb/index.ts';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import { currentLocale } from '#lib/frontend/i18n/locale.ts';
	import { localize, type HelpArticle } from '#shared/help.ts';

	/**
	 * One help article: breadcrumb, cover, title, blocks and related articles. Shared by `/help/[slug]`
	 * and `/privacy-policy`. `inHelp` puts the Help level in the breadcrumb and shows "Back to help".
	 */
	let {
		article,
		related,
		inHelp = true
	}: { article: HelpArticle; related: HelpArticle[]; inHelp?: boolean } = $props();

	const locale = currentLocale();
	const title = $derived(localize(article.title, locale));
	const summary = $derived(localize(article.summary, locale));
</script>

<div class="mx-auto w-full max-w-[1280px] px-4 pt-4 pb-10 md:px-8 md:pt-8 md:pb-16">
	<Breadcrumb.Root>
		<Breadcrumb.List>
			<Breadcrumb.Item>
				<Breadcrumb.Link href="/">{m.common_home()}</Breadcrumb.Link>
			</Breadcrumb.Item>
			<Breadcrumb.Separator />
			{#if inHelp}
				<Breadcrumb.Item>
					<Breadcrumb.Link href="/help">{m.storefront_help_breadcrumb()}</Breadcrumb.Link>
				</Breadcrumb.Item>
				<Breadcrumb.Separator />
			{/if}
			<Breadcrumb.Item>
				<Breadcrumb.Page>{title}</Breadcrumb.Page>
			</Breadcrumb.Item>
		</Breadcrumb.List>
	</Breadcrumb.Root>

	<div class="mt-5 grid gap-8 md:mt-8 md:grid-cols-[minmax(0,1fr)_280px] md:gap-12">
		<article class="flex min-w-0 flex-col gap-6 md:gap-8">
			{#if article.coverImage}
				<HelpImage url={article.coverImage.url} alt={article.coverImage.alt} />
			{/if}

			<header class="flex flex-col gap-3">
				<span class="flex size-10 items-center justify-center rounded-full bg-muted">
					<HelpIcon name={article.icon} class="size-5 text-foreground" />
				</span>
				<h1
					class="text-2xl leading-tight font-bold tracking-tight text-foreground md:text-4xl md:leading-10"
				>
					{title}
				</h1>
				{#if summary}
					<p class="text-sm leading-6 text-muted-foreground md:text-base md:leading-relaxed">
						{summary}
					</p>
				{/if}
			</header>

			<HelpBlocks blocks={article.blocks} />
		</article>

		<aside class="flex flex-col gap-6 md:sticky md:top-6 md:self-start">
			{#if related.length > 0}
				<section aria-labelledby="related-heading" class="flex flex-col gap-3">
					<h2 id="related-heading" class="text-lg font-bold text-foreground">
						{m.storefront_help_related()}
					</h2>
					<ul class="flex flex-col gap-3">
						{#each related as item (item.id)}
							<li><HelpArticleCard article={item} /></li>
						{/each}
					</ul>
				</section>
			{/if}
			{#if inHelp}
				<Button variant="outline" href="/help" class="h-11 w-full md:h-9">
					{m.storefront_help_back()}
				</Button>
			{/if}
		</aside>
	</div>
</div>
