<script lang="ts">
	import { Plus } from '@lucide/svelte';
	import { m } from '#lib/paraglide/messages.js';
	import * as Card from '#lib/frontend/components/ui/card/index.ts';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import { Switch } from '#lib/frontend/components/ui/switch/index.ts';
	import { Label } from '#lib/frontend/components/ui/label/index.ts';
	import LocalizedField from './LocalizedField.svelte';
	import HrefInput from './HrefInput.svelte';
	import HelpLinkFields from './HelpLinkFields.svelte';
	import IconSelect from './IconSelect.svelte';
	import ListControls from './ListControls.svelte';
	import { moveItem, uniqueId, type ConfirmSpec } from './draft.ts';
	import { HELP_LIMITS, emptyLocalized, type HelpHome } from '#shared/help.ts';

	let {
		home = $bindable(),
		errors = {},
		onAsk
	}: {
		home: HelpHome;
		errors?: Record<string, string>;
		onAsk: (spec: ConfirmSpec) => void;
	} = $props();

	function addTopic() {
		if (home.topics.length >= HELP_LIMITS.topics) return;
		home.topics.push({
			id: uniqueId(
				'',
				home.topics.map((topic) => topic.id),
				'topic'
			),
			icon: 'circle-help',
			title: emptyLocalized(),
			description: emptyLocalized(),
			href: '/'
		});
	}

	function askRemoveTopic(index: number) {
		const id = home.topics[index]?.id;
		onAsk({
			title: m.admin_super_help_delete_topic_title(),
			description: m.admin_super_help_delete_desc(),
			confirmLabel: m.common_delete(),
			destructive: true,
			action: () => {
				const at = home.topics.findIndex((topic) => topic.id === id);
				if (at >= 0) home.topics.splice(at, 1);
			}
		});
	}
</script>

