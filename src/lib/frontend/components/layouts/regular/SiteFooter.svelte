<script lang="ts">
	import { onMount } from 'svelte';
	import { ChevronDown } from '@lucide/svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { site } from '#lib/frontend/modules/commerce/site.svelte.ts';
	import * as Collapsible from '#lib/frontend/components/ui/collapsible/index.ts';
	import {
		FOOTER_EXPLORE,
		FOOTER_FEATURES,
		footerLegal,
		FOOTER_TERMS
	} from '#lib/frontend/content/navigation.regular.ts';
	import {
		imgEllipse90,
		imgGroup,
		imgGroup3,
		imgIcon4,
		imgIcon5,
		imgIcon6,
		imgAppleIcon,
		imgGroup4,
		imgShield,
		imgIcon7,
		imgIcon8,
		imgIcon9,
		imgCardBody14,
		imgCardBody15,
		imgCardBody16
	} from '#lib/frontend/shellAssets.ts';

	let { features = false }: { features?: boolean } = $props();

	const FEATURE_ICONS = [imgCardBody14, imgCardBody15, imgCardBody16];

	let email = $state('');
	let newsletterState = $state<'idle' | 'loading' | 'success' | 'error'>('idle');
	let newsletterMessage = $state('');
	// Mobile-only accordions; ≥ md the content is always shown (see max-md:data-[state=closed]:hidden).
	let exploreOpen = $state(false);
	let termsOpen = $state(false);

	const socials = $derived([
		{ name: 'instagram', href: site.social.instagram, icon: imgIcon7 },
		{ name: 'facebook', href: site.social.facebook, icon: imgIcon8 },
		{ name: 'twitter', href: site.social.twitter, icon: imgIcon9 }
	]);

	onMount(() => {
		void site.ensure();
	});

	async function subscribe(event: SubmitEvent) {
		event.preventDefault();
		if (newsletterState === 'loading') return;

		newsletterState = 'loading';
		newsletterMessage = '';

		try {
			const response = await fetch('/api/newsletter', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ email })
			});

			if (!response.ok) throw new Error(m.components_regular_newsletter_failed());

			newsletterState = 'success';
			newsletterMessage = m.components_regular_newsletter_success();
			email = '';
		} catch (error) {
			newsletterState = 'error';
			newsletterMessage =
				error instanceof Error ? error.message : m.components_regular_newsletter_failed();
		}
	}
</script>

<div
	class="relative flex w-full max-w-[1440px] shrink-0 flex-col content-stretch items-center justify-center gap-[32px] bg-card max-md:gap-0"
	data-name="Footer"
