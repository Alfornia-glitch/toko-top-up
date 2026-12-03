<script lang="ts">
	import { Plus } from '@lucide/svelte';
	import { m } from '#lib/paraglide/messages.js';
	import * as Card from '#lib/frontend/components/ui/card/index.ts';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import LocalizedField from './LocalizedField.svelte';
	import HelpLinkFields from './HelpLinkFields.svelte';
	import ListControls from './ListControls.svelte';
	import { moveItem, newFooterLink, type ConfirmSpec } from './draft.ts';
	import { HELP_LIMITS, type HelpFooter } from '#shared/help.ts';

	let {
		footer = $bindable(),
		errors = {},
		onAsk
	}: {
		footer: HelpFooter;
		errors?: Record<string, string>;
		onAsk: (spec: ConfirmSpec) => void;
	} = $props();

	function addLink() {
		if (footer.links.length >= HELP_LIMITS.footerLinks) return;
		footer.links.push(newFooterLink());
	}

	function askRemoveLink(index: number) {
		const link = footer.links[index];
		onAsk({
			title: m.admin_super_help_delete_footer_link_title(),
			description: m.admin_super_help_delete_desc(),
			confirmLabel: m.common_delete(),
			destructive: true,
			action: () => {
				const at = footer.links.indexOf(link);
				if (at >= 0) footer.links.splice(at, 1);
			}
		});
	}
</script>

<Card.Root>
	<Card.Header>
		<Card.Title>{m.admin_super_help_section_footer()}</Card.Title>
		<Card.Description>
			{m.admin_super_help_section_footer_desc()}
			<span class="tabular-nums">{footer.links.length}/{HELP_LIMITS.footerLinks}</span>
		</Card.Description>
		<Card.Action>
			<Button
				type="button"
				variant="outline"
				class="h-11 md:h-8"
				disabled={footer.links.length >= HELP_LIMITS.footerLinks}
				onclick={addLink}
			>
				<Plus class="size-4" />
				{m.admin_super_help_add_footer_link()}
			</Button>
		</Card.Action>
	</Card.Header>
	<Card.Content class="space-y-4">
		<p class="text-xs text-muted-foreground">{m.admin_super_help_footer_hint()}</p>
		<LocalizedField
			id="help-footer-title"
			label={m.admin_super_help_footer_title()}
			bind:value={footer.title}
			path="footer.title"
			{errors}
			maxLength={HELP_LIMITS.shortText}
		/>
		{#if footer.links.length === 0}
			<p class="text-sm text-muted-foreground">{m.admin_super_help_footer_links_empty()}</p>
		{/if}
		{#each footer.links as link, i (link)}
			{@const name = m.admin_super_help_footer_link_n({ n: i + 1 })}
			<div class="flex items-start gap-2">
				<div class="min-w-0 flex-1">
					<HelpLinkFields
						id={`footer-link-${i}`}
						title={name}
						bind:link={footer.links[i]}
						path={`footer.links.${i}`}
						{errors}
					/>
				</div>
				<ListControls
					{name}
					index={i}
					count={footer.links.length}
					onMove={(delta) => moveItem(footer.links, i, delta)}
					onRemove={() => askRemoveLink(i)}
				/>
			</div>
		{/each}
	</Card.Content>
</Card.Root>
