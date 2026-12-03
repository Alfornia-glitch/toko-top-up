<script lang="ts">
	let { message }: { message: string } = $props();
</script>

{#if message}
	<div
		class="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive print:hidden"
		role="alert"
	>
		{message}
	</div>
{/if}
