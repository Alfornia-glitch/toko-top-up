<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import LocalizedField from './LocalizedField.svelte';
	import HrefInput from './HrefInput.svelte';
	import { HELP_LIMITS, type HelpLink } from '#shared/help.ts';

	/** Label and link target of one button (topic-level CTAs, contact, CTA block). */
	let {
		id,
		title,
		link = $bindable(),
		path,
		errors = {}
	}: {
		id: string;
		title: string;
		link: HelpLink;
		path: string;
		errors?: Record<string, string>;
	} = $props();
</script>

<div class="space-y-3 rounded-lg border bg-background p-3">
	<p class="text-sm font-medium">{title}</p>
	<LocalizedField
		id={`${id}-label`}
		label={m.admin_super_help_button_label()}
		bind:value={link.label}
		path={`${path}.label`}
		{errors}
		maxLength={HELP_LIMITS.shortText}
	/>
	<HrefInput
		id={`${id}-href`}
		label={m.admin_super_help_href()}
		bind:value={link.href}
		path={`${path}.href`}
		{errors}
	/>
</div>
