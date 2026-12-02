<script lang="ts">
	import type { Snippet } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import * as Card from '#lib/frontend/components/ui/card/index.ts';
	import { Input } from '#lib/frontend/components/ui/input/index.ts';
	import { Label } from '#lib/frontend/components/ui/label/index.ts';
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
			{#if mode === 'range'}
				<div class="w-full space-y-1.5 sm:w-auto">
					<Label for="{uid}-from">{m.admin_accounting_filter_from()}</Label>
					<Input id="{uid}-from" type="date" bind:value={from} class="w-full sm:w-40" />
				</div>
			{/if}
			<div class="w-full space-y-1.5 sm:w-auto">
				<Label for="{uid}-to">
					{mode === 'asOf' ? m.admin_accounting_filter_as_of() : m.admin_accounting_filter_to()}
				</Label>
				<Input id="{uid}-to" type="date" bind:value={to} class="w-full sm:w-40" />
			</div>
			{@render children?.()}
			<Button type="submit">{m.common_apply()}</Button>
			{#if presets}
				<div class="flex flex-wrap gap-2">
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
