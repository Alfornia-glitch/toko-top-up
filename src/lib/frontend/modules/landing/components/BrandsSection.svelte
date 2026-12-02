<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { home } from '#lib/frontend/modules/commerce/home.svelte.ts';
</script>

<div
	class="relative flex w-full shrink-0 flex-col content-stretch items-center justify-end bg-card py-14 md:py-[56px]"
	data-name="Flex Vertical"
>
	<div
		class="relative flex w-full max-w-[1280px] shrink-0 flex-col content-stretch items-center justify-center gap-8 px-4 sm:px-8"
		data-name="Flex Vertical"
	>
		<p
			class="relative w-full shrink-0 text-start font-['Geist:Bold'] text-[30px] leading-[36px] font-bold [word-break:break-word] text-foreground max-[480px]:text-2xl max-[480px]:leading-8"
		>
			{m.components_shop_by_brand()}
		</p>
		<div
			class="relative flex w-full shrink-0 flex-wrap content-stretch items-center justify-start gap-4 sm:gap-[32px]"
			data-name="Brand Logos"
		>
			{#each home.brands as brand (brand.id)}
				<a
					href={`/products?brandId=${brand.id}`}
					class="relative flex w-[calc(50%-0.5rem)] shrink-0 flex-col content-stretch items-center gap-[16px] overflow-clip rounded-[14px] border border-solid border-border bg-card py-[24px] transition hover:-translate-y-0.5 hover:shadow-[0_12px_30px_color-mix(in_oklab,var(--foreground)_12%,transparent)] sm:w-[136px]"
					data-name="Card"
				>
					<div
						class="relative flex w-full shrink-0 flex-col content-stretch items-center px-[24px]"
						data-name="card-body"
					>
						{#if brand.logoUrl}
							<img
								src={brand.logoUrl}
								alt={brand.name}
								loading="lazy"
								class="h-[32px] w-auto max-w-full object-contain"
							/>
						{:else}
							<span class="text-center text-[14px] leading-[20px] font-semibold text-foreground">
								{brand.name}
							</span>
						{/if}
					</div>
				</a>
			{/each}
		</div>
	</div>
</div>
