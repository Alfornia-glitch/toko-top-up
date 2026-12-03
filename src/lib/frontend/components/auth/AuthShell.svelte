<script lang="ts">
	import type { Snippet } from 'svelte';
	import SiteHeader from '#lib/frontend/components/SiteHeader.svelte';
	import SiteFooter from '#lib/frontend/components/SiteFooter.svelte';
	import ShopixLogo from './ShopixLogo.svelte';
	import * as Card from '#lib/frontend/components/ui/card/index.ts';
	import { cn } from '#lib/frontend/utils.ts';

	let {
		title,
		description,
		children,
		footer,
		icon,
		showLogo = true,
		class: className = ''
	}: {
		title: string;
		description: string;
		children: Snippet;
		footer?: Snippet;
		icon?: Snippet;
		showLogo?: boolean;
		class?: string;
	} = $props();
</script>

<div class={cn('flex min-h-screen w-full flex-col items-center bg-background', className)}>
	<SiteHeader />
	<main
		class="flex w-full min-w-0 flex-1 items-start justify-center bg-background px-5 pt-6 pb-8 md:items-center md:bg-muted/40 md:px-4 md:py-16"
	>
		<Card.Root
			class="w-full max-w-md min-w-0 shadow-sm max-md:gap-6 max-md:bg-transparent max-md:py-0 max-md:shadow-none max-md:ring-0"
		>
			<Card.Header
				class="items-center justify-items-center gap-4 text-center max-md:gap-3 max-md:px-0"
			>
				{#if icon}
					{@render icon()}
				{/if}
				{#if showLogo}
					<ShopixLogo />
				{/if}
				<div class="grid w-full gap-1.5">
					<Card.Title class="text-2xl font-semibold tracking-tight">{title}</Card.Title>
					<Card.Description class="text-sm text-balance break-words">{description}</Card.Description
					>
				</div>
			</Card.Header>
			<Card.Content class="max-md:px-0">
				{@render children()}
			</Card.Content>
			{#if footer}
				<Card.Footer
					class="justify-center border-t bg-muted/30 py-4 max-md:border-t-0 max-md:bg-transparent max-md:p-0 max-md:pt-2 max-md:pb-4"
				>
					{@render footer()}
				</Card.Footer>
			{/if}
		</Card.Root>
	</main>
	<SiteFooter />
</div>
