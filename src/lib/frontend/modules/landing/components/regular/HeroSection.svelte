<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { onMount } from 'svelte';
	import { ArrowRight } from '@lucide/svelte';
	import * as Card from '#lib/frontend/components/ui/card/index.ts';
	import * as Carousel from '#lib/frontend/components/ui/carousel/index.ts';
	import type { CarouselAPI } from '#lib/frontend/components/ui/carousel/context.ts';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import ImagePlaceholder from '#lib/frontend/components/ui/ImagePlaceholder.svelte';
	import { home } from '#lib/frontend/modules/commerce/home.svelte.ts';
	import type { Banner } from '#lib/frontend/modules/commerce/models.ts';

	const AUTOPLAY_MS = 6000;

	const heroBanners = $derived(home.banners.filter((banner) => banner.key === 'hero'));
	const mainBanner = $derived(heroBanners[0]);
	const sideBanners = $derived(heroBanners.slice(1, 4));
	/** Below lg every hero banner becomes a slide, so none hide off-screen. */
	const slides = $derived(heroBanners.slice(0, 4));

	let api = $state<CarouselAPI>();
	let selected = $state(0);
	let paused = $state(false);

	function setApi(next: CarouselAPI | undefined) {
		api = next;
	}

	$effect(() => {
		const current = api;
		if (!current) return;
		const onSelect = () => (selected = current.selectedScrollSnap());
		onSelect();
		current.on('select', onSelect);
		current.on('reInit', onSelect);
		return () => {
			current.off('select', onSelect);
			current.off('reInit', onSelect);
		};
	});

	onMount(() => {
		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		const timer = setInterval(() => {
			if (!paused && api && document.visibilityState === 'visible') api.scrollNext();
		}, AUTOPLAY_MS);
		return () => clearInterval(timer);
	});
</script>

