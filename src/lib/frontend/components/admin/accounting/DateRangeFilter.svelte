<script lang="ts">
	import type { Snippet } from 'svelte';
	import { ChevronDown } from '@lucide/svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import * as Card from '#lib/frontend/components/ui/card/index.ts';
	import { Input } from '#lib/frontend/components/ui/input/index.ts';
	import { Label } from '#lib/frontend/components/ui/label/index.ts';
	import { cn } from '#lib/frontend/utils.ts';
	import { monthRange, todayIso, yearRange } from './format.ts';

	let {
		from = $bindable(''),
		to = $bindable(''),
		mode = 'range',
		presets = true,
		onApply,
		children
	}: {
		from?: string;
		to?: string;
		/** `asOf` shows only the end date. */
		mode?: 'range' | 'asOf';
		presets?: boolean;
		onApply: () => void;
		children?: Snippet;
	} = $props();

	const uid = $props.id();

	/** On mobile the date fields and presets collapse behind a "Periode" button. Children stay visible. */
	let expanded = $state(false);
	const fieldsClass = $derived(expanded ? '' : 'max-md:hidden');
	const summary = $derived(
		mode === 'asOf' ? (to ? to : '') : [from, to].filter(Boolean).join(' – ')
	);

	function applyPreset(range: { from: string; to: string }) {
		from = range.from;
		to = range.to;
		onApply();
	}

	function submit(event: SubmitEvent) {
		event.preventDefault();
		onApply();
	}
</script>

<Card.Root class="print:hidden">
	<Card.Content>
		<form class="flex flex-wrap items-end gap-3" onsubmit={submit}>
			<Button
				type="button"
				variant="outline"
				class="h-10 w-full justify-between font-normal md:hidden"
				aria-expanded={expanded}
				aria-controls="{uid}-fields"
				onclick={() => (expanded = !expanded)}
			>
				<span class="flex min-w-0 items-center gap-2">
					<span class="font-medium">{m.admin_accounting_filter_toggle()}</span>
					{#if summary}
						<span class="truncate text-xs text-muted-foreground">{summary}</span>
					{/if}
				</span>
				<ChevronDown class={cn('size-4 shrink-0 transition-transform', expanded && 'rotate-180')} />
			</Button>
			{#if mode === 'range'}
				<div id="{uid}-fields" class={cn('w-full space-y-1.5 sm:w-auto', fieldsClass)}>
					<Label for="{uid}-from">{m.admin_accounting_filter_from()}</Label>
					<Input id="{uid}-from" type="date" bind:value={from} class="w-full sm:w-40" />
				</div>
			{/if}
			<div class={cn('w-full space-y-1.5 sm:w-auto', fieldsClass)}>
				<Label for="{uid}-to">
					{mode === 'asOf' ? m.admin_accounting_filter_as_of() : m.admin_accounting_filter_to()}
				</Label>
				<Input id="{uid}-to" type="date" bind:value={to} class="w-full sm:w-40" />
			</div>
			{@render children?.()}
			<Button type="submit" class={cn('max-md:h-10 max-md:w-full', fieldsClass)}>
				{m.common_apply()}
			</Button>
			{#if presets}
				<div class={cn('flex w-full flex-wrap gap-2 sm:w-auto', fieldsClass)}>
					{#if mode === 'asOf'}
						<Button
							type="button"
							variant="outline"
							size="sm"
							onclick={() => applyPreset({ from, to: todayIso() })}
						>
							{m.admin_accounting_preset_today()}
						</Button>
					{:else}
						<Button
							type="button"
							variant="outline"
							size="sm"
							onclick={() => applyPreset(monthRange(0))}
						>
							{m.admin_accounting_preset_this_month()}
						</Button>
						<Button
							type="button"
							variant="outline"
							size="sm"
							onclick={() => applyPreset(monthRange(-1))}
						>
							{m.admin_accounting_preset_last_month()}
						</Button>
						<Button
							type="button"
							variant="outline"
							size="sm"
							onclick={() => applyPreset(yearRange())}
						>
							{m.admin_accounting_preset_this_year()}
						</Button>
					{/if}
				</div>
			{/if}
		</form>
	</Card.Content>
</Card.Root>
