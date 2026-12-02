<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { onMount } from 'svelte';
	import { site } from '#lib/frontend/modules/commerce/site.svelte.ts';
	import { FOOTER_LINKS, footerLegal } from '#lib/frontend/content/navigation.topup.ts';

	onMount(() => {
		void site.ensure();
	});
</script>

<footer class="mt-12 w-full border-t bg-background md:mt-16" data-name="Footer">
	<div
		class="mx-auto flex w-full max-w-7xl flex-col gap-3 px-4 py-6 text-sm text-muted-foreground md:gap-4 md:py-8"
	>
		<nav
			class="grid grid-cols-2 gap-x-4 gap-y-0 sm:flex sm:flex-wrap sm:gap-x-6 sm:gap-y-2"
			aria-label={m.components_footer_label()}
		>
			{#each FOOTER_LINKS as link (link.href)}
				<a
					href={link.href}
					class="flex min-h-10 items-center hover:text-foreground hover:underline sm:inline-flex sm:min-h-0"
					>{link.label}</a
				>
			{/each}
		</nav>
		{#if site.contact.email}
			<p class="break-all">{site.contact.email}</p>
		{/if}
		<p class="text-xs">{footerLegal(site.storeName)}</p>
	</div>
</footer>
