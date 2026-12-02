<script lang="ts">
	import type { JournalKind } from '#modules/accounting/index.ts';
	import { Badge, type BadgeVariant } from '#lib/frontend/components/ui/badge/index.ts';
	import { kindLabel } from './labels.ts';

	let { kind }: { kind: JournalKind } = $props();

	const variants: Record<JournalKind, BadgeVariant> = {
		manual: 'secondary',
		sale: 'success',
		sale_reversal: 'warning',
		order_refund: 'warning',
		return_refund: 'warning',
		opening_balance: 'outline',
		void: 'destructive'
	};
</script>

<Badge variant={variants[kind] ?? 'secondary'}>{kindLabel(kind)}</Badge>
