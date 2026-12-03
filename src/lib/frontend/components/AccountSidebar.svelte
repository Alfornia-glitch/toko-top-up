<script lang="ts">
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import UserAvatar from '#lib/frontend/components/UserAvatar.svelte';
	import { Separator } from '#lib/frontend/components/ui/separator/index.ts';
	import { authClient, signOutUser } from '#frontend/modules/auth/index.ts';

	const session = authClient.useSession();
	const user = $derived($session.data?.user);

	const imgIcon = '/assets/f0c09.svg';
	const imgIcon1 = '/assets/95ca5.svg';
	const imgIcon2 = '/assets/9bb2e.svg';
	const imgIcon3 = '/assets/0f28d.svg';
	const imgIcon4 = '/assets/0a5ac.svg';
	const imgIcon5 = '/assets/5c98f.svg';
	const imgIcon6 = '/assets/29081.svg';
	const imgIcon7 = '/assets/6f477.svg';
	const imgIcon8 = '/assets/d573d.svg';
	const imgIcon9 = '/assets/c366e.svg';
	const imgIcon10 = '/assets/5f833.svg';
	const imgIcon11 = '/assets/82316.svg';

	let { class: className = undefined }: { class?: string } = $props();

	function isActive(href: string): boolean {
		const pathname = page.url.pathname;
		return pathname === href || (href !== '/account' && pathname.startsWith(`${href}/`));
	}

	let railEl: HTMLElement | undefined = $state();

	// Keep the active tab visible in the horizontal mobile rail (no-op on desktop, where nothing overflows).
	$effect(() => {
		void page.url.pathname;
		const rail = railEl;
		if (!rail || rail.scrollWidth <= rail.clientWidth) return;
		const active = rail.querySelector<HTMLElement>('a[aria-current="page"]');
		if (!active) return;
		const target = active.offsetLeft - (rail.clientWidth - active.offsetWidth) / 2;
		rail.scrollTo({ left: Math.max(0, target), behavior: 'smooth' });
	});
</script>

