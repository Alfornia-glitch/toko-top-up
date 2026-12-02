<script lang="ts">
	import { ChevronRight } from '@lucide/svelte';
	import { m } from '#lib/paraglide/messages.js';
	import * as Card from '#lib/frontend/components/ui/card/index.ts';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import { currentLocale } from '#lib/frontend/i18n/locale.ts';
	import { localize, type HelpTopic } from '#shared/help.ts';
	import HelpIcon from './HelpIcon.svelte';

	/** `row` is the mobile list item, `card` the desktop grid item. */
	let { topic, variant }: { topic: HelpTopic; variant: 'row' | 'card' } = $props();

	const locale = currentLocale();
	const title = $derived(localize(topic.title, locale));
	const description = $derived(localize(topic.description, locale));
	const external = $derived(topic.href.startsWith('https:'));
</script>

{#if variant === 'row'}
	<a
		href={topic.href}
		target={external ? '_blank' : undefined}
		rel={external ? 'noopener noreferrer nofollow' : undefined}
		class="flex min-h-14 items-center gap-3 px-4 py-3 transition-colors hover:bg-muted active:bg-muted"
		data-name="Help topic"
	>
		<span
			class="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted"
			aria-hidden="true"
		>
			<HelpIcon name={topic.icon} class="size-4 text-foreground" />
		</span>
		<span class="flex min-w-0 flex-1 flex-col gap-0.5">
			<span class="text-[15px] leading-5 font-medium text-foreground">{title}</span>
			<span class="line-clamp-2 text-xs leading-4 text-muted-foreground">{description}</span>
		</span>
		<ChevronRight class="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
	</a>
{:else}
	<Card.Root class="h-full" data-name="Help topic">
		<Card.Header>
			<div class="mb-2 flex size-10 items-center justify-center rounded-full bg-muted">
				<HelpIcon name={topic.icon} class="size-5 text-foreground" />
			</div>
			<Card.Title class="font-['Geist:SemiBold'] text-lg text-foreground">{title}</Card.Title>
			<Card.Description class="font-['Geist:Regular'] text-muted-foreground"
				>{description}</Card.Description
			>
		</Card.Header>
		<Card.Footer class="mt-auto justify-start bg-transparent">
			<Button
				variant="link"
				href={topic.href}
				target={external ? '_blank' : undefined}
				rel={external ? 'noopener noreferrer nofollow' : undefined}
				class="h-10 px-0 sm:h-8">{m.storefront_help_learn_more()}</Button
			>
		</Card.Footer>
	</Card.Root>
{/if}
