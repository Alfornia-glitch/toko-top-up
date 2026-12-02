<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import ImagePlaceholder from '#lib/frontend/components/ui/ImagePlaceholder.svelte';
	import { home } from '#lib/frontend/modules/commerce/home.svelte.ts';
	import { site } from '#lib/frontend/modules/commerce/site.svelte.ts';
	import type { Testimonial } from '#lib/frontend/modules/commerce/models.ts';

	const imgLeftIcon5 = '/assets/d8cda.svg';

	const instagram = $derived(site.social.instagram);
</script>

{#snippet followContent()}
	<div class="relative size-[16px] shrink-0" data-name="Left icon">
		<img alt="" class="absolute inset-0 block size-full max-w-none" src={imgLeftIcon5} />
	</div>
	<div
		class="relative flex shrink-0 flex-col justify-center font-['Geist:Medium'] text-[14px] leading-[0] font-medium [word-break:break-word] whitespace-nowrap text-foreground"
	>
		<p class="leading-[20px]">{m.components_regular_testimonials_follow()}</p>
	</div>
{/snippet}

{#snippet quoteCard(testimonial: Testimonial)}
	<svelte:element
		this={testimonial.link ? 'a' : 'div'}
		href={testimonial.link ?? undefined}
		class="flex w-[260px] shrink-0 snap-start flex-col gap-3 rounded-xl border border-border bg-card p-4 text-start outline-none focus-visible:ring-2 focus-visible:ring-ring"
		data-name="Testimonial card"
	>
		{#if testimonial.caption}
			<p class="line-clamp-4 text-sm leading-5 text-foreground">{testimonial.caption}</p>
		{/if}
		<div class="mt-auto flex items-center gap-2">
			<div class="relative size-8 shrink-0 overflow-hidden rounded-full bg-muted">
				{#if testimonial.imageUrl}
					<img
						src={testimonial.imageUrl}
						alt=""
						loading="lazy"
						class="absolute inset-0 size-full object-cover"
						onerror={(event) => ((event.currentTarget as HTMLImageElement).hidden = true)}
					/>
				{/if}
			</div>
			<p class="text-xs font-medium text-muted-foreground">
				{m.components_regular_testimonials_photo()}
			</p>
		</div>
	</svelte:element>
{/snippet}

{#if home.testimonials.length > 0}
	<div
		class="relative flex w-full shrink-0 flex-col content-stretch items-center justify-center gap-3 overflow-clip bg-card px-4 py-5 md:gap-8 md:px-8 md:py-[96px]"
		data-name="Testimonials"
	>
		<p
			class="relative w-full shrink-0 text-start font-['Geist:Bold'] text-lg leading-tight font-bold [word-break:break-word] text-foreground md:w-[min-content] md:min-w-full md:text-center md:text-[30px] md:leading-[36px]"
		>
			{m.components_regular_testimonials_title()}
		</p>
		<div
			class="-mx-4 flex w-[calc(100%+2rem)] snap-x snap-mandatory scroll-px-4 [scrollbar-width:none] gap-3 overflow-x-auto px-4 pb-1 md:hidden [&::-webkit-scrollbar]:hidden"
			data-name="Testimonials Rail"
		>
			{#each home.testimonials as testimonial (testimonial.id)}
				{@render quoteCard(testimonial)}
			{/each}
		</div>
		<div
			class="relative hidden w-full max-w-[1280px] shrink-0 grid-cols-2 gap-3 md:grid md:grid-cols-4 md:gap-4 lg:grid-cols-6"
			data-name="Flex Horizontal"
		>
			{#each home.testimonials as testimonial (testimonial.id)}
				{#if testimonial.link}
					<a
						href={testimonial.link}
						class="group relative aspect-[240/240] min-w-px flex-[1_0_0] overflow-hidden rounded-[8px]"
						data-name="Image"
					>
						{#if testimonial.imageUrl}
							<img
								src={testimonial.imageUrl}
								alt={testimonial.caption ?? m.components_regular_testimonials_photo()}
								loading="lazy"
								class="absolute inset-0 size-full object-cover transition duration-300 group-hover:scale-105"
							/>
						{:else}
							<ImagePlaceholder
								class="pointer-events-none absolute inset-0 rounded-[8px]"
								label={testimonial.caption ?? m.components_regular_testimonials_photo()}
							/>
						{/if}
					</a>
				{:else}
					<div
						class="relative aspect-[240/240] min-w-px flex-[1_0_0] overflow-hidden rounded-[8px]"
						data-name="Image"
					>
						{#if testimonial.imageUrl}
							<img
								src={testimonial.imageUrl}
								alt={testimonial.caption ?? m.components_regular_testimonials_photo()}
								loading="lazy"
								class="absolute inset-0 size-full object-cover"
							/>
						{:else}
							<ImagePlaceholder
								class="pointer-events-none absolute inset-0 rounded-[8px]"
								label={testimonial.caption ?? m.components_regular_testimonials_photo()}
							/>
						{/if}
					</div>
				{/if}
			{/each}
		</div>
		{#if instagram}
			<a
				href={instagram}
				target="_blank"
				rel="noreferrer"
				class="relative flex h-10 w-full shrink-0 content-stretch items-center justify-center gap-[6px] overflow-clip rounded-[10px] border border-solid border-border bg-card px-4 py-0 shadow-[0px_1px_3px_0px_rgba(0,0,0,0.1),0px_1px_2px_-1px_rgba(0,0,0,0.1)] md:h-auto md:w-auto md:px-[16px] md:py-[8px]"
				data-name="Outline Button"
			>
				{@render followContent()}
			</a>
		{:else}
			<div
				class="relative flex h-10 w-full shrink-0 content-stretch items-center justify-center gap-[6px] overflow-clip rounded-[10px] border border-solid border-border bg-card px-4 py-0 shadow-[0px_1px_3px_0px_rgba(0,0,0,0.1),0px_1px_2px_-1px_rgba(0,0,0,0.1)] md:h-auto md:w-auto md:px-[16px] md:py-[8px]"
				data-name="Outline Button"
			>
				{@render followContent()}
			</div>
		{/if}
	</div>
{/if}
