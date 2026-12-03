<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { errorMessage, statusLabel } from '#lib/frontend/i18n/index.ts';
	import {
		getSubscription,
		setSubscriptionStatus,
		subscribeNewsletter,
		isUnauthorized
	} from '#lib/frontend/modules/account/index.ts';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import SiteHeader from '#lib/frontend/components/SiteHeader.svelte';
	import SiteFooter from '#lib/frontend/components/SiteFooter.svelte';
	import AccountSidebar from '#lib/frontend/components/AccountSidebar.svelte';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import { Input } from '#lib/frontend/components/ui/input/index.ts';
	import { Label } from '#lib/frontend/components/ui/label/index.ts';
	import { Spinner } from '#lib/frontend/components/ui/spinner/index.ts';

	import { formatDate } from '#frontend/modules/commerce/format.ts';
	import type { NewsletterSubscription } from '#frontend/modules/commerce/models.ts';

	const imgHeroImage = '/assets/newsletter-hero.svg';
	const imgRightIcon = '/assets/c6b74.svg';

	let subscription = $state<NewsletterSubscription | null>(null);
	let loading = $state(true);
	let loadError = $state('');
	let formError = $state('');
	let saving = $state(false);
	let email = $state('');

	function redirectToLogin(): void {
		const target = `${page.url.pathname}${page.url.search}`;
		void goto(`/login?redirectTo=${encodeURIComponent(target)}`, { replaceState: true });
	}

	function failureMessage(cause: unknown): string {
		if (isUnauthorized(cause)) {
			redirectToLogin();
			return '';
		}

		return errorMessage(cause, 'common_something_went_wrong');
	}

	async function loadSubscription(): Promise<void> {
		loading = true;
		loadError = '';

		try {
			subscription = await getSubscription();
		} catch (cause) {
			loadError = failureMessage(cause);
		} finally {
			loading = false;
		}
	}

	async function toggleStatus(): Promise<void> {
		if (!subscription) return;

		const nextStatus = subscription.status === 'subscribed' ? 'unsubscribed' : 'subscribed';
		saving = true;
		loadError = '';

		try {
			subscription = await setSubscriptionStatus(nextStatus);
		} catch (cause) {
			loadError = failureMessage(cause);
		} finally {
			saving = false;
		}
	}

	async function subscribe(event: SubmitEvent): Promise<void> {
		event.preventDefault();
		formError = '';

		const value = email.trim();
		if (!value) {
			formError = m.account_newsletter_email_required();
			return;
		}

		saving = true;

		try {
			await subscribeNewsletter(value);
			email = '';
			await loadSubscription();
		} catch (cause) {
			formError = failureMessage(cause);
		} finally {
			saving = false;
		}
	}

	onMount(() => {
		void loadSubscription();
	});
</script>

<div
	class="relative flex size-full flex-col content-stretch items-center bg-card"
	data-name="Shopix - Email Newsletter"
