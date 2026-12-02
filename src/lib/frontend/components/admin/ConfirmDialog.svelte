<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import * as AlertDialog from '#lib/frontend/components/ui/alert-dialog/index.ts';
	import { cn } from '#lib/frontend/utils.ts';

	let {
		open = $bindable(false),
		title = m.components_confirm_dialog_title(),
		description = m.components_confirm_dialog_description(),
		confirmLabel = m.common_confirm(),
		cancelLabel = m.common_cancel(),
		destructive = false,
		onConfirm
	}: {
		open?: boolean;
		title?: string;
		description?: string;
		confirmLabel?: string;
		cancelLabel?: string;
		destructive?: boolean;
		onConfirm?: () => void | Promise<void>;
	} = $props();

	let busy = $state(false);

	async function confirm() {
		busy = true;

		try {
			await onConfirm?.();
			open = false;
		} finally {
			busy = false;
		}
	}
</script>

<AlertDialog.Root bind:open>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>{title}</AlertDialog.Title>
			<AlertDialog.Description>{description}</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel class="h-10 max-md:w-full md:h-8">{cancelLabel}</AlertDialog.Cancel>
			<AlertDialog.Action
				onclick={confirm}
				disabled={busy}
				class={cn(
					'h-10 max-md:w-full md:h-8',
					destructive && 'bg-destructive text-white hover:bg-destructive/90'
				)}
			>
				{confirmLabel}
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
