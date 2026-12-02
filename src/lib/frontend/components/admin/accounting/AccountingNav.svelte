<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { page } from '$app/state';
	import { cn } from '#lib/frontend/utils.ts';
	import { ACCOUNTING_BASE } from './format.ts';

	type NavLink = { label: () => string; href: string; exact?: boolean };

	const groups: NavLink[][] = [
		[
			{ label: () => m.admin_accounting_nav_overview(), href: ACCOUNTING_BASE, exact: true },
			{ label: () => m.admin_accounting_nav_journals(), href: `${ACCOUNTING_BASE}/journals` },
			{ label: () => m.admin_accounting_nav_accounts(), href: `${ACCOUNTING_BASE}/accounts` }
		],
		[
			{ label: () => m.admin_accounting_nav_ledger(), href: `${ACCOUNTING_BASE}/reports/ledger` },
			{
				label: () => m.admin_accounting_nav_trial_balance(),
				href: `${ACCOUNTING_BASE}/reports/trial-balance`
			},
			{
				label: () => m.admin_accounting_nav_income_statement(),
				href: `${ACCOUNTING_BASE}/reports/income-statement`
			},
			{
				label: () => m.admin_accounting_nav_balance_sheet(),
				href: `${ACCOUNTING_BASE}/reports/balance-sheet`
			},
			{
				label: () => m.admin_accounting_nav_cash_flow(),
				href: `${ACCOUNTING_BASE}/reports/cash-flow`
			}
		],
		[
			{ label: () => m.admin_accounting_nav_costs(), href: `${ACCOUNTING_BASE}/costs` },
			{ label: () => m.admin_accounting_nav_settings(), href: `${ACCOUNTING_BASE}/settings` }
		]
	];

	function isActive(link: NavLink): boolean {
		const path = page.url.pathname;
		return link.exact ? path === link.href : path === link.href || path.startsWith(`${link.href}/`);
	}
</script>

<nav aria-label={m.admin_accounting_nav_label()} class="print:hidden">
	<div class="flex items-center gap-1 overflow-x-auto border-b pb-px">
		{#each groups as group, index (index)}
			{#if index > 0}
				<span class="mx-1 h-4 w-px shrink-0 bg-border" aria-hidden="true"></span>
			{/if}
			{#each group as link (link.href)}
				<a
					href={link.href}
					aria-current={isActive(link) ? 'page' : undefined}
					class={cn(
						'-mb-px shrink-0 border-b-2 px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors',
						isActive(link)
							? 'border-primary text-foreground'
							: 'border-transparent text-muted-foreground hover:text-foreground'
					)}
				>
					{link.label()}
				</a>
			{/each}
		{/each}
	</div>
</nav>