>
	<SiteHeader />
	<div
		class="relative flex w-full max-w-[1440px] shrink-0 flex-col content-stretch items-center justify-center bg-card py-9 sm:py-14"
		data-name="Email Newsletter"
	>
		<div
			class="relative flex w-full max-w-[1280px] min-w-0 shrink-0 flex-col content-stretch items-start gap-6 px-4 sm:px-8 lg:flex-row"
			data-name="Flex Horizontal"
		>
			<AccountSidebar />
			<div
				class="relative flex w-full min-w-0 flex-col content-stretch items-start gap-[14px] lg:flex-1"
				data-name="Flex Vertical"
			>
				<div
					class="relative flex w-full shrink-0 content-stretch items-center gap-[10px] overflow-clip rounded-[6px] bg-muted p-4 sm:p-6"
					data-name="Flex Horizontal"
				>
					<div
						class="relative flex w-full max-w-full min-w-0 shrink-0 flex-col content-stretch items-start gap-[16px] md:w-[536px]"
						data-name="Flex Vertical"
					>
						<div
							class="relative flex w-full max-w-[1280px] shrink-0 flex-col content-stretch items-start gap-[6px] [word-break:break-word]"
							data-name="block-heading"
						>
							<p
								class="relative w-[min-content] min-w-full shrink-0 font-['Geist:SemiBold'] text-[24px] leading-[32px] font-semibold text-foreground"
							>
								{m.account_newsletter_hero_title()}
							</p>
							<p
								class="relative w-[min-content] min-w-full shrink-0 font-['Geist:Regular'] text-[16px] leading-[24px] font-normal text-muted-foreground"
							>
								{m.account_newsletter_hero_description()}
							</p>
						</div>
						<a
							href="#newsletter-subscription"
							class="relative flex shrink-0 content-stretch items-center justify-center gap-[6px] overflow-clip rounded-[10px] bg-primary px-[16px] py-[8px]"
							data-name="Button"
						>
							<div
								class="relative flex shrink-0 flex-col justify-center font-['Geist:Medium'] text-[14px] leading-[0] font-medium [word-break:break-word] whitespace-nowrap text-primary-foreground"
							>
								<p class="leading-[20px]">{m.account_newsletter_get_updates()}</p>
							</div>
							<div class="relative size-[16px] shrink-0" data-name="Right-icon">
								<img
									loading="lazy"
									decoding="async"
									alt=""
									class="absolute inset-0 block size-full max-w-none"
									src={imgRightIcon}
								/>
							</div>
						</a>
					</div>
					<div
						class="absolute top-[7.41px] left-[634.81px] hidden h-[258.525px] w-[243.56px] items-center justify-center xl:flex"
					>
						<div class="flex-none rotate-[10.52deg]">
							<div class="relative h-[224.693px] w-[206.003px]" data-name="Hero Image">
								<img
									loading="lazy"
									decoding="async"
									alt=""
									class="pointer-events-none absolute inset-0 size-full max-w-none object-bottom"
									src={imgHeroImage}
								/>
							</div>
						</div>
					</div>
				</div>

				<div
					id="newsletter-subscription"
					class="relative flex w-full shrink-0 flex-col content-stretch items-start gap-[16px] overflow-clip rounded-[14px] bg-card py-[24px] shadow-[0px_0px_0px_1px_color-mix(in_oklab,var(--foreground)_10%,transparent)]"
					data-name="Card"
				>
					<div
						class="relative flex w-full shrink-0 flex-col content-stretch items-start gap-[14px] px-4 sm:px-6"
						data-name="card-body"
					>
						<p
							class="relative w-full shrink-0 font-['Geist:SemiBold'] text-[24px] leading-[32px] font-semibold [word-break:break-word] text-foreground"
						>
							{m.account_newsletter_title()}
						</p>

						{#if loadError}
							<p class="w-full text-[14px] leading-[20px] text-destructive">{loadError}</p>
						{/if}

						{#if loading}
							<div class="flex w-full items-center justify-center py-[16px]">
								<Spinner class="size-6" aria-label={m.account_newsletter_loading()} />
							</div>
						{:else if subscription}
							<div
								class="relative flex w-full shrink-0 flex-col content-stretch items-start gap-[8px]"
								data-name="Flex Vertical"
							>
								<div
									class="relative flex w-full shrink-0 flex-wrap content-start items-center justify-between gap-[12px]"
									data-name="Flex Horizontal"
								>
									<p
										class="relative font-['Geist:Medium'] text-[16px] leading-[24px] font-medium [word-break:break-word] text-foreground"
									>
										{subscription.email}
									</p>
									<div
										class="relative flex shrink-0 content-stretch items-center justify-center gap-[2px] rounded-[9999px] border border-solid border-border px-[6px] py-[2px]"
										data-name="Outline Badge"
									>
										<p
											class="relative flex shrink-0 flex-col justify-center text-center font-['Geist:Medium'] text-[12px] leading-[16px] font-medium whitespace-nowrap text-foreground capitalize"
										>
											{statusLabel('newsletter', subscription.status)}
										</p>
									</div>
								</div>
								<p class="font-['Geist:Regular'] text-[16px] leading-[24px] text-muted-foreground">
									{m.account_newsletter_member_since({ date: formatDate(subscription.createdAt) })}
								</p>
							</div>
							<Button
								type="button"
								variant={subscription.status === 'subscribed' ? 'outline' : 'default'}
								disabled={saving}
								onclick={toggleStatus}
							>
								{#if saving}
									<Spinner />
									{m.common_saving()}
								{:else}
									{subscription.status === 'subscribed'
										? m.account_newsletter_unsubscribe()
										: m.account_newsletter_subscribe()}
								{/if}
							</Button>
						{:else}
							<p class="font-['Geist:Regular'] text-[16px] leading-[24px] text-muted-foreground">
								{m.account_newsletter_not_subscribed()}
							</p>
							<form class="flex w-full flex-col items-start gap-[12px]" onsubmit={subscribe}>
								<div class="grid w-full max-w-[400px] gap-[6px]">
									<Label for="newsletter-email">{m.account_newsletter_email_label()}</Label>
									<Input
										class="max-md:h-11"
										id="newsletter-email"
										type="email"
										bind:value={email}
										placeholder="you@example.com"
										autocomplete="email"
										required
									/>
								</div>
								{#if formError}
									<p class="text-[14px] leading-[20px] text-destructive">{formError}</p>
								{/if}
								<Button type="submit" class="w-full max-md:h-11 md:w-auto" disabled={saving}>
									{#if saving}
										<Spinner />
										{m.account_newsletter_subscribing()}
									{:else}
										{m.account_newsletter_subscribe()}
									{/if}
								</Button>
							</form>
						{/if}
					</div>
				</div>
			</div>
		</div>
	</div>
	<SiteFooter />
</div>
