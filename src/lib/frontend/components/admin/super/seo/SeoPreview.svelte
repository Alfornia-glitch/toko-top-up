<script lang="ts">
	import { ImagePlus } from '@lucide/svelte';
	import * as Card from '#lib/frontend/components/ui/card/index.ts';
	import { m } from '#lib/paraglide/messages.js';

	let {
		origin,
		path,
		title,
		description,
		imageUrl
	}: {
		origin: string;
		path: string;
		title: string;
		description: string;
		imageUrl: string | null;
	} = $props();

	const host = $derived(origin.replace(/^https?:\/\//, ''));
	const crumbs = $derived(path === '/' ? '' : ` › ${path.split('/').filter(Boolean).join(' › ')}`);
	const url = $derived(origin + (path === '/' ? '' : path));
</script>

<div class="space-y-4">
	<Card.Root>
		<Card.Header>
			<Card.Title class="text-sm">{m.admin_super_seo_preview_google()}</Card.Title>
		</Card.Header>
		<Card.Content class="space-y-1">
			<p class="truncate text-xs text-muted-foreground">{host}{crumbs}</p>
			<p class="line-clamp-2 text-lg leading-snug text-primary">{title}</p>
			<p class="line-clamp-3 text-sm text-muted-foreground">{description}</p>
		</Card.Content>
	</Card.Root>

	<Card.Root>
		<Card.Header>
			<Card.Title class="text-sm">{m.admin_super_seo_preview_social()}</Card.Title>
		</Card.Header>
		<Card.Content>
			<div class="overflow-hidden rounded-lg border bg-background">
				<div class="flex aspect-[1.91/1] items-center justify-center bg-muted">
					{#if imageUrl}
						<img src={imageUrl} alt="" class="size-full object-cover" />
					{:else}
						<ImagePlus class="size-8 text-muted-foreground" aria-hidden="true" />
					{/if}
				</div>
				<div class="space-y-0.5 border-t p-3">
					<p class="truncate text-xs text-muted-foreground uppercase">{host}</p>
					<p class="line-clamp-2 text-sm font-medium">{title}</p>
					<p class="line-clamp-2 text-xs text-muted-foreground">{description}</p>
				</div>
			</div>
			<p class="mt-2 truncate text-xs text-muted-foreground">{url}</p>
		</Card.Content>
	</Card.Root>
</div>
