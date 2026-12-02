<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { ChevronDown, Package } from '@lucide/svelte';
	import { onMount } from 'svelte';
	import SiteFooter from '#lib/frontend/components/SiteFooter.svelte';
	import SiteHeader from '#lib/frontend/components/SiteHeader.svelte';
	import * as Breadcrumb from '#lib/frontend/components/ui/breadcrumb/index.ts';
	import { Badge } from '#lib/frontend/components/ui/badge/index.ts';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import * as Card from '#lib/frontend/components/ui/card/index.ts';
	import * as Collapsible from '#lib/frontend/components/ui/collapsible/index.ts';
	import { Skeleton } from '#lib/frontend/components/ui/skeleton/index.ts';
	import * as Table from '#lib/frontend/components/ui/table/index.ts';
	import { formatMoney } from '#lib/frontend/modules/commerce/format.ts';
	import { site } from '#lib/frontend/modules/commerce/site.svelte.ts';

	const faqs = [
		{
			id: 'processing',
			question: m.storefront_shipping_faq_processing_q(),
			answer: m.storefront_shipping_faq_processing_a()
		},
		{
			id: 'free-shipping',
			question: m.storefront_shipping_faq_free_q(),
			answer: m.storefront_shipping_faq_free_a()
		},
		{
			id: 'express',
			question: m.storefront_shipping_faq_express_q(),
			answer: m.storefront_shipping_faq_express_a()
		},
		{
			id: 'international',
			question: m.storefront_shipping_faq_international_q(),
			answer: m.storefront_shipping_faq_international_a()
		},
		{
			id: 'delayed',
			question: m.storefront_shipping_faq_delayed_q(),
			answer: m.storefront_shipping_faq_delayed_a()
		},
		{
			id: 'address',
			question: m.storefront_shipping_faq_address_q(),
			answer: m.storefront_shipping_faq_address_a()
		},
		{
			id: 'tracking',
			question: m.storefront_shipping_faq_tracking_q(),
			answer: m.storefront_shipping_faq_tracking_a()
		},
		{
			id: 'damaged',
			question: m.storefront_shipping_faq_damaged_q(),
			answer: m.storefront_shipping_faq_damaged_a()
		}
	];

	function costLabel(price: number): string {
		return price === 0 ? m.common_free() : formatMoney(price, site.currency);
	}

	onMount(() => {
		void site.ensure();
	});
</script>

<div class="flex min-h-screen w-full flex-col bg-background">
	<SiteHeader />
	<main class="flex-1">
		<div class="mx-auto w-full max-w-[1280px] px-4 pt-4 pb-10 md:px-8 md:pt-8 md:pb-16">
			<Breadcrumb.Root>
				<Breadcrumb.List>
					<Breadcrumb.Item>
						<Breadcrumb.Link href="/">{m.common_home()}</Breadcrumb.Link>
					</Breadcrumb.Item>
					<Breadcrumb.Separator />
					<Breadcrumb.Item>
						<Breadcrumb.Link href="/help">{m.storefront_pp_breadcrumb_help()}</Breadcrumb.Link>
					</Breadcrumb.Item>
					<Breadcrumb.Separator />
					<Breadcrumb.Item>
						<Breadcrumb.Page>{m.common_shipping()}</Breadcrumb.Page>
					</Breadcrumb.Item>
				</Breadcrumb.List>
			</Breadcrumb.Root>

			<section
				class="mt-4 flex flex-col gap-4 rounded-xl border border-border bg-muted p-5 md:mt-6 md:flex-row md:items-center md:justify-between md:gap-6 md:rounded-2xl md:p-10"
			>
				<div class="flex max-w-2xl flex-col gap-3">
					<h1
						class="text-2xl leading-tight font-bold tracking-tight text-foreground md:text-4xl md:leading-10"
					>
						{m.storefront_shipping_title()}
					</h1>
					<p class="text-sm leading-6 text-muted-foreground md:text-base md:leading-relaxed">
						{m.storefront_shipping_intro()}
					</p>
				</div>
				<div class="flex w-full shrink-0 md:w-auto">
					<Button class="h-11 w-full md:h-9 md:w-auto" href="/account/order-tracking" size="lg">
						<Package />
						{m.storefront_shipping_track_order()}
					</Button>
				</div>
			</section>

			<section class="mt-8 md:mt-12" aria-labelledby="delivery-options-heading">
				<div class="mb-3 flex flex-col gap-1 md:mb-4">
					<h2
						id="delivery-options-heading"
						class="text-lg leading-tight font-bold text-foreground md:text-2xl md:leading-8 md:font-semibold"
					>
						{m.storefront_shipping_options_title()}
					</h2>
					<p class="text-sm text-muted-foreground">
						{m.storefront_shipping_options_desc()}
					</p>
				</div>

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
								<Package class="size-8 text-muted-foreground" />
								<p class="text-base font-medium text-foreground">
									{m.storefront_shipping_none_title()}
								</p>
								<p class="text-sm text-muted-foreground">
									{m.storefront_shipping_none_desc()}
								</p>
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
															<span class="text-xs text-muted-foreground">{option.description}</span
															>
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
			</section>

			<section class="mt-8 md:mt-12" aria-labelledby="shipping-faq-heading">
				<div class="mb-3 flex flex-col gap-1 md:mb-4">
					<h2
						id="shipping-faq-heading"
						class="text-lg leading-tight font-bold text-foreground md:text-2xl md:leading-8 md:font-semibold"
					>
						{m.storefront_shipping_faq_title()}
					</h2>
					<p class="text-sm text-muted-foreground">
						{m.storefront_shipping_faq_desc()}
					</p>
				</div>

				<Card.Root>
					<Card.Content class="p-0">
						<div class="divide-y divide-border">
							{#each faqs as faq (faq.id)}
								<Collapsible.Root class="group/collapsible">
									<Collapsible.Trigger
										class="group/trigger flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-foreground focus-visible:outline-none md:px-6 md:py-4"
									>
										<span class="text-[15px] font-medium text-foreground md:text-base">
											{faq.question}
										</span>
										<ChevronDown
											class="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-data-[state=open]/trigger:rotate-180"
										/>
									</Collapsible.Trigger>
									<Collapsible.Content>
										<p
											class="px-4 pb-4 text-sm leading-6 text-muted-foreground md:px-6 md:leading-relaxed"
										>
											{faq.answer}
										</p>
									</Collapsible.Content>
								</Collapsible.Root>
							{/each}
						</div>
					</Card.Content>
				</Card.Root>
			</section>

			<section class="mt-8 md:mt-12" aria-labelledby="shipping-help-heading">
				<Card.Root>
					<Card.Content
						class="flex flex-col gap-3 py-5 md:flex-row md:items-center md:justify-between md:gap-4 md:py-8"
					>
						<div class="flex flex-col gap-1">
							<h2
								id="shipping-help-heading"
								class="text-lg font-bold text-foreground md:text-xl md:font-semibold"
							>
								{m.storefront_shipping_help_title()}
							</h2>
							<p class="text-sm text-muted-foreground">
								{m.storefront_shipping_help_desc()}
							</p>
						</div>
						<div class="flex flex-col gap-2 md:flex-row md:gap-3">
							<Button class="h-11 w-full md:h-8 md:w-auto" href="/help" variant="outline"
								>{m.storefront_shipping_back_help()}</Button
							>
							<Button class="h-11 w-full md:h-8 md:w-auto" href="/account/support-tickets"
								>{m.storefront_pp_contact_support()}</Button
							>
						</div>
					</Card.Content>
				</Card.Root>
			</section>
		</div>
	</main>
	<SiteFooter />
</div>
