<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { Check, Dot, Info, Package, TriangleAlert, X } from '@lucide/svelte';
	import { Badge } from '#lib/frontend/components/ui/badge/index.ts';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import * as Card from '#lib/frontend/components/ui/card/index.ts';
	import { Skeleton } from '#lib/frontend/components/ui/skeleton/index.ts';
	import * as Table from '#lib/frontend/components/ui/table/index.ts';
	import { formatMoney } from '#lib/frontend/modules/commerce/format.ts';
	import { site } from '#lib/frontend/modules/commerce/site.svelte.ts';
	import { currentLocale } from '#lib/frontend/i18n/locale.ts';
	import { cn } from '#lib/frontend/utils.ts';
	import { localize, type HelpBlock, type Localized } from '#shared/help.ts';
	import HelpFaqList from './HelpFaqList.svelte';
	import HelpIcon from './HelpIcon.svelte';
	import HelpImage from './HelpImage.svelte';
	import InlineText from './InlineText.svelte';

	let { blocks }: { blocks: HelpBlock[] } = $props();

	const locale = currentLocale();

	function text(value: Localized): string {
		return localize(value, locale);
	}

	function isExternal(href: string): boolean {
		return href.startsWith('https:');
	}

	function costLabel(price: number): string {
		return price === 0 ? m.common_free() : formatMoney(price, site.currency);
	}
</script>

