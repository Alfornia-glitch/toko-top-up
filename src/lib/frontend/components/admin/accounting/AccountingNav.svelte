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

	let scroller = $state<HTMLDivElement>();

	function isActive(link: NavLink): boolean {
		const path = page.url.pathname;
		return link.exact ? path === link.href : path === link.href || path.startsWith(`${link.href}/`);
	}

	/** Centres the active pill inside the horizontal scroller on mobile. Only the scroller moves, never the page. */
	function revealActive(node: HTMLElement) {
		const active = node.querySelector<HTMLElement>('[aria-current="page"]');
		if (active) {
			node.scrollLeft = active.offsetLeft - node.clientWidth / 2 + active.offsetWidth / 2;
		}
	}

	$effect(() => {
		void page.url.pathname;
		if (scroller) revealActive(scroller);
	});
</script>

<nav aria-label={m.admin_accounting_nav_label()} class="print:hidden">
	<div
		bind:this={scroller}
		class="-mx-4 flex [scrollbar-width:none] items-center gap-2 overflow-x-auto px-4 pb-1 max-md:snap-x max-md:snap-mandatory md:-mx-0 md:mx-0 md:gap-1 md:border-b md:px-0 md:pb-px [&::-webkit-scrollbar]:hidden"
	>
		{#each groups as group, index (index)}
			{#if index > 0}
				<span class="mx-1 hidden h-4 w-px shrink-0 bg-border md:block" aria-hidden="true"></span>
			{/if}
			{#each group as link (link.href)}
				<a
					href={link.href}
					aria-current={isActive(link) ? 'page' : undefined}
					class={cn(
						'shrink-0 text-sm font-medium whitespace-nowrap transition-colors',
						'max-md:snap-start max-md:rounded-full max-md:border max-md:px-3.5 max-md:py-2',
						'md:-mb-px md:border-b-2 md:px-3 md:py-2',
						isActive(link)
							? 'max-md:border-primary max-md:bg-primary max-md:text-primary-foreground md:border-primary md:text-foreground'
							: 'max-md:border-border max-md:bg-card max-md:text-muted-foreground md:border-transparent md:text-muted-foreground md:hover:text-foreground'
					)}
				>
					{link.label()}
				</a>
			{/each}
		{/each}
	</div>
</nav>
