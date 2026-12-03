<script lang="ts">
	import {
		CircleHelp,
		CreditCard,
		Info,
		LifeBuoy,
		Mail,
		MapPin,
		MessageCircle,
		Package,
		Phone,
		RotateCcw,
		ShieldCheck,
		Truck
	} from '@lucide/svelte';
	import type { HelpIcon } from '#shared/help.ts';

	let { name, class: className = 'size-4' }: { name: HelpIcon; class?: string } = $props();

	const ICONS = {
		truck: Truck,
		'shield-check': ShieldCheck,
		'rotate-ccw': RotateCcw,
		'map-pin': MapPin,
		'credit-card': CreditCard,
		'life-buoy': LifeBuoy,
		package: Package,
		'circle-help': CircleHelp,
		info: Info,
		mail: Mail,
		phone: Phone,
		'message-circle': MessageCircle
	} satisfies Record<HelpIcon, unknown>;

	const Icon = $derived(ICONS[name] ?? CircleHelp);
</script>

<Icon class={className} aria-hidden="true" />
