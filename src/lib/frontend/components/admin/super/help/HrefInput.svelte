<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { Input } from '#lib/frontend/components/ui/input/index.ts';
	import { Label } from '#lib/frontend/components/ui/label/index.ts';
	import { cn } from '#lib/frontend/utils.ts';
	import { HELP_LIMITS, isHelpHref } from '#shared/help.ts';

	/** A link target: `/path` or an https URL. Shows a hint, or the reason it is not accepted. */
	let {
		id,
		label,
		value = $bindable(),
		path,
		errors = {}
	}: {
		id: string;
		label: string;
		value: string;
		path: string;
		errors?: Record<string, string>;
	} = $props();

	const serverError = $derived(errors[path]);
	const invalid = $derived(!isHelpHref(value.trim()));
	const message = $derived(serverError ?? (invalid ? m.admin_super_help_href_invalid() : ''));
	const hintId = $derived(`${id}-hint`);
</script>

<div class="min-w-0 space-y-1">
	<Label for={id} class="text-xs font-normal text-muted-foreground">{label}</Label>
	<Input
		{id}
		bind:value
		maxlength={HELP_LIMITS.href}
		placeholder="/help/shipping"
		class="h-11 font-mono text-sm md:h-9"
		aria-invalid={message ? true : undefined}
		aria-describedby={hintId}
	/>
	<p id={hintId} class={cn('text-xs', message ? 'text-destructive' : 'text-muted-foreground')}>
		{message || m.admin_super_help_href_hint()}
	</p>
</div>