{#snippet navLink(href: string, icon: string, label: string)}
	{@const active = isActive(href)}
	<a
		{href}
		aria-current={active ? 'page' : undefined}
		class={[
			'relative flex w-auto shrink-0 content-stretch items-center gap-1.5 rounded-full border border-border px-3 py-2 whitespace-nowrap hover:bg-muted md:gap-[8px] md:border-0 md:px-[12px] md:py-[10px] lg:w-full lg:rounded-[6px]',
			active && 'bg-muted max-md:border-primary max-md:bg-primary max-md:text-primary-foreground'
		]}
		data-name="Flex Horizontal"
	>
		<div class="relative size-[18px] shrink-0 md:size-[20px]" data-name="Icon">
			<span
				aria-hidden="true"
				class={[
					'absolute inset-0 block size-full max-w-none bg-foreground mask-no-repeat',
					active && 'max-md:bg-primary-foreground'
				]}
				style="mask-image: url('{icon}')"
			></span>
		</div>
		<p
			class={[
				"relative font-['Geist:Regular'] text-[13px] leading-[20px] font-normal text-foreground md:text-[14px] md:leading-[24px] lg:min-w-px lg:flex-[1_0_0] lg:text-[16px] lg:[word-break:break-word] lg:whitespace-normal",
				active && 'max-md:text-primary-foreground'
			]}
		>
			{label}
		</p>
	</a>
{/snippet}

<div
	class={className ||
		'relative flex w-full min-w-0 shrink-0 flex-col content-stretch items-start lg:w-[299px]'}
	data-name="User Profile Sidebar"
>
	<div
		class="relative flex h-auto w-full min-w-0 shrink-0 flex-col content-stretch items-start gap-[12px] overflow-clip rounded-[14px] bg-card py-[16px] shadow-[0px_0px_0px_1px_color-mix(in_oklab,var(--foreground)_10%,transparent)] max-md:gap-3 max-md:rounded-none max-md:bg-transparent max-md:py-0 max-md:shadow-none lg:h-[922px]"
		data-name="Card"
	>
		<div
			class="relative flex w-full min-w-0 shrink-0 flex-col content-stretch items-start gap-[12px] px-[16px] max-md:gap-3 max-md:px-0"
			data-name="card-body"
		>
			<div
				class="relative flex w-full min-w-0 shrink-0 content-stretch items-center gap-[16px] lg:flex-col lg:items-start"
				data-name="Flex Vertical"
			>
				<div class="flex min-w-0 items-center gap-3">
					<UserAvatar
						image={user?.image}
						name={user?.name}
						email={user?.email}
						class="size-[48px] shrink-0 max-md:size-10"
						labelClass="text-[16px] max-md:text-sm"
					/>
					<div
						class="relative flex min-w-0 flex-col content-stretch items-start gap-[2px] [word-break:break-word]"
						data-name="Flex Vertical"
					>
						<p
							class="relative max-w-full shrink-0 truncate font-['Geist:SemiBold'] text-[16px] leading-[24px] font-semibold text-foreground max-md:text-[15px] max-md:leading-5 lg:text-[18px] lg:leading-[28px]"
						>
							{user?.name ?? ''}
						</p>
						<p
							class="relative max-w-full shrink-0 truncate font-['Geist:Light'] text-[14px] leading-[20px] font-light text-muted-foreground max-md:text-xs max-md:leading-4 lg:text-[16px] lg:leading-[24px]"
						>
							{user?.email ?? ''}
						</p>
					</div>
				</div>
			</div>

			<Separator class="hidden lg:block" />

			<nav
				bind:this={railEl}
				class="relative flex w-full min-w-0 shrink-0 scroll-px-4 [scrollbar-width:none] flex-row content-stretch items-center gap-1 overflow-x-auto pb-1 max-md:-mx-4 max-md:[scroll-snap-type:x_proximity] max-md:px-4 lg:flex-col lg:items-center lg:gap-[2px] lg:overflow-visible lg:pb-0 [&::-webkit-scrollbar]:hidden"
				aria-label={m.common_account()}
				data-name="Flex Vertical"
			>
				<div
					class="flex shrink-0 flex-row items-center gap-1.5 md:gap-1 lg:w-full lg:flex-col lg:gap-[2px]"
				>
					{@render navLink('/account', imgIcon, m.components_site_header_my_account())}
					{@render navLink('/account/wishlist', imgIcon1, m.components_account_sidebar_wishlist())}
					{@render navLink('/account/orders', imgIcon2, m.components_site_header_my_orders())}
					{@render navLink(
						'/account/orders/latest',
						imgIcon3,
						m.components_account_sidebar_order_details()
					)}
					{@render navLink(
						'/account/addresses',
						imgIcon4,
						m.components_account_sidebar_addresses()
					)}
					{@render navLink('/account/payment', imgIcon5, m.components_account_sidebar_wallet())}
					<Separator class="hidden lg:block" />
					{@render navLink('/account/payment', imgIcon6, m.common_payment())}
					{@render navLink(
						'/account/gift-cards',
						imgIcon7,
						m.components_account_sidebar_gift_cards()
					)}
					{@render navLink(
						'/account/returns-refunds',
						imgIcon8,
						m.components_account_sidebar_returns()
					)}
					{@render navLink(
						'/account/newsletter',
						imgIcon9,
						m.components_account_sidebar_newsletter()
					)}
					{@render navLink(
						'/account/support-tickets',
						imgIcon10,
						m.components_account_sidebar_support_tickets()
					)}
					<Separator class="hidden lg:block" />
					<button
						type="button"
						class="relative flex w-auto shrink-0 cursor-pointer content-stretch items-center gap-1.5 rounded-full border border-border px-3 py-2 text-left whitespace-nowrap text-destructive hover:bg-muted md:gap-[8px] md:border-0 md:px-[12px] md:py-[10px] lg:w-full lg:rounded-[6px]"
						data-name="Flex Horizontal"
						onclick={() => signOutUser()}
					>
						<div class="relative size-[18px] shrink-0 md:size-[20px]" data-name="Icon">
							<span
								aria-hidden="true"
								class="absolute inset-0 block size-full max-w-none bg-foreground mask-no-repeat"
								style="mask-image: url('{imgIcon11}')"
							></span>
						</div>
						<p
							class="relative font-['Geist:Regular'] text-[13px] leading-[20px] font-normal md:text-[14px] md:leading-[24px] lg:text-[16px] lg:[word-break:break-word]"
						>
							{m.common_logout()}
						</p>
					</button>
				</div>
			</nav>
		</div>
	</div>
</div>
