<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { ChevronRight, LifeBuoy, Mail, MessageCircle, Phone, Search } from '@lucide/svelte';
	import { site } from '#lib/frontend/modules/commerce/site.svelte.ts';
	import { currentLocale } from '#lib/frontend/i18n/locale.ts';
	import { Badge } from '#lib/frontend/components/ui/badge/index.ts';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import * as Card from '#lib/frontend/components/ui/card/index.ts';
	import { Input } from '#lib/frontend/components/ui/input/index.ts';
	import * as Tabs from '#lib/frontend/components/ui/tabs/index.ts';
	import { localize, isEmptyHelp, type HelpContent, type HelpLink } from '#shared/help.ts';
	import HelpArticleCard from './HelpArticleCard.svelte';
	import HelpFaqList from './HelpFaqList.svelte';
	import HelpTopicCard from './HelpTopicCard.svelte';

	let { content }: { content: HelpContent } = $props();

	const locale = currentLocale();
	const home = $derived(content.home);
	const empty = $derived(isEmptyHelp(content));
	const categories = $derived(home.faqCategories);

	let query = $state('');
	let activeCategory = $state('');

	const needle = $derived(query.trim().toLowerCase());
	const searching = $derived(needle !== '');
	const selectedCategory = $derived(
		categories.some((category) => category.id === activeCategory)
			? activeCategory
			: (categories[0]?.id ?? '')
	);

	function matches(...values: string[]): boolean {
		return values.some((value) => value.toLowerCase().includes(needle));
	}

	const hero = $derived({
		badge: localize(home.hero.badge, locale) || m.storefront_help_badge(),
		title: localize(home.hero.title, locale) || m.storefront_help_title(),
		subtitle: localize(home.hero.subtitle, locale) || m.storefront_help_subtitle(),
		placeholder: localize(home.hero.searchPlaceholder, locale) || m.storefront_help_search()
	});

	const topics = $derived(
		home.topics.filter(
			(topic) =>
				!searching || matches(localize(topic.title, locale), localize(topic.description, locale))
		)
	);

	const faqs = $derived(
		home.faqs
			.filter((faq) =>
				searching
					? matches(localize(faq.question, locale), localize(faq.answer, locale))
					: faq.categoryId === selectedCategory
			)
			.map((faq) => ({
				id: faq.id,
				question: localize(faq.question, locale),
				answer: localize(faq.answer, locale)
			}))
	);

	const articles = $derived(
		content.articles.filter(
			(article) =>
				article.published &&
				(!searching || matches(localize(article.title, locale), localize(article.summary, locale)))
		)
	);

	const nothingFound = $derived(
		searching && topics.length === 0 && faqs.length === 0 && articles.length === 0
	);

	const contact = $derived(home.contact);
	const contactTitle = $derived(localize(contact.title, locale) || m.storefront_help_still_need());
	const contactBody = $derived(
		localize(contact.body, locale) || m.storefront_help_still_need_desc()
	);

	/** With no content yet, every contact channel the store has is offered. */
	const showWhatsapp = $derived(empty || contact.showWhatsapp);
	const showEmail = $derived(empty || contact.showEmail);
	const showPhone = $derived(empty || contact.showPhone);
	const whatsappDigits = $derived(site.contact.phone.replace(/\D/g, ''));

	// Until the superadmin fills the call-to-action labels (or with no content at all), the support
	// and order-tracking pages are offered under the translated chrome labels.
	const noLabel = { id: '', en: '' };
	const defaultPrimary: HelpLink = { label: noLabel, href: '/account/support-tickets' };
	const defaultSecondary: HelpLink = { label: noLabel, href: '/account/order-tracking' };

	function ctaLabel(link: HelpLink, fallback: string): string {
		return localize(link.label, locale) || fallback;
	}

	const primaryCta = $derived(
		localize(contact.primaryCta.label, locale) ? contact.primaryCta : defaultPrimary
	);
	const secondaryCta = $derived(
		localize(contact.secondaryCta.label, locale) ? contact.secondaryCta : defaultSecondary
	);

	function isExternal(href: string): boolean {
		return href.startsWith('https:');
	}
</script>

