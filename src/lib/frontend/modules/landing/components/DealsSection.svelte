<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { ChevronRight } from '@lucide/svelte';
	import ImagePlaceholder from '#lib/frontend/components/ui/ImagePlaceholder.svelte';
	import StorefrontProductCard from '#lib/frontend/components/storefront/StorefrontProductCard.svelte';
	import { home } from '#lib/frontend/modules/commerce/home.svelte.ts';
	import { onMount } from 'svelte';

	const imgIcon4 = '/assets/b9233.svg';
	const imgIcon5 = '/assets/785e8.svg';
	const imgRightIcon1 = '/assets/c6b74.svg';

	// `null` until mounted: the server cannot know the visitor's clock, so the countdown is only
	// drawn in the browser and the server-rendered markup never shows a stale time.
	let now = $state<number | null>(null);

	const dealEndsAt = $derived.by(() => {
		const current = now;
		if (current === null) return null;
		return (
			home.deals
				.map((deal) => deal.dealEndsAt)
				.filter((value): value is string => typeof value === 'string' && value.length > 0)
				.map((value) => new Date(value).getTime())
				.filter((time) => Number.isFinite(time) && time > current)
				.sort((a, b) => a - b)[0] ?? null
		);
	});
	const remaining = $derived(dealEndsAt && now !== null ? Math.max(0, dealEndsAt - now) : 0);
	const hasCountdown = $derived(dealEndsAt !== null && remaining > 0);
	const days = $derived(String(Math.floor(remaining / 86400000)).padStart(2, '0'));
	const hours = $derived(String(Math.floor((remaining % 86400000) / 3600000)).padStart(2, '0'));
	const minutes = $derived(String(Math.floor((remaining % 3600000) / 60000)).padStart(2, '0'));
	const seconds = $derived(String(Math.floor((remaining % 60000) / 1000)).padStart(2, '0'));
	const timerParts = $derived([
		{ key: 'days', label: m.components_countdown_days(), value: days },
		{ key: 'hours', label: m.components_countdown_hours(), value: hours },
		{ key: 'minutes', label: m.components_countdown_minutes(), value: minutes },
		{ key: 'seconds', label: m.components_countdown_seconds(), value: seconds }
	]);

	const promoBanner = $derived(home.banner('promo'));
	const firstDeal = $derived(home.deals[0]);
	const featuredTitle = $derived(promoBanner?.title ?? firstDeal?.name ?? '');
	const featuredSubtitle = $derived(promoBanner?.subtitle ?? firstDeal?.shortDescription ?? null);
	const featuredImage = $derived(promoBanner?.imageUrl || firstDeal?.imageUrl || '');
	const featuredHref = $derived(promoBanner?.ctaUrl ?? '/products?deal=true');
	const featuredCta = $derived(promoBanner?.ctaLabel ?? m.components_landing_deals_cta());

	onMount(() => {
		now = Date.now();
	});

	$effect(() => {
		if (dealEndsAt === null) return;

		const interval = setInterval(() => {
			now = Date.now();
		}, 1000);

		return () => clearInterval(interval);
	});
</script>

<div
	class="relative flex w-full shrink-0 flex-col content-stretch items-center justify-center bg-card py-5 md:py-[96px]"
	data-name="Feature"
