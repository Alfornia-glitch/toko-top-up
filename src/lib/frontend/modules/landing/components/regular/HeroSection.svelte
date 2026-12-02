<script lang="ts">
	import ImagePlaceholder from '#lib/frontend/components/ui/ImagePlaceholder.svelte';
	import { home } from '#lib/frontend/modules/commerce/home.svelte.ts';

	const imgRightIcon = '/assets/30a38.svg';

	const heroBanners = $derived(home.banners.filter((banner) => banner.key === 'hero'));
	const mainBanner = $derived(heroBanners[0]);
	const sideBanners = $derived(heroBanners.slice(1, 4));
</script>

{#if mainBanner}
	<div
		class="relative flex w-full shrink-0 flex-col content-stretch items-start gap-3 px-4 pt-4 md:gap-[16px] md:px-8 md:pt-8 lg:flex-row lg:items-start"
		data-name="Flex Horizontal"
	>
		<div
			class="relative flex min-w-px flex-auto flex-col content-stretch items-start gap-[16px] overflow-clip rounded-[14px] bg-muted py-[24px] max-md:h-[240px] max-md:w-full max-md:flex-none max-md:gap-0 max-md:rounded-[16px] max-md:py-0 lg:h-full lg:flex-[1_0_0]"
			data-name="Card"
		>
			<div
				class="relative flex w-full shrink-0 flex-col content-stretch items-start px-4 max-md:h-full max-md:justify-center md:px-6"
				data-name="card-body"
			>
				<div
					class="relative flex w-full shrink-0 flex-col content-stretch items-start gap-[16px] max-md:w-[52%] max-md:gap-2.5"
					data-name="Flex Vertical"
				>
					<div
						class="relative flex w-full shrink-0 flex-col content-stretch items-start gap-[8px] [word-break:break-word] text-foreground"
						data-name="Flex Vertical"
					>
						<p
							class="relative w-full shrink-0 font-['Geist:Bold'] text-[36px] leading-[40px] font-bold max-md:text-2xl max-md:leading-8"
						>
							{mainBanner.title}
						</p>
						{#if mainBanner.subtitle}
							<p
								class="relative w-full shrink-0 font-['Geist:Regular'] text-[18px] leading-[28px] font-normal max-md:truncate max-md:text-sm max-md:leading-5"
							>
								{mainBanner.subtitle}
							</p>
						{/if}
					</div>
					{#if mainBanner.ctaLabel}
						<a
							href={mainBanner.ctaUrl ?? '/products'}
							class="relative flex shrink-0 content-stretch items-center justify-center gap-[6px] rounded-[10px] border border-solid border-border bg-card px-[16px] py-[8px] max-md:h-8 max-md:border-transparent max-md:bg-primary max-md:px-3 max-md:py-0"
							data-name="Solid button"
						>
							<div
								class="relative flex shrink-0 flex-col justify-center font-['Geist:Medium'] text-[14px] leading-[0] font-medium [word-break:break-word] whitespace-nowrap text-foreground max-md:text-primary-foreground"
							>
								<p class="leading-[20px]">{mainBanner.ctaLabel}</p>
							</div>
							<div class="relative size-[16px] shrink-0 max-md:hidden" data-name="Right icon">
								<img
									alt=""
									class="absolute inset-0 block size-full max-w-none"
									src={imgRightIcon}
								/>
							</div>
						</a>
					{/if}
				</div>
				<div
					class="relative mt-[8px] h-[240px] w-full shrink-0 max-md:absolute max-md:inset-y-0 max-md:end-0 max-md:mt-0 max-md:h-auto max-md:w-[46%] lg:absolute lg:top-[239px] lg:left-[96px] lg:mt-0 lg:h-[282px] lg:w-[361px]"
					data-name="image"
				>
					{#if mainBanner.imageUrl}
						<img
							src={mainBanner.imageUrl}
							alt={mainBanner.title}
							class="absolute inset-0 size-full object-contain"
						/>
					{:else}
						<ImagePlaceholder class="absolute inset-0" label={mainBanner.title} />
					{/if}
				</div>
			</div>
		</div>
		{#if sideBanners.length > 0}
			<div
				class="relative flex w-full shrink-0 flex-col content-stretch items-start justify-center gap-[16px] max-md:snap-x max-md:snap-mandatory max-md:[scrollbar-width:none] max-md:flex-row max-md:flex-nowrap max-md:justify-start max-md:gap-3 max-md:overflow-x-auto max-md:pb-1 lg:h-[581px] lg:w-[329px] max-md:[&::-webkit-scrollbar]:hidden"
				data-name="Flex Vertical"
			>
				{#each sideBanners as banner (banner.id)}
					<div
						class="relative flex min-h-px w-full flex-auto flex-col content-stretch items-start gap-[16px] overflow-clip rounded-[14px] bg-primary/10 py-[24px] max-md:h-[220px] max-md:w-[84%] max-md:flex-none max-md:shrink-0 max-md:snap-start max-md:gap-0 max-md:rounded-[16px] max-md:py-0 lg:flex-[1_0_0]"
						data-name="Card"
					>
						<div
							class="relative flex w-full shrink-0 flex-col content-stretch items-start px-4 max-md:h-full max-md:justify-center md:px-6"
							data-name="card-body"
						>
							<div
								class="relative flex w-full shrink-0 flex-col content-stretch items-start gap-[16px] max-md:w-[52%] max-md:gap-2.5"
								data-name="Flex Vertical"
							>
								<div
									class="relative flex w-full shrink-0 flex-col content-stretch items-start gap-[8px] [word-break:break-word] text-foreground"
									data-name="Flex Vertical"
								>
									<p
										class="relative w-full shrink-0 font-['Geist:Bold'] text-[24px] leading-[30px] font-bold max-md:text-lg max-md:leading-6"
									>
										{banner.title}
									</p>
									{#if banner.subtitle}
										<p
											class="relative w-full shrink-0 font-['Geist:Regular'] text-[14px] leading-[20px] font-normal max-md:truncate max-md:text-xs"
										>
											{banner.subtitle}
										</p>
									{/if}
								</div>
								{#if banner.ctaLabel}
									<a
										href={banner.ctaUrl ?? '/products'}
										class="relative flex shrink-0 content-stretch items-center justify-center gap-[6px] rounded-[10px] border border-solid border-border bg-card px-[12px] py-[6px] max-md:h-8 max-md:border-transparent max-md:bg-primary max-md:px-3 max-md:py-0"
										data-name="Solid button"
									>
										<div
											class="relative flex shrink-0 flex-col justify-center font-['Geist:Medium'] text-[14px] leading-[0] font-medium [word-break:break-word] whitespace-nowrap text-foreground max-md:text-primary-foreground"
										>
											<p class="leading-[20px]">{banner.ctaLabel}</p>
										</div>
										<div class="relative size-[16px] shrink-0 max-md:hidden" data-name="Right icon">
											<img
												alt=""
												class="absolute inset-0 block size-full max-w-none"
												src={imgRightIcon}
											/>
										</div>
									</a>
								{/if}
							</div>
							<div
								class="relative mt-[8px] h-[160px] w-full shrink-0 max-md:absolute max-md:inset-y-0 max-md:end-0 max-md:mt-0 max-md:h-auto max-md:w-[46%]"
								data-name="image"
							>
								{#if banner.imageUrl}
									<img
										src={banner.imageUrl}
										alt={banner.title}
										class="absolute inset-0 size-full object-contain"
									/>
								{:else}
									<ImagePlaceholder class="absolute inset-0" label={banner.title} />
								{/if}
							</div>
						</div>
					</div>
				{/each}
			</div>
		{/if}
	</div>
{/if}