{#if !empty}
	<section class="mx-auto max-w-[1280px] px-4 pt-6 pb-4 text-center md:px-8 md:py-16">
		<div class="mx-auto flex max-w-2xl flex-col items-center gap-3 md:gap-4">
			<Badge variant="secondary">{hero.badge}</Badge>
			<h1 class="font-['Geist:Bold'] text-2xl leading-tight text-foreground md:text-4xl">
				{hero.title}
			</h1>
			<p class="font-['Geist:Regular'] text-sm text-muted-foreground md:text-lg">
				{hero.subtitle}
			</p>
			<div class="relative mt-1 w-full max-w-xl md:mt-2">
				<Search
					class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
					aria-hidden="true"
				/>
				<Input
					bind:value={query}
					type="search"
					placeholder={hero.placeholder}
					aria-label={m.storefront_help_search_label()}
					class="h-11 pl-9"
				/>
			</div>
		</div>
	</section>
{:else}
	<section class="mx-auto max-w-[1280px] px-4 pt-6 pb-4 text-center md:px-8 md:py-12">
		<div class="mx-auto flex max-w-2xl flex-col items-center gap-3 md:gap-4">
			<h1 class="font-['Geist:Bold'] text-2xl leading-tight text-foreground md:text-4xl">
				{m.storefront_help_title()}
			</h1>
			<p class="font-['Geist:Bold'] text-lg text-foreground">{m.storefront_help_empty_title()}</p>
			<p class="font-['Geist:Regular'] text-sm text-muted-foreground md:text-base">
				{localize(home.emptyState, locale) || m.storefront_help_empty_body()}
			</p>
		</div>
	</section>
{/if}

{#if topics.length > 0}
	<section
		class="mx-auto max-w-[1280px] px-4 pb-6 md:px-8 md:pb-10"
		aria-labelledby="topics-heading"
	>
		<h2
			id="topics-heading"
			class="mb-3 font-['Geist:Bold'] text-lg leading-tight text-foreground md:mb-6 md:text-2xl md:leading-8"
		>
			{m.storefront_help_browse_topics()}
		</h2>
		<ul
			class="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card md:hidden"
		>
			{#each topics as topic (topic.id)}
				<li><HelpTopicCard {topic} variant="row" /></li>
			{/each}
		</ul>
		<ul class="hidden gap-4 md:grid md:grid-cols-2 lg:grid-cols-3">
			{#each topics as topic (topic.id)}
				<li><HelpTopicCard {topic} variant="card" /></li>
			{/each}
		</ul>
	</section>
{:else if searching}
	<section class="mx-auto max-w-[1280px] px-4 pb-6 md:px-8 md:pb-10" aria-live="polite">
		<p class="text-sm text-muted-foreground">{m.storefront_help_no_topics()}</p>
	</section>
{/if}

{#if categories.length > 0 || faqs.length > 0}
	<section class="border-t border-border" aria-labelledby="faq-heading">
		<div class="mx-auto max-w-[1280px] px-4 py-6 md:px-8 md:py-12">
			<div class="mx-auto max-w-3xl">
				<h2
					id="faq-heading"
					class="font-['Geist:Bold'] text-lg leading-tight text-foreground md:text-2xl md:leading-8"
				>
					{m.storefront_help_faq_title()}
				</h2>

				{#if !searching && categories.length > 0}
					<Tabs.Root
						value={selectedCategory}
						onValueChange={(value) => (activeCategory = value)}
						class="mt-3 md:mt-5"
					>
						<Tabs.List
							class="max-w-full [scrollbar-width:none] justify-start overflow-x-auto [&::-webkit-scrollbar]:hidden"
						>
							{#each categories as category (category.id)}
								<Tabs.Trigger value={category.id} class="min-h-11 flex-none px-3 md:min-h-8"
									>{localize(category.label, locale)}</Tabs.Trigger
								>
							{/each}
						</Tabs.List>
					</Tabs.Root>
				{/if}

				<div class="mt-3 md:mt-5">
					{#if faqs.length > 0}
						<Card.Root>
							<Card.Content class="p-0">
								<HelpFaqList items={faqs} />
							</Card.Content>
						</Card.Root>
					{:else}
						<Card.Root class="bg-muted">
							<Card.Content class="py-8 text-center">
								<p class="font-['Geist:Regular'] text-sm text-muted-foreground">
									{m.storefront_help_no_faqs()}
								</p>
							</Card.Content>
						</Card.Root>
					{/if}
				</div>
			</div>
		</div>
	</section>
{/if}

{#if articles.length > 0}
	<section
		class="mx-auto max-w-[1280px] px-4 pb-6 md:px-8 md:pb-12"
		aria-labelledby="popular-heading"
	>
		<h2
			id="popular-heading"
			class="mb-3 font-['Geist:Bold'] text-lg leading-tight text-foreground md:mb-6 md:text-2xl md:leading-8"
		>
			{m.storefront_help_popular()}
		</h2>
		<ul class="grid gap-3 md:grid-cols-2 md:gap-4 lg:grid-cols-3">
			{#each articles as article (article.id)}
				<li><HelpArticleCard {article} /></li>
			{/each}
		</ul>
	</section>
{/if}

{#if nothingFound}
	<section class="mx-auto max-w-[1280px] px-4 pb-6 md:px-8" aria-live="polite">
		<Card.Root class="bg-muted">
			<Card.Content class="py-8 text-center">
				<p class="font-['Geist:Regular'] text-sm text-muted-foreground">
					{m.storefront_help_no_results()}
				</p>
			</Card.Content>
		</Card.Root>
	</section>
{/if}

<section
	class="mx-auto max-w-[1280px] px-4 pb-8 md:px-8 md:pb-20"
	aria-labelledby="contact-heading"
>
	<Card.Root class="bg-muted max-md:gap-0 max-md:py-0">
		<Card.Content
			class="flex flex-col items-start gap-3 py-5 text-left md:items-center md:gap-4 md:py-12 md:text-center"
		>
			<LifeBuoy class="size-6 text-foreground md:size-8" aria-hidden="true" />
			<h2
				id="contact-heading"
				class="font-['Geist:Bold'] text-lg leading-tight text-foreground md:text-2xl md:leading-8"
			>
				{contactTitle}
			</h2>
			<p class="font-['Geist:Regular'] text-sm text-muted-foreground md:max-w-xl md:text-base">
				{contactBody}
			</p>

			{#if (showWhatsapp && whatsappDigits) || (showEmail && site.contact.email) || (showPhone && site.contact.phone)}
				<ul class="flex w-full flex-col gap-2 md:w-auto md:flex-row md:flex-wrap md:justify-center">
					{#if showWhatsapp && whatsappDigits}
						<li>
							<a
								href={`https://wa.me/${whatsappDigits}`}
								target="_blank"
								rel="noopener noreferrer nofollow"
								class="flex min-h-11 items-center gap-3 rounded-lg border border-border bg-background px-4 py-2 text-sm text-foreground transition-colors hover:bg-muted"
							>
								<MessageCircle class="size-4 shrink-0" aria-hidden="true" />
								<span class="font-medium">{m.storefront_help_contact_whatsapp()}</span>
								<span class="text-muted-foreground">{site.contact.phone}</span>
								<ChevronRight class="ml-auto size-4 text-muted-foreground" aria-hidden="true" />
							</a>
						</li>
					{/if}
					{#if showEmail && site.contact.email}
						<li>
							<a
								href={`mailto:${site.contact.email}`}
								class="flex min-h-11 items-center gap-3 rounded-lg border border-border bg-background px-4 py-2 text-sm text-foreground transition-colors hover:bg-muted"
							>
								<Mail class="size-4 shrink-0" aria-hidden="true" />
								<span class="font-medium">{m.storefront_help_contact_email()}</span>
								<span class="text-muted-foreground">{site.contact.email}</span>
								<ChevronRight class="ml-auto size-4 text-muted-foreground" aria-hidden="true" />
							</a>
						</li>
					{/if}
					{#if showPhone && site.contact.phone}
						<li>
							<a
								href={`tel:${site.contact.phone}`}
								class="flex min-h-11 items-center gap-3 rounded-lg border border-border bg-background px-4 py-2 text-sm text-foreground transition-colors hover:bg-muted"
							>
								<Phone class="size-4 shrink-0" aria-hidden="true" />
								<span class="font-medium">{m.storefront_help_contact_phone()}</span>
								<span class="text-muted-foreground">{site.contact.phone}</span>
								<ChevronRight class="ml-auto size-4 text-muted-foreground" aria-hidden="true" />
							</a>
						</li>
					{/if}
				</ul>
			{/if}

			<div
				class="flex w-full flex-col gap-2 md:w-auto md:flex-row md:flex-wrap md:items-center md:justify-center md:gap-3"
			>
				<Button
					href={primaryCta.href}
					target={isExternal(primaryCta.href) ? '_blank' : undefined}
					rel={isExternal(primaryCta.href) ? 'noopener noreferrer nofollow' : undefined}
					class="h-11 w-full md:h-8 md:w-auto"
					>{ctaLabel(primaryCta, m.storefront_help_contact_support())}</Button
				>
				<Button
					variant="outline"
					href={secondaryCta.href}
					target={isExternal(secondaryCta.href) ? '_blank' : undefined}
					rel={isExternal(secondaryCta.href) ? 'noopener noreferrer nofollow' : undefined}
					class="h-11 w-full md:h-8 md:w-auto"
					>{ctaLabel(secondaryCta, m.storefront_help_track_order())}</Button
				>
			</div>
		</Card.Content>
	</Card.Root>
</section>