{#snippet bannerImage(banner: Banner, eager: boolean)}
	{#if banner.imageUrl}
		<picture>
			{#if banner.mobileImageUrl}
				<source media="(max-width: 767px)" srcset={banner.mobileImageUrl} />
			{/if}
			<img
				src={banner.imageUrl}
				alt=""
				loading={eager ? 'eager' : 'lazy'}
				draggable="false"
				class="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none"
			/>
		</picture>
	{:else}
		<ImagePlaceholder class="absolute inset-0" label={banner.title} />
	{/if}
{/snippet}

{#snippet scrim(banner: Banner, direction: 'up' | 'side')}
	{#if banner.imageUrl}
		<div
			class="absolute inset-0 {direction === 'side'
				? 'bg-gradient-to-r from-black/75 via-black/35 to-transparent'
				: 'bg-gradient-to-t from-black/85 via-black/40 to-black/0'}"
			aria-hidden="true"
		></div>
	{/if}
{/snippet}

{#if mainBanner}
	<section
		class="w-full px-4 pt-4 md:px-8 md:pt-8"
		aria-label={m.components_landing_hero_promo()}
		onmouseenter={() => (paused = true)}
		onmouseleave={() => (paused = false)}
		onfocusin={() => (paused = true)}
		onfocusout={() => (paused = false)}
	>
		<!-- Phone and tablet: one swipeable slide per banner. -->
		<div class="lg:hidden">
			<Carousel.Root opts={{ loop: slides.length > 1, align: 'start' }} {setApi}>
				<Carousel.Content class="-ms-3">
					{#each slides as banner, index (banner.id)}
						<Carousel.Item
							class="ps-3 {slides.length > 1 ? 'basis-[90%] sm:basis-[85%] md:basis-full' : ''}"
						>
							<Card.Root
								class="group relative aspect-[4/5] gap-0 rounded-2xl py-0 ring-0 min-[480px]:aspect-[4/3] md:aspect-[2/1] {banner.imageUrl
									? 'bg-black text-white'
									: 'bg-muted text-foreground'}"
							>
								{@render bannerImage(banner, index === 0)}
								{@render scrim(banner, 'up')}
								<div class="relative mt-auto flex flex-col items-start gap-2 p-5 md:gap-3 md:p-8">
									<h2
										class="line-clamp-2 text-2xl leading-tight font-bold tracking-tight text-balance md:text-4xl"
									>
										{banner.title}
									</h2>
									{#if banner.subtitle}
										<p
											class="line-clamp-2 max-w-md text-sm md:text-base {banner.imageUrl
												? 'text-white/80'
												: 'text-muted-foreground'}"
										>
											{banner.subtitle}
										</p>
									{/if}
									{#if banner.ctaLabel}
										<Button
											href={banner.ctaUrl ?? '/products'}
											variant={banner.imageUrl ? 'secondary' : 'default'}
											class="mt-1 h-10 px-4 md:h-11 md:px-5"
										>
											{banner.ctaLabel}
											<ArrowRight data-icon="inline-end" />
										</Button>
									{/if}
								</div>
							</Card.Root>
						</Carousel.Item>
					{/each}
				</Carousel.Content>
			</Carousel.Root>

			{#if slides.length > 1}
				<div class="mt-3 flex justify-center gap-1.5">
					{#each slides as banner, index (banner.id)}
						<button
							type="button"
							aria-label={m.components_landing_hero_slide({ number: index + 1 })}
							aria-current={index === selected}
							onclick={() => api?.scrollTo(index)}
							class="flex h-6 items-center px-0.5"
						>
							<span
								class="block h-1.5 rounded-full transition-all motion-reduce:transition-none {index ===
								selected
									? 'w-6 bg-primary'
									: 'w-1.5 bg-foreground/25'}"
							></span>
						</button>
					{/each}
				</div>
			{/if}
		</div>

		<!-- Desktop: main banner with up to three stacked side tiles. -->
		<div
			class="grid gap-4 max-lg:hidden {sideBanners.length > 0
				? 'h-[560px] grid-cols-[minmax(0,1fr)_340px]'
				: 'h-[480px]'}"
		>
			<Card.Root
				class="group relative h-full gap-0 rounded-2xl py-0 ring-0 {mainBanner.imageUrl
					? 'bg-black text-white'
					: 'bg-muted text-foreground'}"
			>
				{@render bannerImage(mainBanner, true)}
				{@render scrim(mainBanner, 'side')}
				<div class="relative my-auto flex max-w-xl flex-col items-start gap-4 p-10">
					<h2 class="text-5xl leading-tight font-bold tracking-tight">{mainBanner.title}</h2>
					{#if mainBanner.subtitle}
						<p
							class="line-clamp-2 max-w-md text-lg {mainBanner.imageUrl
								? 'text-white/80'
								: 'text-muted-foreground'}"
						>
							{mainBanner.subtitle}
						</p>
					{/if}
					{#if mainBanner.ctaLabel}
						<Button
							href={mainBanner.ctaUrl ?? '/products'}
							size="lg"
							variant={mainBanner.imageUrl ? 'secondary' : 'default'}
							class="mt-1 px-4"
						>
							{mainBanner.ctaLabel}
							<ArrowRight data-icon="inline-end" />
						</Button>
					{/if}
				</div>
			</Card.Root>

			{#if sideBanners.length > 0}
				<div class="grid grid-rows-3 gap-4">
					{#each sideBanners as banner (banner.id)}
						<a
							href={banner.ctaUrl ?? '/products'}
							class="group rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
						>
							<Card.Root
								class="relative size-full gap-0 rounded-2xl py-0 ring-0 {banner.imageUrl
									? 'bg-black text-white'
									: 'bg-muted text-foreground'}"
							>
								{@render bannerImage(banner, false)}
								{@render scrim(banner, 'up')}
								<div class="relative mt-auto flex flex-col gap-1 p-4">
									<h3 class="line-clamp-1 text-lg leading-snug font-semibold">{banner.title}</h3>
									{#if banner.subtitle}
										<p
											class="line-clamp-1 text-xs {banner.imageUrl
												? 'text-white/75'
												: 'text-muted-foreground'}"
										>
											{banner.subtitle}
										</p>
									{/if}
									{#if banner.ctaLabel}
										<span class="mt-1 inline-flex items-center gap-1 text-sm font-medium">
											{banner.ctaLabel}
											<ArrowRight
												class="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
											/>
										</span>
									{/if}
								</div>
							</Card.Root>
						</a>
					{/each}
				</div>
			{/if}
		</div>
	</section>
{/if}
