<script lang="ts">
	import ImagePlaceholder from '#lib/frontend/components/ui/ImagePlaceholder.svelte';
	import { home } from '#lib/frontend/modules/commerce/home.svelte.ts';

	const imgRightIcon = '/assets/30a38.svg';

	const banner = $derived(home.banner('cta') ?? home.banner('promo'));
</script>

<div
	class="relative flex w-full shrink-0 flex-col content-stretch items-center justify-center bg-card py-5 md:py-0"
	data-name="CTA"
>
	{#if banner}
		<div
			class="relative flex w-full max-w-[1280px] shrink-0 flex-col content-stretch items-start px-4 md:h-[400px] md:min-h-[320px] md:px-8"
			data-name="Flex Vertrical"
		>
			<div
				class="relative flex min-h-[184px] w-full shrink-0 flex-col content-stretch items-center justify-center overflow-clip rounded-2xl md:h-[400px] md:min-h-[320px] md:rounded-[8px]"
				data-name="Flex Vertrical"
			>
				<div class="absolute inset-0 h-full w-full" data-name="Background Image">
					{#if banner.imageUrl}
						<img
							loading="lazy"
							decoding="async"
							src={banner.imageUrl}
							alt={banner.title}
							class="absolute inset-0 size-full object-cover"
						/>
					{:else}
						<ImagePlaceholder variant="dark" class="absolute inset-0" />
					{/if}
				</div>
				<div
					class="absolute top-[210px] left-[461px] hidden h-[190px] w-[755px] items-center justify-center lg:flex"
				>
					<div class="flex-none -rotate-90">
						<div class="relative h-[755px] w-[190px] blur-[12px]" data-name="Layer Blur image">
							<div class="pointer-events-none absolute inset-0 overflow-hidden bg-white/10"></div>
						</div>
					</div>
				</div>
				<div
					class="relative flex min-h-[184px] w-full max-w-[1280px] shrink-0 flex-col content-stretch items-start justify-center gap-3 px-5 py-6 md:h-[400px] md:min-h-[320px] md:gap-[16px] md:px-6 md:py-0 md:pl-[40px]"
					data-name="Flex Horizontal"
				>
					<div
						class="relative flex w-full max-w-[605px] shrink-0 flex-col content-stretch items-start gap-1.5 [word-break:break-word] text-white md:gap-[8px]"
						data-name="Flex Vertical"
					>
						<p
							class="relative w-full shrink-0 font-['Geist:Bold'] text-xl leading-tight font-bold md:text-[48px] md:leading-[normal]"
						>
							{banner.title}
						</p>
						{#if banner.subtitle}
							<p
								class="relative line-clamp-2 w-full shrink-0 font-['Geist:Regular'] text-sm leading-5 font-normal md:line-clamp-none md:text-[18px] md:leading-[28px]"
							>
								{banner.subtitle}
							</p>
						{/if}
					</div>
					{#if banner.ctaLabel}
						<a
							href={banner.ctaUrl ?? '/products'}
							class="relative flex shrink-0 content-stretch items-center justify-center gap-[6px] rounded-[10px] border border-solid border-border bg-card px-3 py-1.5 md:px-[16px] md:py-[8px]"
							data-name="Solid button"
						>
							<div
								class="relative flex shrink-0 flex-col justify-center font-['Geist:Medium'] text-[14px] leading-[0] font-medium [word-break:break-word] whitespace-nowrap text-foreground"
							>
								<p class="leading-[20px]">{banner.ctaLabel}</p>
							</div>
							<div class="relative size-[16px] shrink-0" data-name="Right icon">
								<img
									loading="lazy"
									decoding="async"
									alt=""
									class="absolute inset-0 block size-full max-w-none"
									src={imgRightIcon}
								/>
							</div>
						</a>
					{/if}
				</div>
			</div>
		</div>
	{/if}
</div>