<div class="flex flex-col gap-6 md:gap-8">
	{#each blocks as block, index (index)}
		{#if block.type === 'heading'}
			<h2
				class="font-['Geist:Bold'] text-lg leading-tight text-foreground md:text-2xl md:leading-8"
			>
				{text(block.text)}
			</h2>
		{:else if block.type === 'paragraph'}
			<p class="text-[15px] leading-7 text-muted-foreground md:text-base md:leading-relaxed">
				<InlineText text={text(block.text)} />
			</p>
		{:else if block.type === 'list'}
			<ul class="flex flex-col gap-3">
				{#each block.items as item, itemIndex (itemIndex)}
					<li class="flex items-start gap-3 text-[15px] leading-6 text-foreground">
						{#if block.style === 'check'}
							<Check class="mt-1 size-4 shrink-0 text-success" aria-hidden="true" />
						{:else if block.style === 'cross'}
							<X class="mt-1 size-4 shrink-0 text-destructive" aria-hidden="true" />
						{:else}
							<Dot class="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
						{/if}
						<span class="min-w-0"><InlineText text={text(item)} /></span>
					</li>
				{/each}
			</ul>
		{:else if block.type === 'steps'}
			<ol class="flex flex-col gap-4">
				{#each block.items as item, itemIndex (itemIndex)}
					<li class="flex items-start gap-3">
						<span
							class="flex size-7 shrink-0 items-center justify-center rounded-full bg-foreground text-sm font-medium text-background"
							aria-hidden="true">{itemIndex + 1}</span
						>
						<div class="flex min-w-0 flex-col gap-1">
							<span class="font-medium text-foreground">{text(item.title)}</span>
							<p class="text-sm leading-6 text-muted-foreground">
								<InlineText text={text(item.description)} />
							</p>
						</div>
					</li>
				{/each}
			</ol>
		{:else if block.type === 'callout'}
			<div
				role="note"
				class={cn(
					'flex items-start gap-3 rounded-xl border p-4 text-sm leading-6 text-foreground',
					block.tone === 'warning' ? 'border-warning/40 bg-warning/10' : 'border-border bg-muted'
				)}
			>
				{#if block.tone === 'warning'}
					<TriangleAlert class="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
				{:else}
					<Info class="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
				{/if}
				<p class="min-w-0"><InlineText text={text(block.text)} /></p>
			</div>
		{:else if block.type === 'faq'}
			<Card.Root>
				<Card.Content class="p-0">
					<HelpFaqList
						items={block.items.map((item, itemIndex) => ({
							id: String(itemIndex),
							question: text(item.question),
							answer: text(item.answer)
						}))}
					/>
				</Card.Content>
			</Card.Root>
		{:else if block.type === 'cards'}
			<div class="grid gap-3 md:grid-cols-2 md:gap-4 lg:grid-cols-3">
				{#each block.items as item, itemIndex (itemIndex)}
					<Card.Root class="h-full">
						<Card.Content class="flex flex-col gap-2 p-4">
							<span class="flex size-10 items-center justify-center rounded-full bg-muted">
								<HelpIcon name={item.icon} class="size-5 text-foreground" />
							</span>
							<h3 class="pt-1 font-medium text-foreground">{text(item.title)}</h3>
							<p class="text-sm leading-6 text-muted-foreground">
								<InlineText text={text(item.body)} />
							</p>
						</Card.Content>
					</Card.Root>
				{/each}
			</div>
		{:else if block.type === 'shippingRates'}
			<Card.Root class="max-md:bg-transparent max-md:py-0 max-md:ring-0">
				<Card.Content class="pt-4 max-md:px-0 max-md:pt-0">
					{#if site.loading && !site.settings}
						<div class="flex flex-col gap-3 py-2" aria-busy="true" aria-live="polite">
							<Skeleton class="h-5 w-2/5" />
							<Skeleton class="h-10 w-full" />
							<Skeleton class="h-10 w-full" />
							<Skeleton class="h-10 w-3/4" />
						</div>
					{:else if site.shipping.length === 0}
						<div class="flex flex-col items-center gap-2 py-10 text-center">
							<Package class="size-8 text-muted-foreground" aria-hidden="true" />
							<p class="text-base font-medium text-foreground">
								{m.storefront_shipping_none_title()}
							</p>
							<p class="text-sm text-muted-foreground">{m.storefront_shipping_none_desc()}</p>
						</div>
					{:else}
						<div class="hidden md:block">
							<Table.Root>
								<Table.Header>
									<Table.Row>
										<Table.Head>{m.storefront_shipping_col_method()}</Table.Head>
										<Table.Head>{m.storefront_shipping_col_time()}</Table.Head>
										<Table.Head class="text-right">{m.storefront_shipping_col_cost()}</Table.Head>
									</Table.Row>
								</Table.Header>
								<Table.Body>
									{#each site.shipping as option (option.id)}
										<Table.Row>
											<Table.Cell class="py-3 whitespace-normal">
												<div class="flex flex-col gap-1">
													<span class="font-medium text-foreground">{option.label}</span>
													{#if option.description}
														<span class="text-xs text-muted-foreground">{option.description}</span>
													{/if}
												</div>
											</Table.Cell>
											<Table.Cell class="py-3 whitespace-normal">
												{m.storefront_shipping_days({ min: option.minDays, max: option.maxDays })}
											</Table.Cell>
											<Table.Cell class="py-3 text-right">
												{#if option.price === 0}
													<Badge variant="secondary">{m.common_free()}</Badge>
												{:else}
													<span class="font-medium text-foreground">
														{costLabel(option.price)}
													</span>
												{/if}
											</Table.Cell>
										</Table.Row>
									{/each}
								</Table.Body>
							</Table.Root>
						</div>

						<div class="flex flex-col gap-2 md:hidden">
							{#each site.shipping as option (option.id)}
								<div class="rounded-xl border border-border bg-card p-4">
									<div class="flex items-start justify-between gap-3">
										<span class="font-medium text-foreground">{option.label}</span>
										{#if option.price === 0}
											<Badge variant="secondary">{m.common_free()}</Badge>
										{:else}
											<span class="shrink-0 font-medium text-foreground">
												{costLabel(option.price)}
											</span>
										{/if}
									</div>
									{#if option.description}
										<p class="mt-1 text-xs text-muted-foreground">{option.description}</p>
									{/if}
									<div class="mt-3 flex items-center justify-between text-sm">
										<span class="text-muted-foreground">{m.storefront_shipping_col_time()}</span>
										<span class="font-medium text-foreground">
											{m.storefront_shipping_days({ min: option.minDays, max: option.maxDays })}
										</span>
									</div>
								</div>
							{/each}
						</div>
					{/if}
				</Card.Content>
			</Card.Root>
		{:else if block.type === 'cta'}
			<Card.Root class="bg-muted max-md:gap-0 max-md:py-0">
				<Card.Content
					class="flex flex-col items-start gap-3 py-5 text-left md:items-center md:gap-4 md:py-10 md:text-center"
				>
					<h2
						class="font-['Geist:Bold'] text-lg leading-tight text-foreground md:text-2xl md:leading-8"
					>
						{text(block.title)}
					</h2>
					<p class="text-sm leading-6 text-muted-foreground md:max-w-xl md:text-base">
						<InlineText text={text(block.body)} />
					</p>
					<div
						class="flex w-full flex-col gap-2 md:w-auto md:flex-row md:flex-wrap md:items-center md:justify-center md:gap-3"
					>
						<Button
							href={block.primary.href}
							target={isExternal(block.primary.href) ? '_blank' : undefined}
							rel={isExternal(block.primary.href) ? 'noopener noreferrer nofollow' : undefined}
							class="h-11 w-full md:h-8 md:w-auto">{text(block.primary.label)}</Button
						>
						{#if block.secondary}
							<Button
								variant="outline"
								href={block.secondary.href}
								target={isExternal(block.secondary.href) ? '_blank' : undefined}
								rel={isExternal(block.secondary.href) ? 'noopener noreferrer nofollow' : undefined}
								class="h-11 w-full md:h-8 md:w-auto">{text(block.secondary.label)}</Button
							>
						{/if}
					</div>
				</Card.Content>
			</Card.Root>
		{:else if block.type === 'image'}
			<HelpImage url={block.url} alt={block.alt} caption={block.caption} />
		{/if}
	{/each}
</div>