>
	{#if features}
		<div
			class="relative flex w-full max-w-[1280px] shrink-0 content-stretch items-start gap-[24px] px-[32px] max-md:grid max-md:grid-cols-3 max-md:gap-3 max-md:px-4 max-md:pt-5 max-md:pb-4"
			data-name="Flex Horizontal"
		>
			{#each FOOTER_FEATURES as feature, i (i)}
				<div
					class="relative flex min-w-px flex-[1_0_0] flex-col content-stretch items-start gap-[16px] overflow-clip rounded-[14px] bg-card py-[16px] shadow-[0px_0px_0px_1px_color-mix(in_oklab,var(--foreground)_10%,transparent)] max-md:w-full max-md:items-center max-md:gap-0 max-md:rounded-none max-md:py-0 max-md:shadow-none"
					data-name="Card"
				>
					<div
						class="relative flex w-full shrink-0 flex-col content-stretch items-start px-[16px] max-md:items-center max-md:px-0"
						data-name="card-body"
					>
						<div
							class="relative flex w-full shrink-0 content-stretch items-start gap-[24px] max-md:flex-col max-md:items-center max-md:gap-2"
						>
							<div
								class="relative flex shrink-0 content-stretch items-center justify-center rounded-[9999px] bg-muted p-[12px] max-md:p-2"
								data-name="icon"
							>
								<div class="relative size-[24px] shrink-0 max-md:size-4" data-name="ICON">
									<img
										alt=""
										class="absolute inset-0 block size-full max-w-none {i === 2
											? '-scale-y-100 rotate-180'
											: ''}"
										src={FEATURE_ICONS[i]}
									/>
								</div>
							</div>
							<div
								class="relative flex min-w-px flex-[1_0_0] flex-col content-stretch items-center gap-[6px] leading-[28px] [word-break:break-word] max-md:flex-none max-md:gap-0 max-md:text-center max-md:leading-4"
								data-name="Free delivery"
							>
								<p
									class="relative w-full shrink-0 font-['Geist:SemiBold'] text-[20px] font-semibold text-foreground max-md:text-xs max-md:leading-4"
								>
									{feature.title}
								</p>
								<p
									class="relative w-full shrink-0 font-['Geist:Regular'] text-[18px] font-normal text-muted-foreground max-md:hidden"
								>
									{feature.text}
								</p>
							</div>
						</div>
					</div>
				</div>
			{/each}
		</div>
	{/if}
	<div
		class="relative flex w-full shrink-0 flex-col content-stretch items-center justify-center border-t border-b border-solid border-border"
		data-name="Flex Vertical"
	>
		<div
			class="relative grid w-full max-w-[1280px] shrink-0 grid-cols-1 content-start items-start gap-6 px-4 py-14 max-md:py-4 sm:grid-cols-2 sm:px-8 lg:grid-cols-4 lg:gap-[32px] lg:py-[56px] {features
				? ''
				: 'max-md:px-0'}"
			data-name="Flex Horizontal"
		>
			<div
				class="relative flex w-full min-w-0 shrink-0 flex-col content-stretch items-start justify-center gap-6 max-md:gap-4 lg:gap-[32px]"
				data-name="Flex Vertical"
			>
				<a
					href="/"
					class="relative flex h-[32px] shrink-0 content-stretch items-center gap-[6px]"
					data-name="shopix-logo"
				>
					{#if site.logoUrl}
						<img src={site.logoUrl} alt="" class="size-[32px] shrink-0 rounded-lg object-contain" />
					{:else}
						<div
							class="relative inline-grid shrink-0 grid-cols-[max-content] grid-rows-[max-content] place-items-start leading-[0]"
						>
							<div class="relative col-1 row-1 mt-0 ml-0 size-[28px]">
								<div class="absolute inset-[-3.57%]">
									<img alt="" class="block size-full max-w-none" src={imgEllipse90} />
								</div>
							</div>
							<div
								class="relative col-1 row-1 mt-0 ml-0 inline-grid grid-cols-[max-content] grid-rows-[max-content] place-items-start"
								data-name="Mask group"
							>
								<div
									class="relative col-1 row-1 mt-[5px] ml-[4px] inline-grid grid-cols-[max-content] grid-rows-[max-content] place-items-start"
									data-name="Group"
								>
									<div
										class="relative col-1 row-1 mt-0 ml-0 h-[23.917px] w-[20px] mask-intersect mask-alpha mask-size-[28px_28px] mask-no-clip mask-position-[-4px_-5px] mask-no-repeat"
										style="mask-image: url('{imgGroup}')"
										data-name="Group"
									>
										<img
											alt=""
											class="absolute inset-0 block size-full max-w-none"
											src={imgGroup3}
										/>
									</div>
								</div>
							</div>
						</div>
					{/if}
					<div class="relative flex shrink-0 content-stretch items-center justify-center pt-[2px]">
						<div
							class="relative flex shrink-0 flex-col justify-end font-['Inter:Semi_Bold'] text-[20px] leading-[0] font-semibold [word-break:break-word] whitespace-nowrap text-foreground not-italic"
						>
							<p class="leading-[26px]">{site.storeName}</p>
						</div>
					</div>
				</a>
				<div
					class="relative flex w-full shrink-0 flex-col content-stretch items-start gap-[12px] max-md:gap-2"
					data-name="Contact Information"
				>
					<div
						class="relative flex w-full shrink-0 content-stretch items-start gap-[8px]"
						data-name="Location"
					>
						<div class="relative size-[20px] shrink-0 max-md:size-4" data-name="Icon">
							<img alt="" class="absolute inset-0 block size-full max-w-none" src={imgIcon4} />
						</div>
						<div
							class="relative min-w-0 flex-1 font-['Geist:Regular'] text-[16px] leading-[0] font-normal [word-break:break-word] text-foreground max-md:text-sm md:w-[255px] md:flex-none"
						>
							<p class="mb-0 leading-[24px] max-md:leading-5">{site.contact.address1}</p>
							<p class="leading-[24px] max-md:leading-5">{site.contact.address2}</p>
						</div>
					</div>
					<div
						class="relative flex w-full shrink-0 content-stretch items-center gap-[8px]"
						data-name="Phone"
					>
						<div class="relative size-[20px] shrink-0 max-md:size-4" data-name="Icon">
							<img alt="" class="absolute inset-0 block size-full max-w-none" src={imgIcon5} />
						</div>
						<p
							class="relative min-w-px flex-[1_0_0] font-['Geist:Regular'] text-[16px] leading-[24px] font-normal [word-break:break-word] text-foreground max-md:text-sm max-md:leading-5"
						>
							{site.contact.phone}
						</p>
					</div>
					<div
						class="relative flex w-full shrink-0 content-stretch items-center gap-[8px]"
						data-name="Email"
					>
						<div class="relative size-[20px] shrink-0 max-md:size-4" data-name="Icon">
							<img alt="" class="absolute inset-0 block size-full max-w-none" src={imgIcon6} />
						</div>
						<p
							class="relative min-w-px flex-[1_0_0] font-['Geist:Regular'] text-[16px] leading-[24px] font-normal [word-break:break-word] text-foreground max-md:text-sm max-md:leading-5"
						>
							{site.contact.email}
						</p>
					</div>
				</div>
			</div>
			<Collapsible.Root
				bind:open={exploreOpen}
				class="relative flex w-full min-w-0 flex-col content-stretch items-start justify-center gap-[12px] max-md:gap-0"
				data-name="Flex Vertical"
			>
				<Collapsible.Trigger
					class="group relative flex w-full shrink-0 items-center justify-between gap-2 pb-[8px] text-left max-md:h-12 max-md:border-b max-md:border-border max-md:pb-0 md:pointer-events-none"
					data-name="Header"
				>
					<span
						class="min-w-px flex-[1_0_0] font-['Geist:SemiBold'] text-base leading-[28px] font-semibold [word-break:break-word] text-foreground md:text-[20px]"
					>
						{m.components_regular_footer_explore()}
					</span>
					<ChevronDown
						class="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-180 md:hidden"
						aria-hidden="true"
					/>
				</Collapsible.Trigger>
				<Collapsible.Content
					forceMount
					class="flex w-full flex-col gap-[12px] max-md:gap-0 max-md:pt-1 max-md:pb-3 max-md:data-[state=closed]:hidden"
				>
					<p
						class="relative w-full shrink-0 font-['Geist:Regular'] text-[16px] leading-[24px] font-normal [word-break:break-word] text-muted-foreground max-md:flex max-md:min-h-10 max-md:items-center max-md:text-sm"
					>
						{FOOTER_EXPLORE[0].label}
					</p>
					<p
						class="relative w-full shrink-0 font-['Geist:Regular'] text-[16px] leading-[24px] font-normal [word-break:break-word] text-muted-foreground max-md:flex max-md:min-h-10 max-md:items-center max-md:text-sm"
					>
						{FOOTER_EXPLORE[1].label}
					</p>
					<a
						href="/account/order-tracking"
						class="relative w-full shrink-0 font-['Geist:Regular'] text-[16px] leading-[24px] font-normal [word-break:break-word] text-muted-foreground hover:text-foreground hover:underline max-md:flex max-md:min-h-10 max-md:items-center max-md:text-sm"
					>
						{m.components_regular_footer_order_tracking()}
					</a>
					<p
						class="relative w-full shrink-0 font-['Geist:Regular'] text-[16px] leading-[24px] font-normal [word-break:break-word] text-muted-foreground max-md:flex max-md:min-h-10 max-md:items-center max-md:text-sm"
					>
						{FOOTER_EXPLORE[2].label}
					</p>
				</Collapsible.Content>
			</Collapsible.Root>
			<Collapsible.Root
				bind:open={termsOpen}
				class="relative flex w-full min-w-0 flex-col content-stretch items-start justify-center gap-[12px] max-md:gap-0"
				data-name="Flex Vertical"
			>
				<Collapsible.Trigger
					class="group relative flex w-full shrink-0 items-center justify-between gap-2 pb-[8px] text-left max-md:h-12 max-md:border-b max-md:border-border max-md:pb-0 md:pointer-events-none"
					data-name="Header"
				>
					<span
						class="min-w-px flex-[1_0_0] font-['Geist:SemiBold'] text-base leading-[28px] font-semibold [word-break:break-word] text-foreground md:text-[20px]"
					>
						{m.components_regular_footer_terms()}
					</span>
					<ChevronDown
						class="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-180 md:hidden"
						aria-hidden="true"
					/>
				</Collapsible.Trigger>
				<Collapsible.Content
					forceMount
					class="flex w-full flex-col gap-[12px] max-md:gap-0 max-md:pt-1 max-md:pb-3 max-md:data-[state=closed]:hidden"
				>
					<a
						href="/account/returns-refunds"
						class="relative w-full shrink-0 font-['Geist:Regular'] text-[16px] leading-[24px] font-normal [word-break:break-word] text-muted-foreground hover:text-foreground hover:underline max-md:flex max-md:min-h-10 max-md:items-center max-md:text-sm"
						>{m.components_regular_footer_returns()}</a
					>
					<a
						href="/privacy-policy"
						class="relative w-full shrink-0 font-['Geist:Regular'] text-[16px] leading-[24px] font-normal [word-break:break-word] text-muted-foreground hover:text-foreground hover:underline max-md:flex max-md:min-h-10 max-md:items-center max-md:text-sm"
					>
						{FOOTER_TERMS[0].label}
					</a>
					<a
						href="/help/purchase-protection"
						class="relative w-full shrink-0 font-['Geist:Regular'] text-[16px] leading-[24px] font-normal [word-break:break-word] text-muted-foreground hover:text-foreground hover:underline max-md:flex max-md:min-h-10 max-md:items-center max-md:text-sm"
					>
						{FOOTER_TERMS[1].label}
					</a>
					<a
						href="/help"
						class="relative w-full shrink-0 font-['Geist:Regular'] text-[16px] leading-[24px] font-normal [word-break:break-word] text-muted-foreground hover:text-foreground hover:underline max-md:flex max-md:min-h-10 max-md:items-center max-md:text-sm"
					>
						{FOOTER_TERMS[2].label}
					</a>
				</Collapsible.Content>
			</Collapsible.Root>
			<div
				class="relative flex w-full min-w-0 flex-col content-stretch items-start justify-center gap-6 max-md:gap-3 max-md:rounded-xl max-md:border max-md:border-border max-md:p-4"
				data-name="Flex Vertical"
			>
				<div
					class="relative flex w-full shrink-0 flex-col content-stretch items-start gap-[10px] max-md:gap-0"
					data-name="Container"
				>
					<p
						class="relative shrink-0 font-['Geist:SemiBold'] text-[18px] leading-[28px] font-semibold [word-break:break-word] whitespace-nowrap text-foreground max-md:text-sm max-md:leading-5"
					>
						{m.components_regular_newsletter_title()}
					</p>
					<div
						class="relative flex w-full shrink-0 content-stretch items-center justify-end max-md:hidden"
						data-name="Subscribe"
					>
						<div
							class="relative flex min-w-px flex-[1_0_0] flex-col content-stretch items-start gap-[8px] max-md:hidden"
							data-name="Default Input"
						>
							<form
								class="relative flex w-full shrink-0 content-stretch items-start"
								data-name="input-container"
								onsubmit={subscribe}
							>
								<div
									class="relative flex h-[36px] min-w-px flex-[1_0_0] content-stretch items-center gap-[8px] rounded-[10px] border border-solid border-border bg-card px-[10px] py-[4px]"
									data-name="input"
								>
									<input
										type="email"
										required
										bind:value={email}
										placeholder={m.components_regular_newsletter_email()}
										aria-label={m.components_regular_newsletter_email()}
										class="min-w-0 flex-[1_0_0] border-none bg-transparent font-['Geist:Regular'] text-[14px] leading-[20px] font-normal text-foreground outline-none placeholder:text-muted-foreground"
									/>
									<button
										type="submit"
										disabled={newsletterState === 'loading'}
										class="shrink-0 rounded-[6px] bg-foreground px-[10px] py-[4px] font-['Geist:Medium'] text-[12px] leading-[16px] font-medium text-background disabled:opacity-50"
									>
										{newsletterState === 'loading'
											? m.components_regular_newsletter_joining()
											: m.components_regular_newsletter_subscribe()}
									</button>
								</div>
							</form>
							{#if newsletterMessage}
								<p
									class={newsletterState === 'success'
										? "font-['Geist:Regular'] text-[12px] leading-[16px] text-success"
										: "font-['Geist:Regular'] text-[12px] leading-[16px] text-destructive"}
									role="status"
									aria-live="polite"
								>
									{newsletterMessage}
								</p>
							{/if}
						</div>
					</div>
				</div>
				<div
					class="relative flex w-full shrink-0 flex-col content-stretch items-start gap-[10px] max-md:gap-2"
				>
					<p
						class="relative w-[min-content] min-w-full shrink-0 font-['Geist:SemiBold'] text-[18px] leading-[28px] font-semibold [word-break:break-word] text-foreground max-md:text-sm max-md:leading-5"
					>
						{m.components_regular_footer_download()}
					</p>
					<div
						class="relative flex shrink-0 flex-wrap content-stretch items-start gap-4 max-md:gap-2"
						data-name="Actions"
					>
						{#snippet appStoreBadge()}
							<div class="relative h-[23.571px] w-[19.194px] shrink-0" data-name="apple-icon">
								<img
									alt=""
									class="absolute inset-0 block size-full max-w-none"
									src={imgAppleIcon}
								/>
							</div>
							<div
								class="relative flex shrink-0 flex-col content-stretch items-center justify-center [word-break:break-word] whitespace-nowrap text-white"
								data-name="Text"
							>
								<p
									class="relative shrink-0 font-['Geist:Regular'] text-[10.102px] leading-[13.469px] font-normal"
								>
									{m.components_regular_footer_download_on()}
								</p>
								<p
									class="relative shrink-0 font-['Geist:Medium'] text-[11.786px] leading-[16.837px] font-medium opacity-92"
								>
									App Store
								</p>
							</div>
						{/snippet}
						{#snippet googlePlayBadge()}
							<div
								class="relative size-[22.815px] shrink-0 overflow-clip"
								data-name="google-play-icon"
							>
								<div class="absolute inset-[6.18%_13.37%] contents" data-name="_x31_52-google-play">
									<div class="absolute inset-[6.18%_13.37%]" data-name="Group">
										<img
											alt=""
											class="absolute inset-0 block size-full max-w-none"
											src={imgGroup4}
										/>
									</div>
								</div>
							</div>
							<div
								class="relative flex shrink-0 flex-col content-stretch items-center justify-center [word-break:break-word] whitespace-nowrap text-white"
								data-name="Text"
							>
								<p
									class="relative shrink-0 font-['Geist:Regular'] text-[9.778px] leading-[13.037px] font-normal"
								>
									{m.components_regular_footer_download_on()}
								</p>
								<p
									class="relative shrink-0 font-['Geist:Medium'] text-[11.407px] leading-[16.296px] font-medium opacity-92"
								>
									Google Play
								</p>
							</div>
						{/snippet}
						{#if site.downloads.appStore}
							<a
								href={site.downloads.appStore}
								target="_blank"
								rel="noopener noreferrer"
								class="relative flex shrink-0 content-stretch items-center gap-[13.469px] rounded-[5.051px] border border-white/15 bg-black px-[10.102px] py-[5.051px]"
								data-name="Button"
							>
								{@render appStoreBadge()}
							</a>
						{:else}
							<div
								class="relative flex shrink-0 content-stretch items-center gap-[13.469px] rounded-[5.051px] border border-white/15 bg-black px-[10.102px] py-[5.051px]"
								data-name="Button"
							>
								{@render appStoreBadge()}
							</div>
						{/if}
						{#if site.downloads.googlePlay}
							<a
								href={site.downloads.googlePlay}
								target="_blank"
								rel="noopener noreferrer"
								class="relative flex shrink-0 content-stretch items-center justify-center gap-[13.037px] rounded-[4.889px] border border-white/15 bg-black px-[9.778px] py-[4.889px]"
								data-name="Button"
							>
								{@render googlePlayBadge()}
							</a>
						{:else}
							<div
								class="relative flex shrink-0 content-stretch items-center justify-center gap-[13.037px] rounded-[4.889px] border border-white/15 bg-black px-[9.778px] py-[4.889px]"
								data-name="Button"
							>
								{@render googlePlayBadge()}
							</div>
						{/if}
					</div>
				</div>
			</div>
		</div>
		<div
			class="relative flex w-full shrink-0 flex-wrap content-center items-center justify-center gap-y-[32px] border-t border-b border-solid border-border px-4 py-4 md:px-[96px] md:py-[24px]"
			data-name="Payments Method"
		>
			<div
				class="relative flex min-w-px flex-[1_0_0] flex-wrap content-center items-center justify-center gap-[16px]"
				data-name="icon"
			>
				<div
					class="relative flex shrink-0 content-stretch items-center gap-[8px] rounded-[9999px] border border-solid border-border px-[14px] py-[4px]"
					data-name="Secure Payment"
				>
					<div class="relative size-[20px] shrink-0" data-name="shield">
						<img alt="" class="absolute inset-0 block size-full max-w-none" src={imgShield} />
					</div>
					<p
						class="relative shrink-0 font-['Geist:Regular'] text-[16px] leading-[24px] font-normal [word-break:break-word] whitespace-nowrap text-foreground max-md:text-sm max-md:leading-5"
					>
						{m.components_regular_footer_secure_payment()}
					</p>
				</div>
			</div>
		</div>
		<div
			class="relative flex w-full shrink-0 content-stretch items-start justify-center py-[24px] max-md:flex-col max-md:gap-3 max-md:py-4"
			data-name="Flex Horizontal"
		>
			<div
				class="relative flex max-w-[1280px] min-w-px flex-[1_0_0] content-stretch items-start justify-center gap-6 px-4 sm:px-8"
			>
				<div
					class="relative flex min-w-px flex-[1_0_0] content-stretch items-center justify-center max-md:hidden"
					data-name="Row"
				>
					<p
						class="relative min-w-0 flex-[1_0_0] font-['Geist:Medium'] text-[16px] leading-[0] font-medium [word-break:break-word] text-foreground"
					>
						<span class="leading-[24px]">{footerLegal(site.storeName)}</span>
					</p>
				</div>
				<div
					class="relative flex min-w-px flex-[1_0_0] flex-wrap content-stretch items-center justify-start gap-x-[13px] gap-y-3 md:justify-end"
				>
					<p class="w-full text-xs text-muted-foreground md:hidden">
						{footerLegal(site.storeName)}
					</p>
					{#each socials as social (social.name)}
						{#if social.href}
							<a
								href={social.href}
								target="_blank"
								rel="noopener noreferrer"
								class="relative size-[22px] shrink-0 max-md:size-5"
								data-name="Icon"
							>
								<img alt="" class="absolute inset-0 block size-full max-w-none" src={social.icon} />
							</a>
						{:else}
							<div class="relative size-[22px] shrink-0 max-md:size-5" data-name="Icon">
								<img alt="" class="absolute inset-0 block size-full max-w-none" src={social.icon} />
							</div>
						{/if}
					{/each}
				</div>
			</div>
		</div>
	</div>
</div>
