<script lang="ts">
	import type { Snippet } from 'svelte';
	import AccountingNav from '#lib/frontend/components/admin/accounting/AccountingNav.svelte';
	import { Toaster } from '#lib/frontend/components/ui/sonner/index.ts';

	let { children }: { children: Snippet } = $props();
</script>

<div class="space-y-6">
	<AccountingNav />
	{@render children()}
</div>

<Toaster richColors position="top-right" />

<style>
	@media print {
		:global([data-slot='sidebar-wrapper'] [data-slot='sidebar']),
		:global([data-slot='sidebar-wrapper'] [data-slot='sidebar-gap']),
		:global([data-slot='sidebar-inset'] > header) {
			display: none !important;
		}

		:global([data-slot='sidebar-inset']) {
			margin: 0 !important;
			box-shadow: none !important;
		}

		:global(main) {
			overflow: visible !important;
			padding: 0 !important;
		}

		:global(body) {
			background: #fff !important;
		}
	}
</style>
