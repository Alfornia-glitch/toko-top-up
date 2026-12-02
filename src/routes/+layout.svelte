<script lang="ts">
	import './layout.css';
	import { page } from '$app/state';
	import favicon from '#lib/assets/favicon.svg';
	import { syncDocumentLang } from '#lib/frontend/i18n/locale.ts';
	import Seo from '#lib/frontend/components/Seo.svelte';
	import { DYNAMIC_SEO_ROUTES, metaForRoute, pageOrigin } from '#lib/frontend/modules/seo/index.ts';
	import { site } from '#lib/frontend/modules/commerce/site.svelte.ts';
	import { onMount, untrack } from 'svelte';
	import type { SiteSettings } from '#lib/frontend/modules/commerce/models.ts';
	import { applyThemeMode } from '#lib/frontend/modules/commerce/theme-mode.ts';
	import { themePreference } from '#lib/frontend/modules/commerce/theme-preference.svelte.ts';
	import { themeToCss } from '#shared/theme.ts';

	let { children } = $props();

	// During SSR the layout's head and <Seo> render before the landing page's script runs, so the
	// server-loaded settings are applied here first. The page hydrates them again on client navigation.
	const landingSite = untrack(() => page.data.site as SiteSettings | null | undefined);
	if (landingSite) site.hydrate(landingSite);

	syncDocumentLang();

	onMount(() => {
		void site.ensure();

		// Dev only: the Svelte inspector toggle is wired to Alt+X. Kept out of SSR (no `window` there).
		if (!import.meta.env.DEV) return;
		const toggleInspector = (e: MouseEvent) => {
			const target = e.target as Element | null;
			if (!target?.closest?.('#svelte-inspector-toggle')) return;
			e.preventDefault();
			e.stopImmediatePropagation();
			document.body.dispatchEvent(
				new KeyboardEvent('keydown', { key: 'x', code: 'KeyX', altKey: true, bubbles: true })
			);
		};
		window.addEventListener('click', toggleInspector, true);
		return () => window.removeEventListener('click', toggleInspector, true);
	});

	// A visitor's own choice wins; otherwise the superadmin's scheme applies.
	$effect(() => applyThemeMode(themePreference.effective(site.theme.mode)));

	const themeCss = $derived(themeToCss(site.theme));

	const seoOrigin = $derived(pageOrigin(site.seo, page.data.publicOrigin, page.url.origin));
	// The landing page also gets WebSite and Organization structured data, built from the store.
	const seoMeta = $derived(
		metaForRoute(
			page.route.id,
			site.storeName,
			site.seo,
			page.route.id === '/'
				? {
						origin: seoOrigin,
						logoUrl: site.logoUrl,
						contact: site.contact,
						social: site.social
					}
				: undefined
		)
	);
</script>

<svelte:head>
	<link rel="icon" href={site.logoUrl || favicon} />
	<!-- Mirrors the style tag the server writes, so a saved theme applies without a reload. -->
	{@html `<style id="theme-overrides-live">${themeCss}</style>`}
</svelte:head>

{#if !DYNAMIC_SEO_ROUTES.has(page.route.id ?? '')}
	<Seo meta={seoMeta} />
{/if}

<div class="commerce-app min-h-screen w-full">
	{@render children()}
</div>
