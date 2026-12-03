<script lang="ts">
	import { parseInline } from '#shared/help-inline.ts';

	let { text }: { text: string } = $props();

	const tokens = $derived(parseInline(text));
</script>

<span class="whitespace-pre-line"
	>{#each tokens as token, index (index)}{#if token.type === 'text'}{token.value}{:else if token.type === 'strong'}<strong
				class="font-semibold text-foreground">{token.value}</strong
			>{:else}<a
				href={token.href}
				target={token.external ? '_blank' : undefined}
				rel={token.external ? 'noopener noreferrer nofollow' : undefined}
				class="font-medium text-foreground underline underline-offset-4 hover:no-underline"
				>{token.label}</a
			>{/if}{/each}</span
>
