<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { page } from '$app/state';
	import SiteHeader from '#lib/frontend/components/SiteHeader.svelte';
	import SiteFooter from '#lib/frontend/components/SiteFooter.svelte';
	import Seo from '#lib/frontend/components/Seo.svelte';
	import HelpBlocks from '#lib/frontend/components/help/HelpBlocks.svelte';
	import HelpIcon from '#lib/frontend/components/help/HelpIcon.svelte';
	import HelpImage from '#lib/frontend/components/help/HelpImage.svelte';
	import HelpArticleCard from '#lib/frontend/components/help/HelpArticleCard.svelte';
	import * as Breadcrumb from '#lib/frontend/components/ui/breadcrumb/index.ts';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import { currentLocale } from '#lib/frontend/i18n/locale.ts';
	import {
		breadcrumbJsonLd,
		helpArticleMeta,
		pageOrigin
	} from '#lib/frontend/modules/seo/index.ts';
	import { site } from '#lib/frontend/modules/commerce/site.svelte.ts';
	import { localize } from '#shared/help.ts';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const locale = currentLocale();
	const article = $derived(data.article);
	const title = $derived(localize(article.title, locale));
	const summary = $derived(localize(article.summary, locale));
	const origin = $derived(pageOrigin(site.seo, page.data.publicOrigin, page.url.origin));

	const meta = $derived({
		...helpArticleMeta(article, site.storeName, site.seo, locale),
		jsonLd: [
			breadcrumbJsonLd([
				{ name: m.common_home(), url: `${origin}/` },
				{ name: m.storefront_help_breadcrumb(), url: `${origin}/help` },
				{ name: title, url: `${origin}/help/${article.slug}` }
			])
		]
	});
</script>

<Seo {meta} />

<div class="flex min-h-screen w-full flex-col bg-background" data-name="Help article">
	<SiteHeader />
	<main class="flex-1">
		<div class="mx-auto w-full max-w-[1280px] px-4 pt-4 pb-10 md:px-8 md:pt-8 md:pb-16">
			<Breadcrumb.Root>
				<Breadcrumb.List>
					<Breadcrumb.Item>
						<Breadcrumb.Link href="/">{m.common_home()}</Breadcrumb.Link>
					</Breadcrumb.Item>
					<Breadcrumb.Separator />
					<Breadcrumb.Item>
						<Breadcrumb.Link href="/help">{m.storefront_help_breadcrumb()}</Breadcrumb.Link>
					</Breadcrumb.Item>
					<Breadcrumb.Separator />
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
					{#if data.related.length > 0}
						<section aria-labelledby="related-heading" class="flex flex-col gap-3">
							<h2 id="related-heading" class="text-lg font-bold text-foreground">
								{m.storefront_help_related()}
							</h2>
							<ul class="flex flex-col gap-3">
								{#each data.related as related (related.id)}
									<li><HelpArticleCard article={related} /></li>
								{/each}
							</ul>
						</section>
					{/if}
					<Button variant="outline" href="/help" class="h-11 w-full md:h-9">
						{m.storefront_help_back()}
					</Button>
				</aside>
			</div>
		</div>
	</main>
	<SiteFooter />
</div>
