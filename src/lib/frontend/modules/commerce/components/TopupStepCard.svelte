<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		/** DOM id of the section; the title gets `${id}-title`. */
		id: string;
		title: string;
		/** Step number badge; omitted for cards that are not steps (the description). */
		number?: number;
		children: Snippet;
	}

	let { id, title, number, children }: Props = $props();
</script>

<section
	{id}
	class="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 sm:p-6"
	aria-labelledby="{id}-title"
>
	<header class="flex items-center gap-3">
		{#if number !== undefined}
			<span
				class="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground"
				aria-hidden="true"
			>
				{number}
			</span>
		{/if}
		<h2 id="{id}-title" class="text-base font-semibold text-foreground">{title}</h2>
	</header>
	{@render children()}
</section>
