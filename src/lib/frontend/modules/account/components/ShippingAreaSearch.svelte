<script lang="ts">
	import { errorMessage } from '#lib/frontend/i18n/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { MapPin, X } from '@lucide/svelte';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import * as Command from '#lib/frontend/components/ui/command/index.ts';
	import * as Popover from '#lib/frontend/components/ui/popover/index.ts';
	import { searchShippingAreas } from '#lib/frontend/modules/account/services/shipping.ts';
	import type { ShippingArea } from '#lib/frontend/modules/account/models/index.ts';

	const SEARCH_DELAY_MS = 300;
	const MIN_CHARS = 3;

	let {
		id = 'shipping-area',
		value = null,
		onchange
	}: {
		id?: string;
		/** Chosen area. `label` is empty for an area saved earlier, whose name is not stored. */
		value?: ShippingArea | null;
		onchange: (area: ShippingArea | null) => void;
	} = $props();

	let open = $state(false);
	let query = $state('');
	let results = $state<ShippingArea[]>([]);
	let searching = $state(false);
	let searchedTerm = $state('');
	let error = $state('');

	$effect(() => {
		const term = query.trim();
		if (term.length < MIN_CHARS) {
			results = [];
			searching = false;
			searchedTerm = '';
			error = '';
			return;
		}

		searching = true;
		const timer = setTimeout(() => void runSearch(term), SEARCH_DELAY_MS);
		return () => clearTimeout(timer);
	});

	async function runSearch(term: string) {
		error = '';

		try {
			const found = await searchShippingAreas(term);
			if (term !== query.trim()) return;
			results = found;
		} catch (cause) {
			if (term !== query.trim()) return;
			results = [];
			error = errorMessage(cause, 'components_shipping_area_search_failed');
		} finally {
			if (term === query.trim()) {
				searching = false;
				searchedTerm = term;
			}
		}
	}

	function choose(area: ShippingArea) {
		onchange(area);
		open = false;
		query = '';
	}

	function clear() {
		onchange(null);
	}

	const statusText = $derived.by(() => {
		if (error) return error;
		if (query.trim().length < MIN_CHARS) return m.components_shipping_area_min_chars();
		if (searching) return m.components_shipping_area_searching();
		if (searchedTerm && results.length === 0) return m.components_shipping_area_empty();
		return '';
	});
</script>

<div class="flex flex-col gap-2">
	<div class="flex items-center gap-2">
		<Popover.Root bind:open>
			<Popover.Trigger>
				{#snippet child({ props })}
					<Button
						{...props}
						{id}
						type="button"
						variant="outline"
						class="h-10 min-w-0 flex-1 justify-start font-normal sm:h-9"
						aria-haspopup="dialog"
					>
						<MapPin class="size-4 shrink-0 text-muted-foreground" />
						<span class="truncate">
							{#if value}
								{value.label || m.components_shipping_area_saved()}
							{:else}
								<span class="text-muted-foreground">{m.components_shipping_area_placeholder()}</span
								>
							{/if}
						</span>
					</Button>
				{/snippet}
			</Popover.Trigger>
			<Popover.Content class="w-[min(24rem,calc(100vw-2rem))] p-0" align="start">
				<Command.Root shouldFilter={false}>
					<Command.Input
						bind:value={query}
						placeholder={m.components_shipping_area_search_placeholder()}
						aria-label={m.components_shipping_area_label()}
					/>
					<Command.List>
						{#each results as area (`${area.districtId}-${area.subdistrictId}-${area.label}`)}
							<Command.Item
								value={`${area.districtId}-${area.subdistrictId}-${area.label}`}
								onSelect={() => choose(area)}
							>
								<span class="truncate">{area.label}</span>
							</Command.Item>
						{/each}
					</Command.List>
					{#if statusText}
						<p class="px-3 pb-3 text-sm text-muted-foreground" role="status" aria-live="polite">
							{statusText}
						</p>
					{/if}
				</Command.Root>
			</Popover.Content>
		</Popover.Root>

		{#if value}
			<Button
				type="button"
				variant="ghost"
				size="icon"
				class="size-10 shrink-0 sm:size-9"
				aria-label={m.components_shipping_area_clear()}
				title={m.components_shipping_area_clear()}
				onclick={clear}
			>
				<X class="size-4" />
			</Button>
		{/if}
	</div>
	<p class="text-xs text-muted-foreground">{m.components_shipping_area_hint()}</p>
</div>
