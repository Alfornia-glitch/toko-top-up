<script lang="ts">
	import { CircleAlert, CircleCheck } from '@lucide/svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { Badge } from '#lib/frontend/components/ui/badge/index.ts';

	let { balanced }: { balanced: boolean } = $props();
</script>

{#if balanced}
	<Badge variant="success">
		<CircleCheck />
		{m.admin_accounting_balanced()}
	</Badge>
{:else}
	<Badge variant="destructive">
		<CircleAlert />
		{m.admin_accounting_unbalanced()}
	</Badge>
{/if}
