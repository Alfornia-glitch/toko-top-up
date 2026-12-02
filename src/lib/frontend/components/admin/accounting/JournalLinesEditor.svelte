<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { CircleAlert, CircleCheck, Plus, Trash2 } from '@lucide/svelte';
	import { Badge } from '#lib/frontend/components/ui/badge/index.ts';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import { Input } from '#lib/frontend/components/ui/input/index.ts';
	import AccountPicker from './AccountPicker.svelte';
	import { amount } from './format.ts';
	import MoneyCell from './MoneyCell.svelte';
	import { lineTotals, newLine, type EditorLine } from './journal-lines.ts';

	type PickerAccount = { id: string; code: string; name: string };

	let {
		lines = $bindable(),
		accounts
	}: { lines: EditorLine[]; accounts: readonly PickerAccount[] } = $props();

	const totals = $derived(lineTotals(lines));

	function addLine() {
		lines = [...lines, newLine()];
	}

	function removeLine(key: number) {
		if (lines.length <= 2) return;
		lines = lines.filter((line) => line.key !== key);
	}

	/** A line carries one side only: typing in one clears the other. */
	function setDebit(line: EditorLine, value: string) {
		line.debit = value;
		if (value) line.credit = '';
	}

	function setCredit(line: EditorLine, value: string) {
		line.credit = value;
		if (value) line.debit = '';
	}
</script>

<div class="space-y-3">
	<!-- Mobile: one stacked card per line -->
	<div class="space-y-3 md:hidden">
		{#each lines as line, index (line.key)}
			<div class="space-y-3 rounded-xl border bg-card p-3">
				<div class="flex items-center justify-between gap-2">
					<span class="text-sm font-medium text-muted-foreground">
						{m.admin_accounting_line_number({ number: index + 1 })}
					</span>
					<Button
						type="button"
						variant="ghost"
						size="icon"
						class="size-10"
						disabled={lines.length <= 2}
						aria-label={m.admin_accounting_line_remove()}
						onclick={() => removeLine(line.key)}
					>
						<Trash2 class="size-4" />
					</Button>
				</div>
				<AccountPicker {accounts} class="h-10" bind:value={line.accountId} />
				<div class="grid grid-cols-2 gap-2">
					<div class="space-y-1">
						<span class="text-xs text-muted-foreground">{m.admin_accounting_debit()}</span>
						<Input
							type="number"
							inputmode="numeric"
							min="0"
							step="1"
							class="h-10 text-right tabular-nums"
							aria-label={m.admin_accounting_debit()}
							value={line.debit}
							oninput={(event) => setDebit(line, event.currentTarget.value)}
						/>
					</div>
					<div class="space-y-1">
						<span class="text-xs text-muted-foreground">{m.admin_accounting_credit()}</span>
						<Input
							type="number"
							inputmode="numeric"
							min="0"
							step="1"
							class="h-10 text-right tabular-nums"
							aria-label={m.admin_accounting_credit()}
							value={line.credit}
							oninput={(event) => setCredit(line, event.currentTarget.value)}
						/>
					</div>
				</div>
				<Input
					class="h-10"
					bind:value={line.memo}
					placeholder={m.admin_accounting_col_memo()}
					aria-label={m.admin_accounting_col_memo()}
				/>
			</div>
		{/each}
	</div>

	<!-- Desktop: table -->
	<div class="hidden overflow-x-auto rounded-lg border md:block">
		<table class="w-full min-w-[44rem] text-sm">
			<thead class="bg-muted/50 text-left text-xs text-muted-foreground">
				<tr>
					<th class="w-10 px-3 py-2 font-medium">#</th>
					<th class="min-w-64 px-3 py-2 font-medium">{m.admin_accounting_col_account()}</th>
					<th class="w-40 px-3 py-2 text-right font-medium">{m.admin_accounting_debit()}</th>
					<th class="w-40 px-3 py-2 text-right font-medium">{m.admin_accounting_credit()}</th>
					<th class="min-w-40 px-3 py-2 font-medium">{m.admin_accounting_col_memo()}</th>
					<th class="w-10 px-3 py-2"><span class="sr-only">{m.common_actions()}</span></th>
				</tr>
			</thead>
			<tbody class="divide-y">
				{#each lines as line, index (line.key)}
					<tr>
						<td class="px-3 py-2 text-muted-foreground">{index + 1}</td>
						<td class="px-3 py-2">
							<AccountPicker {accounts} bind:value={line.accountId} />
						</td>
						<td class="px-3 py-2">
							<Input
								type="number"
								inputmode="numeric"
								min="0"
								step="1"
								class="text-right tabular-nums"
								aria-label={m.admin_accounting_debit()}
								value={line.debit}
								oninput={(event) => setDebit(line, event.currentTarget.value)}
							/>
						</td>
						<td class="px-3 py-2">
							<Input
								type="number"
								inputmode="numeric"
								min="0"
								step="1"
								class="text-right tabular-nums"
								aria-label={m.admin_accounting_credit()}
								value={line.credit}
								oninput={(event) => setCredit(line, event.currentTarget.value)}
							/>
						</td>
						<td class="px-3 py-2">
							<Input bind:value={line.memo} aria-label={m.admin_accounting_col_memo()} />
						</td>
						<td class="px-3 py-2">
							<Button
								type="button"
								variant="ghost"
								size="icon"
								disabled={lines.length <= 2}
								aria-label={m.admin_accounting_line_remove()}
								onclick={() => removeLine(line.key)}
							>
								<Trash2 class="size-4" />
							</Button>
						</td>
					</tr>
				{/each}
			</tbody>
			<tfoot class="border-t bg-muted/30 font-semibold">
				<tr>
					<td class="px-3 py-2"></td>
					<td class="px-3 py-2">{m.common_total()}</td>
					<td class="px-3 py-2"><MoneyCell value={totals.debit} plain bold /></td>
					<td class="px-3 py-2"><MoneyCell value={totals.credit} plain bold /></td>
					<td class="px-3 py-2" colspan="2"></td>
				</tr>
			</tfoot>
		</table>
	</div>

	<div class="flex flex-wrap items-center justify-between gap-3">
		<Button type="button" variant="outline" size="sm" onclick={addLine}>
			<Plus class="size-4" />
			{m.admin_accounting_line_add()}
		</Button>
		{#if totals.balanced}
			<Badge variant="success">
				<CircleCheck />
				{m.admin_accounting_balanced()}
			</Badge>
		{:else}
			<Badge variant="warning">
				<CircleAlert />
				{m.admin_accounting_unbalanced_diff({
					amount: amount(Math.abs(totals.difference))
				})}
			</Badge>
		{/if}
	</div>
</div>