<div class="space-y-6">
	<Card.Root>
		<Card.Header>
			<Card.Title>{m.admin_super_help_section_hero()}</Card.Title>
			<Card.Description>{m.admin_super_help_section_hero_desc()}</Card.Description>
		</Card.Header>
		<Card.Content class="space-y-4">
			<LocalizedField
				id="help-hero-badge"
				label={m.admin_super_help_hero_badge()}
				bind:value={home.hero.badge}
				path="home.hero.badge"
				{errors}
				maxLength={HELP_LIMITS.shortText}
			/>
			<LocalizedField
				id="help-hero-title"
				label={m.admin_super_help_hero_title()}
				bind:value={home.hero.title}
				path="home.hero.title"
				{errors}
				maxLength={HELP_LIMITS.shortText}
			/>
			<LocalizedField
				id="help-hero-subtitle"
				label={m.admin_super_help_hero_subtitle()}
				bind:value={home.hero.subtitle}
				path="home.hero.subtitle"
				{errors}
				maxLength={HELP_LIMITS.summary}
				multiline
				rows={2}
			/>
			<LocalizedField
				id="help-hero-search"
				label={m.admin_super_help_hero_search()}
				bind:value={home.hero.searchPlaceholder}
				path="home.hero.searchPlaceholder"
				{errors}
				maxLength={HELP_LIMITS.shortText}
			/>
		</Card.Content>
	</Card.Root>

	<Card.Root>
		<Card.Header>
			<Card.Title>{m.admin_super_help_topics()}</Card.Title>
			<Card.Description>{m.admin_super_help_topics_desc()}</Card.Description>
			<Card.Action>
				<Button
					type="button"
					variant="outline"
					class="h-11 md:h-8"
					disabled={home.topics.length >= HELP_LIMITS.topics}
					onclick={addTopic}
				>
					<Plus class="size-4" />
					{m.admin_super_help_add_topic()}
				</Button>
			</Card.Action>
		</Card.Header>
		<Card.Content class="space-y-4">
			{#if home.topics.length === 0}
				<p class="text-sm text-muted-foreground">{m.admin_super_help_topics_empty()}</p>
			{/if}
			{#each home.topics as topic, i (topic)}
				{@const name = m.admin_super_help_topic_n({ n: i + 1 })}
				<div class="space-y-3 rounded-lg border p-3 md:p-4">
					<div class="flex flex-wrap items-center justify-between gap-2">
						<div class="flex min-w-0 flex-1 flex-wrap items-center gap-2">
							<Label for={`topic-icon-${i}`} class="text-sm font-medium">
								{m.admin_super_help_topic_icon()}
							</Label>
							<IconSelect id={`topic-icon-${i}`} bind:value={topic.icon} />
						</div>
						<ListControls
							{name}
							index={i}
							count={home.topics.length}
							onMove={(delta) => moveItem(home.topics, i, delta)}
							onRemove={() => askRemoveTopic(i)}
						/>
					</div>
					<LocalizedField
						id={`topic-${i}-title`}
						label={m.admin_super_help_field_title()}
						bind:value={topic.title}
						path={`home.topics.${i}.title`}
						{errors}
						maxLength={HELP_LIMITS.shortText}
					/>
					<LocalizedField
						id={`topic-${i}-description`}
						label={m.admin_super_help_topic_description()}
						bind:value={topic.description}
						path={`home.topics.${i}.description`}
						{errors}
						maxLength={HELP_LIMITS.summary}
						multiline
						rows={2}
					/>
					<HrefInput
						id={`topic-${i}-href`}
						label={m.admin_super_help_href()}
						bind:value={topic.href}
						path={`home.topics.${i}.href`}
						{errors}
					/>
				</div>
			{/each}
		</Card.Content>
	</Card.Root>

	<Card.Root>
		<Card.Header>
			<Card.Title>{m.admin_super_help_section_contact()}</Card.Title>
			<Card.Description>{m.admin_super_help_section_contact_desc()}</Card.Description>
		</Card.Header>
		<Card.Content class="space-y-4">
			<LocalizedField
				id="help-contact-title"
				label={m.admin_super_help_field_title()}
				bind:value={home.contact.title}
				path="home.contact.title"
				{errors}
				maxLength={HELP_LIMITS.shortText}
			/>
			<LocalizedField
				id="help-contact-body"
				label={m.admin_super_help_contact_body()}
				bind:value={home.contact.body}
				path="home.contact.body"
				{errors}
				maxLength={HELP_LIMITS.summary}
				multiline
				rows={2}
			/>
			<div class="grid gap-2 sm:grid-cols-3">
				<label class="flex min-h-11 items-center gap-3 text-sm">
					<Switch id="help-contact-whatsapp" bind:checked={home.contact.showWhatsapp} />
					{m.admin_super_help_show_whatsapp()}
				</label>
				<label class="flex min-h-11 items-center gap-3 text-sm">
					<Switch id="help-contact-email" bind:checked={home.contact.showEmail} />
					{m.admin_super_help_show_email()}
				</label>
				<label class="flex min-h-11 items-center gap-3 text-sm">
					<Switch id="help-contact-phone" bind:checked={home.contact.showPhone} />
					{m.admin_super_help_show_phone()}
				</label>
			</div>
			<p class="text-xs text-muted-foreground">{m.admin_super_help_contact_values_hint()}</p>
			<div class="grid gap-4 md:grid-cols-2">
				<HelpLinkFields
					id="help-contact-primary"
					title={m.admin_super_help_primary_button()}
					bind:link={home.contact.primaryCta}
					path="home.contact.primaryCta"
					{errors}
				/>
				<HelpLinkFields
					id="help-contact-secondary"
					title={m.admin_super_help_secondary_button()}
					bind:link={home.contact.secondaryCta}
					path="home.contact.secondaryCta"
					{errors}
				/>
			</div>
		</Card.Content>
	</Card.Root>

	<Card.Root>
		<Card.Header>
			<Card.Title>{m.admin_super_help_section_empty()}</Card.Title>
			<Card.Description>{m.admin_super_help_section_empty_desc()}</Card.Description>
		</Card.Header>
		<Card.Content>
			<LocalizedField
				id="help-empty-state"
				label={m.admin_super_help_empty_state()}
				bind:value={home.emptyState}
				path="home.emptyState"
				{errors}
				maxLength={HELP_LIMITS.summary}
				multiline
				rows={2}
			/>
		</Card.Content>
	</Card.Root>
</div>
