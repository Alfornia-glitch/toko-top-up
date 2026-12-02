<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { page } from '$app/state';
	import SiteHeader from '#lib/frontend/components/SiteHeader.svelte';
	import SiteFooter from '#lib/frontend/components/SiteFooter.svelte';
	import Seo from '#lib/frontend/components/Seo.svelte';
	import HelpArticleView from '#lib/frontend/components/help/HelpArticleView.svelte';
	import { currentLocale } from '#lib/frontend/i18n/locale.ts';
	import {
		breadcrumbJsonLd,
		helpArticleMeta,
		pageOrigin
	} from '#lib/frontend/modules/seo/index.ts';
	import { site } from '#lib/frontend/modules/commerce/site.svelte.ts';
	import { articlePath, localize } from '#shared/help.ts';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const locale = currentLocale();
	const article = $derived(data.article);
	const title = $derived(localize(article.title, locale));
	const origin = $derived(pageOrigin(site.seo, page.data.publicOrigin, page.url.origin));

	const meta = $derived({
		...helpArticleMeta(article, site.storeName, site.seo, locale),
		jsonLd: [
			breadcrumbJsonLd([
				{ name: m.common_home(), url: `${origin}/` },
				{ name: m.storefront_help_breadcrumb(), url: `${origin}/help` },
				{ name: title, url: `${origin}${articlePath(article.slug)}` }
			])
		]
	});
</script>

<Seo {meta} />

<div class="flex min-h-screen w-full flex-col bg-background" data-name="Help article">
	<SiteHeader />
	<main class="flex-1">
		<HelpArticleView {article} related={data.related} />
	</main>
	<SiteFooter />
</div>
