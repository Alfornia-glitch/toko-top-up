<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import {
		jsonLdText,
		metaTags,
		pageOrigin,
		type PageMeta
	} from '#lib/frontend/modules/seo/index.ts';
	import { site } from '#lib/frontend/modules/commerce/site.svelte.ts';

	let { meta }: { meta: PageMeta } = $props();

	const origin = $derived(pageOrigin(site.seo, page.data.publicOrigin, page.url.origin));
	const url = $derived(`${origin}${page.url.pathname}`);
	const tags = $derived(metaTags(meta, { url, origin, siteName: site.storeName, seo: site.seo }));
	const jsonLd = $derived(
		(meta.jsonLd ?? [])
			.map((block) => `<script type="application/ld+json">${jsonLdText(block)}</` + 'script>')
			.join('')
	);

	// The shell arrives with server-injected tags; replace them so client navigation stays accurate.
	onMount(() => {
		for (const node of document.head.querySelectorAll('[data-seo="ssr"]')) node.remove();
	});
</script>

<svelte:head>
	<title>{meta.title}</title>
	<link rel="canonical" href={url} />
	{#each tags as tag (tag.key)}
		{#if tag.kind === 'name'}
			<meta name={tag.key} content={tag.content} />
		{:else}
			<meta property={tag.key} content={tag.content} />
		{/if}
	{/each}
	<!-- eslint-disable-next-line svelte/no-at-html-tags -- jsonLdText escapes `<` -->
	{@html jsonLd}
</svelte:head>