>
	<div
		class="relative flex w-full max-w-[1280px] shrink-0 flex-col content-stretch items-center justify-center gap-3 px-0 md:gap-8 md:px-8"
		data-name="Flex Vertical"
	>
		<div
			class="relative flex w-full shrink-0 flex-wrap content-stretch items-end justify-between gap-3 md:items-center md:gap-4"
			data-name="Flex Horizontal"
		>
			<p
				class="relative max-w-full min-w-px flex-[1_0_auto] font-['Geist:Bold'] text-lg leading-tight font-bold [word-break:break-word] text-foreground md:text-[30px] md:leading-[36px]"
			>
				{m.components_landing_deals_title()}
			</p>
			<div class="relative flex shrink-0 items-center gap-3 md:gap-[16px]">
				<a
					href="/products?deal=true"
					class="flex shrink-0 items-center gap-0.5 font-['Geist:Medium'] text-sm leading-normal font-medium whitespace-nowrap text-foreground transition hover:text-muted-foreground md:gap-0 md:text-[18px] md:leading-[28px]"
				>
					{m.common_view_all()}
					<ChevronRight class="size-4 md:hidden" aria-hidden="true" />
				</a>
				<div
					class="relative hidden w-[67px] shrink-0 content-stretch items-center justify-between md:flex"
					data-name="Pagination Icon"
				>
					<div class="relative flex shrink-0 items-center justify-center">
						<div class="flex-none -scale-y-100 rotate-180">
							<div class="relative size-[30px]" data-name="ICON">
								<img
									loading="lazy"
									decoding="async"
									alt=""
									class="absolute inset-0 block size-full max-w-none"
									src={imgIcon4}
								/>
							</div>
						</div>
					</div>
					<div class="relative size-[30px] shrink-0" data-name="ICON">
						<img
							loading="lazy"
							decoding="async"
							alt=""
							class="absolute inset-0 block size-full max-w-none"
							src={imgIcon5}
						/>
					</div>
				</div>
			</div>
		</div>
		<div
			class="relative flex w-full shrink-0 flex-col content-stretch items-stretch gap-3 md:grid md:grid-cols-2 md:items-start md:gap-4 lg:grid-cols-4"
			data-name="Flex Horizontal"
		>
			{#if featuredTitle}
				<div
					class="relative flex h-[150px] min-w-px flex-none flex-col content-stretch items-start overflow-clip rounded-[16px] py-3 shadow-[0px_0px_0px_1px_color-mix(in_oklab,var(--foreground)_10%,transparent)] md:h-auto md:min-h-72 md:flex-[1_0_0] md:self-stretch md:rounded-[14px] md:py-[24px] lg:min-h-0"
					data-name="Card"
				>
					{#if featuredImage}
						<ImagePlaceholder
							variant="dark"
							class="pointer-events-none absolute inset-0 rounded-[16px] md:hidden"
						/>
						<img
							loading="lazy"
							decoding="async"
							src={featuredImage}
							alt={featuredTitle}
							class="pointer-events-none absolute inset-0 size-full rounded-[16px] object-cover max-md:left-auto max-md:h-full max-md:w-[40%] md:rounded-[14px]"
						/>
						<div
							class="pointer-events-none absolute inset-0 rounded-[16px] bg-black/40 md:rounded-[14px]"
						></div>
					{:else}
						<ImagePlaceholder
							variant="dark"
							class="pointer-events-none absolute inset-0 rounded-[16px] md:rounded-[14px]"
						/>
					{/if}
					<div
						class="relative flex min-h-px w-full flex-1 flex-col content-stretch items-start justify-between gap-1.5 px-4 md:flex-[1_0_0] md:gap-0 md:px-[24px]"
						data-name="card-body"
					>
						<div
							class="relative flex w-full shrink-0 content-stretch items-center justify-center"
							data-name="Flex Vertical"
						>
							<p
								class="relative line-clamp-1 min-w-px flex-[1_0_0] font-['Geist:Bold'] text-lg leading-6 font-bold [word-break:break-word] text-white md:line-clamp-none md:text-[36px] md:leading-[40px]"
							>
								{featuredTitle}
							</p>
						</div>
						<div
							class="relative flex w-full shrink-0 flex-col content-stretch items-start gap-1.5 md:gap-[24px]"
							data-name="Flex Vertical"
						>
							{#if featuredSubtitle}
								<p
									class="relative line-clamp-1 w-full shrink-0 font-['Geist:Regular'] text-xs leading-[18px] font-normal [word-break:break-word] text-white md:line-clamp-none md:text-[16px] md:leading-[24px]"
								>
									{featuredSubtitle}
								</p>
							{/if}
							{#if hasCountdown}
								<div
									class="relative flex w-full shrink-0 flex-col content-stretch items-start gap-[8px]"
									data-name="Flex Vertical"
								>
									<p
										class="relative hidden w-full shrink-0 font-['Geist:SemiBold'] text-[16px] leading-[24px] font-semibold [word-break:break-word] text-white md:block"
									>
										{m.components_landing_deals_ends_today()}
									</p>
									<div class="flex items-center gap-1.5 md:hidden" data-name="Timer Pills">
										{#each timerParts as part (part.key)}
											<span
												class="flex h-7 items-center gap-1 rounded-full bg-card px-2 text-foreground"
											>
												<span class="text-sm font-semibold tabular-nums">{part.value}</span>
												<span class="text-[10px] text-muted-foreground">{part.label}</span>
											</span>
										{/each}
									</div>
									<div
										class="relative hidden w-full shrink-0 content-stretch items-center gap-[8px] md:flex"
										data-name="Flex Horizontal"
									>
										<div
											class="relative flex min-w-px flex-[1_0_0] flex-col content-stretch items-center gap-[4.921px] max-[480px]:min-w-[60px]"
											data-name="Timer Blocks"
										>
											<div
												class="relative flex h-[55px] w-full shrink-0 flex-col content-stretch items-center justify-center rounded-[6px] bg-card p-[6px]"
												data-name="Timer/Number/Cell"
											>
												<p
													class="relative shrink-0 text-center font-['Geist:SemiBold'] text-[18px] leading-[28px] font-semibold [word-break:break-word] whitespace-nowrap text-foreground"
												>
													{days}
												</p>
											</div>
											<p
												class="relative w-full shrink-0 text-center font-['Geist:Medium'] text-[14px] leading-[20px] font-medium [word-break:break-word] text-white"
											>
												{m.components_countdown_days()}
											</p>
										</div>
										<div
											class="relative flex min-w-px flex-[1_0_0] flex-col content-stretch items-center gap-[4.921px] max-[480px]:min-w-[60px]"
											data-name="Timer Blocks"
										>
											<div
												class="relative flex h-[55px] w-full shrink-0 flex-col content-stretch items-center justify-center rounded-[6px] bg-card p-[6px]"
												data-name="Timer/Number/Cell"
											>
												<p
													class="relative shrink-0 text-center font-['Geist:SemiBold'] text-[18px] leading-[28px] font-semibold [word-break:break-word] whitespace-nowrap text-foreground"
												>
													{hours}
												</p>
											</div>
											<p
												class="relative w-full shrink-0 text-center font-['Geist:Medium'] text-[14px] leading-[20px] font-medium [word-break:break-word] text-white"
											>
												{m.components_countdown_hours()}
											</p>
										</div>
										<div
											class="relative flex min-w-px flex-[1_0_0] flex-col content-stretch items-center gap-[4.921px] max-[480px]:min-w-[60px]"
											data-name="Timer Blocks"
										>
											<div
												class="relative flex h-[55px] w-full shrink-0 flex-col content-stretch items-center justify-center rounded-[6px] bg-card p-[6px]"
												data-name="Timer/Number/Cell"
											>
												<p
													class="relative shrink-0 text-center font-['Geist:SemiBold'] text-[18px] leading-[28px] font-semibold [word-break:break-word] whitespace-nowrap text-foreground"
												>
													{minutes}
												</p>
											</div>
											<p
												class="relative w-full shrink-0 text-center font-['Geist:Medium'] text-[14px] leading-[20px] font-medium [word-break:break-word] text-white"
											>
												{m.components_countdown_minutes()}
											</p>
										</div>
										<div
											class="relative flex min-w-px flex-[1_0_0] flex-col content-stretch items-center gap-[4.921px] max-[480px]:min-w-[60px]"
											data-name="Timer Blocks"
										>
											<div
												class="relative flex h-[55px] w-full shrink-0 flex-col content-stretch items-center justify-center rounded-[6px] bg-card p-[6px]"
												data-name="Timer/Number/Cell"
											>
												<p
													class="relative shrink-0 text-center font-['Geist:SemiBold'] text-[18px] leading-[28px] font-semibold [word-break:break-word] whitespace-nowrap text-foreground"
												>
													{seconds}
												</p>
											</div>
											<p
												class="relative w-full shrink-0 text-center font-['Geist:Medium'] text-[14px] leading-[20px] font-medium [word-break:break-word] text-white"
											>
												{m.components_countdown_seconds()}
											</p>
										</div>
									</div>
								</div>
							{/if}
							<a
								href={featuredHref}
								class="relative flex w-full shrink-0 content-stretch items-center justify-center gap-[6px] overflow-clip rounded-[10px] bg-destructive px-[10px] py-[6px] shadow-[0px_1px_3px_0px_rgba(0,0,0,0.1),0px_1px_2px_-1px_rgba(0,0,0,0.1)]"
								data-name="Solid Button"
							>
								<div
									class="relative flex shrink-0 flex-col justify-center font-['Geist:Medium'] text-[14px] leading-[0] font-medium [word-break:break-word] whitespace-nowrap text-primary-foreground"
								>
									<p class="leading-[20px]">{featuredCta}</p>
								</div>
								<div class="relative size-[16px] shrink-0" data-name="Right-icon">
									<img
										loading="lazy"
										decoding="async"
										alt=""
										class="absolute inset-0 block size-full max-w-none"
										src={imgRightIcon1}
									/>
								</div>
							</a>
						</div>
					</div>
				</div>
			{/if}
			<div
				class="-mx-4 flex snap-x snap-mandatory scroll-px-4 [scrollbar-width:none] gap-3 overflow-x-auto px-4 pb-1 md:contents [&::-webkit-scrollbar]:hidden"
			>
				{#each home.deals as deal (deal.id)}
					<div class="w-[156px] shrink-0 snap-start md:w-auto">
						<StorefrontProductCard product={deal} />
					</div>
				{/each}
			</div>
		</div>
	</div>
</div>
