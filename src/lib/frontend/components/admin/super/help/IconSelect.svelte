<script lang="ts">
	import * as Select from '#lib/frontend/components/ui/select/index.ts';
	import { HELP_ICONS, type HelpIcon } from '#shared/help.ts';

	let {
		id,
		value = $bindable()
	}: {
		id: string;
		value: HelpIcon;
	} = $props();
</script>

<Select.Root type="single" {value} onValueChange={(next) => (value = next as HelpIcon)}>
	<Select.Trigger {id} class="h-11 w-full md:h-9 md:w-56">{value}</Select.Trigger>
	<Select.Content>
		{#each HELP_ICONS as icon (icon)}
			<Select.Item value={icon} label={icon}>{icon}</Select.Item>
		{/each}
	</Select.Content>
</Select.Root>
