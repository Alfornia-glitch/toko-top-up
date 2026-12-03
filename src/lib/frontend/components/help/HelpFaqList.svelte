<script lang="ts">
	import { ChevronDown } from '@lucide/svelte';
	import * as Collapsible from '#lib/frontend/components/ui/collapsible/index.ts';
	import InlineText from './InlineText.svelte';

	/** Question and answer already picked for the current locale. */
	let { items }: { items: { id: string; question: string; answer: string }[] } = $props();
</script>

<div class="divide-y divide-border">
	{#each items as item (item.id)}
		<Collapsible.Root class="group/collapsible">
			<Collapsible.Trigger
				class="group/trigger flex min-h-12 w-full items-center justify-between gap-4 px-4 py-3.5 text-left transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-foreground focus-visible:outline-none md:px-6 md:py-4"
			>
				<span class="text-[15px] font-medium text-foreground md:text-base">{item.question}</span>
				<ChevronDown
					class="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-data-[state=open]/trigger:rotate-180"
					aria-hidden="true"
				/>
			</Collapsible.Trigger>
			<Collapsible.Content>
				<div class="px-4 pb-4 text-sm leading-6 text-muted-foreground md:px-6 md:leading-relaxed">
					<InlineText text={item.answer} />
				</div>
			</Collapsible.Content>
		</Collapsible.Root>
	{/each}
</div>
