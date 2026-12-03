<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { Headset } from '@lucide/svelte';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import { site } from '#lib/frontend/modules/commerce/site.svelte.ts';

	const phone = $derived(site.contact.phone.replace(/\D/g, ''));
	const href = $derived(phone ? `https://wa.me/${phone}` : '/account/support-tickets');
</script>

<Button
	{href}
	class="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 size-12 rounded-full p-0 shadow-lg md:right-auto md:bottom-0 md:left-4 md:h-10 md:w-auto md:rounded-t-xl md:rounded-b-none md:px-4 md:text-xs md:shadow-none"
	aria-label={m.components_customer_service()}
	data-name="Customer Service"
>
	<Headset class="size-5 md:size-4" />
	<span class="sr-only md:not-sr-only">{m.components_customer_service()}</span>
</Button>
