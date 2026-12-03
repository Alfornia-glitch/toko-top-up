<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { home } from '#lib/frontend/modules/commerce/home.svelte.ts';
</script>

<div
	class="relative flex w-full shrink-0 flex-col content-stretch items-center justify-end bg-card py-5 md:py-[56px]"
	data-name="Flex Vertical"
>
	<div
		class="relative flex w-full max-w-[1280px] shrink-0 flex-col content-stretch items-center justify-center gap-3 px-4 md:gap-8 md:px-8"
		data-name="Flex Vertical"
	>
		<p
			class="relative w-full shrink-0 text-start font-['Geist:Bold'] text-lg leading-tight font-bold [word-break:break-word] text-foreground md:text-[30px] md:leading-[36px]"
		>
			{m.components_shop_by_brand()}
		</p>
		<div
			class="relative flex w-full shrink-0 flex-wrap content-stretch items-center justify-start gap-2 max-md:-mx-4 max-md:w-[calc(100%+2rem)] max-md:snap-x max-md:snap-mandatory max-md:[scrollbar-width:none] max-md:flex-nowrap max-md:overflow-x-auto max-md:px-4 max-md:pb-1 md:gap-[32px] max-md:[&::-webkit-scrollbar]:hidden"
			data-name="Brand Logos"
		>
			{#each home.brands as brand (brand.id)}
				<a
					href={`/products?brandId=${brand.id}`}
					class="relative flex w-auto shrink-0 snap-start flex-col content-stretch items-center justify-center gap-[16px] overflow-clip rounded-full border border-solid border-border bg-card px-4 py-0 transition hover:-translate-y-0.5 hover:shadow-[0_12px_30px_color-mix(in_oklab,var(--foreground)_12%,transparent)] max-md:h-10 max-md:gap-0 md:w-[136px] md:rounded-[14px] md:px-0 md:py-[24px]"
					data-name="Card"
				>
					<div
						class="relative flex w-auto shrink-0 flex-col content-stretch items-center px-0 md:w-full md:px-[24px]"
						data-name="card-body"
					>
						{#if brand.logoUrl}
							<img
								src={brand.logoUrl}
								alt={brand.name}
								loading="lazy"
								class="h-5 w-auto max-w-[96px] object-contain md:h-[32px] md:max-w-full"
							/>
						{:else}
							<span
								class="text-center text-sm leading-5 font-medium text-foreground max-md:whitespace-nowrap md:text-[14px] md:font-semibold"
							>
								{brand.name}
							</span>
						{/if}
					</div>
				</a>
			{/each}
		</div>
	</div>
</div>
