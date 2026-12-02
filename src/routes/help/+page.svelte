<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { invalidateAll } from '$app/navigation';
	import SiteHeader from '#lib/frontend/components/SiteHeader.svelte';
	import SiteFooter from '#lib/frontend/components/SiteFooter.svelte';
	import Seo from '#lib/frontend/components/Seo.svelte';
	import HelpHome from '#lib/frontend/components/help/HelpHome.svelte';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import * as Card from '#lib/frontend/components/ui/card/index.ts';
	import { Skeleton } from '#lib/frontend/components/ui/skeleton/index.ts';
	import { currentLocale } from '#lib/frontend/i18n/locale.ts';
	import { helpFaqJsonLd, metaForRoute } from '#lib/frontend/modules/seo/index.ts';
	import { site } from '#lib/frontend/modules/commerce/site.svelte.ts';
	import { localize } from '#shared/help.ts';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const locale = currentLocale();
</script>

<div class="flex min-h-screen w-full flex-col bg-background" data-name="Help">
	<SiteHeader />
	<main class="flex-1">
		{#await data.content}
			<div
				class="mx-auto max-w-[1280px] px-4 pt-6 pb-10 md:px-8 md:py-16"
				aria-busy="true"
				aria-live="polite"
			>
				<span class="sr-only">{m.storefront_help_loading()}</span>
				<div class="mx-auto flex max-w-2xl flex-col items-center gap-4">
					<Skeleton class="h-5 w-20 rounded-full" />
					<Skeleton class="h-8 w-3/4 md:h-10" />
					<Skeleton class="h-4 w-2/3" />
					<Skeleton class="h-11 w-full max-w-xl" />
				</div>
				<div class="mt-10 flex flex-col gap-2 md:mt-12 md:grid md:grid-cols-3 md:gap-4">
					{#each [0, 1, 2] as item (item)}
						<Skeleton class="h-14 w-full rounded-xl md:h-32" />
					{/each}
				</div>
			</div>
		{:then content}
			<Seo
				meta={{
					...metaForRoute('/help', site.storeName, site.seo),
					jsonLd: helpFaqJsonLd(
						content.home.faqs.map((faq) => ({
							question: localize(faq.question, locale),
							answer: localize(faq.answer, locale)
						}))
					)
				}}
			/>
			<HelpHome {content} />
		{:catch}
			<div class="mx-auto flex max-w-[1280px] px-4 py-16 md:px-8">
				<Card.Root class="mx-auto w-full max-w-lg">
					<Card.Content class="flex flex-col items-center gap-4 py-12 text-center">
						<p class="text-sm text-muted-foreground">{m.storefront_help_load_failed()}</p>
						<Button onclick={() => void invalidateAll()}>{m.common_retry()}</Button>
					</Card.Content>
				</Card.Root>
			</div>
		{/await}
	</main>
	<SiteFooter />
</div>
