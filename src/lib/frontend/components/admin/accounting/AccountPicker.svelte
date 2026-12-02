<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { Check, ChevronsUpDown } from '@lucide/svelte';
	import { buttonVariants } from '#lib/frontend/components/ui/button/index.ts';
	import * as Command from '#lib/frontend/components/ui/command/index.ts';
	import * as Popover from '#lib/frontend/components/ui/popover/index.ts';
	import { cn } from '#lib/frontend/utils.ts';

	type PickerAccount = { id: string; code: string; name: string };

	let {
		accounts,
		value = $bindable(''),
		placeholder = m.admin_accounting_account_pick(),
		id,
		class: className,
		onChange
	}: {
		accounts: readonly PickerAccount[];
		value?: string;
		placeholder?: string;
		id?: string;
		class?: string;
		onChange?: (accountId: string) => void;
	} = $props();

	let open = $state(false);
	const selected = $derived(accounts.find((account) => account.id === value));

	function choose(accountId: string) {
		value = accountId;
		open = false;
		onChange?.(accountId);
	}
</script>

<Popover.Root bind:open>
	<Popover.Trigger
		{id}
		type="button"
		role="combobox"
		aria-expanded={open}
		class={cn(
			buttonVariants({ variant: 'outline' }),
			'w-full justify-between font-normal',
			className
		)}
	>
		<span class={cn('truncate', !selected && 'text-muted-foreground')}>
			{selected ? `${selected.code} · ${selected.name}` : placeholder}
		</span>
		<ChevronsUpDown class="size-4 shrink-0 opacity-50" />
	</Popover.Trigger>
	<Popover.Content
		class="w-(--bits-popover-anchor-width) max-w-[calc(100vw-2rem)] min-w-64 p-0"
		align="start"
	>
		<Command.Root>
			<Command.Input placeholder={m.admin_accounting_account_search()} />
			<Command.List>
				<Command.Empty>{m.common_no_results()}</Command.Empty>
				<Command.Group>
					{#each accounts as account (account.id)}
						<Command.Item
							value={`${account.code} ${account.name}`}
							onSelect={() => choose(account.id)}
						>
							<Check class={cn('size-4', value === account.id ? 'opacity-100' : 'opacity-0')} />
							<span class="font-mono text-xs text-muted-foreground">{account.code}</span>
							<span class="truncate">{account.name}</span>
						</Command.Item>
					{/each}
				</Command.Group>
			</Command.List>
		</Command.Root>
	</Popover.Content>
</Popover.Root>
