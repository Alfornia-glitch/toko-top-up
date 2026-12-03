<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { errorMessage } from '#lib/frontend/i18n/index.ts';
	import {
		listOrders,
		getOrder,
		createReturn,
		isUnauthorized,
		type ReturnItemForm
	} from '#lib/frontend/modules/account/index.ts';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import AccountSidebar from '#lib/frontend/components/AccountSidebar.svelte';
	import SiteFooter from '#lib/frontend/components/SiteFooter.svelte';
	import SiteHeader from '#lib/frontend/components/SiteHeader.svelte';
	import { Badge } from '#lib/frontend/components/ui/badge/index.ts';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import { Label } from '#lib/frontend/components/ui/label/index.ts';
	import * as RadioGroup from '#lib/frontend/components/ui/radio-group/index.ts';
	import * as Select from '#lib/frontend/components/ui/select/index.ts';
	import { Spinner } from '#lib/frontend/components/ui/spinner/index.ts';
	import { Textarea } from '#lib/frontend/components/ui/textarea/index.ts';
	import {
		ORDER_STATUS_LABELS,
		RETURN_STATUS_LABELS,
		statusLabel
	} from '#lib/frontend/content/status.ts';
	import { formatDate, formatMoney } from '#lib/frontend/modules/commerce/format.ts';

	import type {
		OrderDetail,
		OrderSummary,
		ReturnDetail
	} from '#lib/frontend/modules/commerce/models.ts';

	const reasonOptions = $derived([
		m.account_shared_reason_wrong_size(),
		m.account_shared_reason_defective(),
		m.account_shared_reason_wrong_item(),
		m.account_shared_reason_dislike(),
		m.account_shared_reason_other()
	]);

	const resolutionOptions = $derived([
		{ value: 'none', label: m.account_shared_resolution_none() },
		{ value: 'original_payment', label: m.account_shared_resolution_original_payment() },
		{ value: 'gift_card', label: m.account_shared_resolution_gift_card() },
		{ value: 'card', label: m.account_shared_resolution_card() }
	]);

	let orders = $state<OrderSummary[]>([]);
	let selectedOrder = $state<OrderDetail | null>(null);
	let selectedOrderNumber = $state('');
	let created = $state<ReturnDetail | null>(null);
	let loading = $state(true);
	let orderLoading = $state(false);
	let submitting = $state(false);
	let error = $state('');
	let formError = $state('');
	let form = $state<ReturnItemForm>({
		orderItemId: '',
		reason: '',
		note: '',
		resolution: 'none'
	});

	function redirectToLogin() {
		const target = `${page.url.pathname}${page.url.search}`;
		void goto(`/login?redirectTo=${encodeURIComponent(target)}`, { replaceState: true });
	}

	function redirectIfUnauthorized(cause: unknown): boolean {
		if (isUnauthorized(cause)) {
			redirectToLogin();
			return true;
		}

		return false;
	}

	async function selectOrder(value: string) {
		selectedOrderNumber = value;
		selectedOrder = null;
		form.orderItemId = '';
		formError = '';

		if (!value) return;

		orderLoading = true;

		try {
			selectedOrder = await getOrder(value);

			if (selectedOrder.items.length > 0) {
				form.orderItemId = selectedOrder.items[0].id;
			}
		} catch (cause) {
			if (!redirectIfUnauthorized(cause)) {
				formError = errorMessage(cause, 'account_shared_load_order_items_failed');
			}
		} finally {
			orderLoading = false;
		}
	}

	async function initialize() {
		loading = true;
		error = '';

		try {
			orders = (await listOrders(1, 50)).data;

			if (orders.length > 0) await selectOrder(orders[0].orderNumber);
		} catch (cause) {
			if (!redirectIfUnauthorized(cause)) {
				error = errorMessage(cause, 'account_shared_load_orders_failed');
			}
		} finally {
			loading = false;
		}
	}

	async function submitReturn(event: SubmitEvent) {
		event.preventDefault();
		formError = '';

		if (!form.orderItemId) {
			formError = m.account_return_item_select_item();
			return;
		}

		if (!form.reason.trim()) {
			formError = m.account_return_item_reason_required();
			return;
		}

		submitting = true;

		try {
			created = await createReturn({
				orderItemId: form.orderItemId,
				type: 'return',
				reason: form.reason.trim(),
				note: form.note.trim() || null,
				resolution: form.resolution === 'none' ? null : form.resolution
			});
		} catch (cause) {
			if (!redirectIfUnauthorized(cause)) {
				formError = errorMessage(cause, 'account_return_item_submit_failed');
			}
		} finally {
			submitting = false;
		}
	}

	function startAnother() {
		created = null;
		form = { orderItemId: '', reason: '', note: '', resolution: 'none' };
		if (selectedOrder && selectedOrder.items.length > 0) {
			form.orderItemId = selectedOrder.items[0].id;
		}
	}

	onMount(() => {
		void initialize();
	});
</script>

<div
	class="relative flex size-full flex-col content-stretch items-center bg-card"
	data-name="Shopix - Return"
>
	<SiteHeader />
	<div
		class="relative flex w-full max-w-[1440px] shrink-0 flex-col content-stretch items-center justify-center bg-card py-9 sm:py-14"
		data-name="Product details"
	>
		<div
			class="relative flex w-full max-w-[1280px] min-w-0 shrink-0 flex-col content-stretch items-start gap-6 px-4 sm:px-8 lg:flex-row"
			data-name="Flex Horizontal"
		>
			<AccountSidebar />

			<div
				class="relative flex w-full min-w-0 flex-col content-stretch items-start gap-[24px] lg:min-w-px lg:flex-[1_0_0]"
				data-name="Flex Vertical"
			>
				{#if loading}
					<div
						class="relative flex w-full items-center justify-center gap-3 rounded-[14px] bg-card px-4 py-10 shadow-[0px_0px_0px_1px_color-mix(in_oklab,var(--foreground)_10%,transparent)] sm:px-6 sm:py-16"
						data-name="Card"
					>
						<Spinner class="size-5" aria-label={m.account_shared_loading_orders()} />
						<p class="font-['Geist:Regular'] text-[16px] leading-[24px] text-muted-foreground">
							{m.account_shared_loading_orders()}
						</p>
					</div>
				{:else if error}
					<div
						class="relative flex w-full rounded-[14px] border border-destructive/30 bg-destructive/10 px-4 py-[16px] text-destructive sm:px-6"
						data-name="Card"
						role="alert"
					>
						{error}
					</div>
				{:else if orders.length === 0}
					<div
						class="relative flex w-full flex-col items-start gap-[12px] rounded-[14px] bg-card px-4 py-6 shadow-[0px_0px_0px_1px_color-mix(in_oklab,var(--foreground)_10%,transparent)] sm:px-6 sm:py-8"
						data-name="Card"
					>
						<p
							class="font-['Geist:SemiBold'] text-[20px] leading-[28px] font-semibold text-foreground"
						>
							{m.account_shared_no_orders_yet()}
						</p>
						<p class="font-['Geist:Regular'] text-[16px] leading-[24px] text-muted-foreground">
							{m.account_return_item_need_order()}
						</p>
						<a
							href="/products"
							class="rounded-[8px] bg-primary px-[16px] py-[10px] font-['Geist:Medium'] text-[14px] leading-[20px] font-medium text-primary-foreground"
						>
							{m.common_browse_products()}
						</a>
					</div>
				{:else if created}
					<div
						class="relative flex w-full shrink-0 flex-col content-stretch items-start gap-[16px] overflow-clip rounded-[14px] bg-card py-[24px] shadow-[0px_0px_0px_1px_color-mix(in_oklab,var(--foreground)_10%,transparent)]"
						data-name="Card"
					>
						<div
							class="relative flex w-full shrink-0 flex-col content-stretch items-start gap-[12px] px-4 sm:px-6"
							data-name="card-body"
						>
							<p
								class="relative w-full shrink-0 font-['Geist:SemiBold'] text-[20px] leading-[28px] font-semibold [word-break:break-word] text-foreground"
							>
								{m.account_return_item_requested()}
							</p>
							<div class="flex w-full flex-wrap items-center gap-[8px]">
								<Badge variant="outline">
									{statusLabel(RETURN_STATUS_LABELS, created.status)}
								</Badge>
								<p class="font-['Geist:Regular'] text-[16px] leading-[24px] text-muted-foreground">
									{m.account_shared_order_number({ orderNumber: created.orderNumber })}
								</p>
							</div>
							<div class="flex w-full flex-col gap-[4px]">
								<p
									class="font-['Geist:Medium'] text-[18px] leading-[28px] font-medium text-foreground"
								>
									{created.productName}
								</p>
								<p class="font-['Geist:Regular'] text-[14px] leading-[20px] text-muted-foreground">
									{m.account_shared_sku({ sku: created.sku })}
								</p>
								<p class="font-['Geist:Regular'] text-[14px] leading-[20px] text-muted-foreground">
									{created.reason}
								</p>
							</div>
							<p class="font-['Geist:Regular'] text-[14px] leading-[20px] text-muted-foreground">
								{m.account_return_item_approval_notice()}
							</p>
							<div class="flex flex-wrap items-center gap-[12px]">
								<Button href="/account/returns-refunds" data-name="Solid Button">
									{m.account_shared_view_returns_refunds()}
								</Button>
								<Button variant="outline" onclick={startAnother}
									>{m.account_shared_request_another()}</Button
								>
							</div>
						</div>
					</div>
				{:else}
					<form class="flex w-full flex-col gap-[24px]" onsubmit={submitReturn}>
						<div
							class="relative isolate flex w-full shrink-0 content-stretch items-start"
							data-name="Advance Tabs"
						>
							<div
								class="relative z-[1] flex min-w-px flex-[1_0_0] content-stretch items-center gap-[4px]"
								data-name="Items"
							>
								<a
									href="/account/exchange"
									class="relative flex h-10 min-w-px flex-[1_0_0] content-stretch items-center justify-center gap-[4px] px-[10px] pt-[6px] pb-[8px] lg:h-[34px]"
									data-name="Tab item"
								>
									<p
										class="relative shrink-0 font-['Geist:Medium'] text-[14px] leading-[20px] font-medium [word-break:break-word] whitespace-nowrap text-foreground opacity-60"
									>
										{m.account_shared_tab_exchange()}
									</p>
								</a>
								<a
									href="/account/return-item"
									class="relative flex h-10 min-w-px flex-[1_0_0] content-stretch items-center justify-center gap-[4px] border-b-2 border-solid border-foreground bg-card px-[10px] pt-[6px] pb-[8px] lg:h-[34px]"
									data-name="Tab item"
								>
									<p
										class="relative shrink-0 font-['Geist:Medium'] text-[14px] leading-[20px] font-medium [word-break:break-word] whitespace-nowrap text-foreground"
									>
										{m.account_shared_tab_return()}
									</p>
								</a>
							</div>
						</div>

						{#if orders.length > 1}
							<div class="flex w-full flex-col gap-[6px] sm:max-w-[320px]">
								<Label for="return-order">{m.common_order()}</Label>
								<Select.Root type="single" value={selectedOrderNumber} onValueChange={selectOrder}>
									<Select.Trigger id="return-order" class="w-full">
										<Select.Value placeholder={m.account_shared_select_order()} />
									</Select.Trigger>
									<Select.Content>
										{#each orders as entry (entry.id)}
											<Select.Item value={entry.orderNumber} label={entry.orderNumber}>
												{entry.orderNumber}
											</Select.Item>
										{/each}
									</Select.Content>
								</Select.Root>
							</div>
						{/if}

						<div
							class="relative flex w-full shrink-0 flex-col content-stretch items-start gap-[16px] overflow-clip rounded-[14px] bg-card shadow-[0px_0px_0px_1px_color-mix(in_oklab,var(--foreground)_10%,transparent)]"
							data-name="Card"
						>
							<div
								class="relative flex w-full shrink-0 flex-col content-stretch items-start gap-[16px] px-[16px] py-[16px]"
								data-name="card-body"
							>
								{#if selectedOrder}
									<div
										class="relative flex w-full shrink-0 flex-wrap content-stretch items-center justify-between gap-[12px]"
										data-name="Flex Horizontal"
									>
										<div class="flex flex-col gap-[2px]">
											<p
												class="relative font-['Geist:Medium'] text-[14px] leading-[20px] font-medium [word-break:break-word] text-primary"
											>
												{m.account_shared_order_number({ orderNumber: selectedOrder.orderNumber })}
											</p>
											<p
												class="font-['Geist:Regular'] text-[12px] leading-[16px] text-muted-foreground"
											>
												{formatDate(selectedOrder.placedAt)}
											</p>
										</div>
										<Badge variant="outline">
											{statusLabel(ORDER_STATUS_LABELS, selectedOrder.status)}
										</Badge>
									</div>

									{#if orderLoading}
										<div class="flex items-center gap-[12px]">
											<Spinner class="size-5" aria-label={m.account_shared_loading_order_items()} />
											<p
												class="font-['Geist:Regular'] text-[14px] leading-[20px] text-muted-foreground"
											>
												{m.account_shared_loading_items()}
											</p>
										</div>
									{:else if selectedOrder.items.length === 0}
										<p
											class="font-['Geist:Regular'] text-[14px] leading-[20px] text-muted-foreground"
										>
											{m.account_return_item_no_items()}
										</p>
									{:else}
										<RadioGroup.Root
											bind:value={form.orderItemId}
											class="flex w-full flex-col gap-[12px]"
										>
											{#each selectedOrder.items as item (item.id)}
												<label
													class="relative flex w-full cursor-pointer content-stretch items-center gap-[16px] rounded-[8px] border border-solid border-border p-[12px]"
													data-name="Flex Horizontal"
												>
													<RadioGroup.Item value={item.id} aria-label={item.productName} />
													<div
														class="relative flex size-[72px] shrink-0 items-center justify-center overflow-hidden rounded-[8px] bg-muted"
														data-name="Product Image"
													>
														{#if item.imageUrl}
															<img
																loading="lazy"
																decoding="async"
																alt={item.productName}
																class="size-full object-cover"
																src={item.imageUrl}
															/>
														{:else}
															<span
																class="text-center font-['Geist:Regular'] text-[12px] leading-[16px] text-muted-foreground"
															>
																{m.account_shared_no_image()}
															</span>
														{/if}
													</div>
													<div class="min-w-0 flex-1">
														<p
															class="font-['Geist:Medium'] text-[16px] leading-[24px] font-medium text-foreground"
														>
															{item.productName}
														</p>
														<p
															class="font-['Geist:Regular'] text-[14px] leading-[20px] text-muted-foreground"
														>
															{m.account_shared_sku({ sku: item.sku })}
														</p>
														<p
															class="font-['Geist:Regular'] text-[14px] leading-[20px] text-muted-foreground"
														>
															{m.account_shared_qty_price({
																quantity: item.quantity,
																price: formatMoney(item.unitPrice, selectedOrder.currency)
															})}
														</p>
													</div>
													<p
														class="shrink-0 font-['Geist:SemiBold'] text-[14px] leading-[20px] font-semibold text-foreground"
													>
														{formatMoney(item.total, selectedOrder.currency)}
													</p>
												</label>
											{/each}
										</RadioGroup.Root>

										<div
											class="relative flex w-full shrink-0 flex-col content-stretch items-start gap-[8px] rounded-[8px] bg-muted p-[16px] max-md:max-w-full"
											data-name="Pricing Details"
										>
											<div class="flex w-full items-center justify-between gap-[12px]">
												<p
													class="font-['Geist:Regular'] text-[16px] leading-[24px] text-muted-foreground"
												>
													{m.common_subtotal()}
												</p>
												<p
													class="font-['Geist:Medium'] text-[16px] leading-[24px] font-medium text-foreground"
												>
													{formatMoney(selectedOrder.subtotal, selectedOrder.currency)}
												</p>
											</div>
											<div class="flex w-full items-center justify-between gap-[12px]">
												<p
													class="font-['Geist:Regular'] text-[16px] leading-[24px] text-muted-foreground"
												>
													{m.common_discount()}
												</p>
												<p
													class="font-['Geist:Medium'] text-[16px] leading-[24px] font-medium text-foreground"
												>
													−{formatMoney(selectedOrder.discount, selectedOrder.currency)}
												</p>
											</div>
											<div class="flex w-full items-center justify-between gap-[12px]">
												<p
													class="font-['Geist:Regular'] text-[16px] leading-[24px] text-muted-foreground"
												>
													{m.account_shared_shipping_cost()}
												</p>
												<p
													class="font-['Geist:Medium'] text-[16px] leading-[24px] font-medium text-foreground"
												>
													{formatMoney(selectedOrder.shipping, selectedOrder.currency)}
												</p>
											</div>
											<div
												class="flex w-full items-center justify-between gap-[12px] border-t border-border pt-[8px]"
											>
												<p
													class="font-['Geist:SemiBold'] text-[18px] leading-[28px] font-semibold text-foreground"
												>
													{m.account_shared_grand_total()}
												</p>
												<p
													class="font-['Geist:SemiBold'] text-[18px] leading-[28px] font-semibold text-foreground"
												>
													{formatMoney(selectedOrder.grandTotal, selectedOrder.currency)}
												</p>
											</div>
										</div>
									{/if}
								{/if}
							</div>
						</div>

						<div
							class="relative flex w-full shrink-0 flex-col content-stretch items-start gap-[16px] overflow-clip rounded-[14px] bg-card py-[16px] shadow-[0px_0px_0px_1px_color-mix(in_oklab,var(--foreground)_10%,transparent)]"
							data-name="Card"
						>
							<div
								class="relative flex w-full shrink-0 flex-col content-stretch items-start gap-[16px] px-[16px]"
								data-name="card-body"
							>
								<p
									class="relative w-full shrink-0 font-['Geist:SemiBold'] text-[20px] leading-[28px] font-semibold [word-break:break-word] text-foreground"
								>
									{m.account_return_item_why()}
								</p>
								<RadioGroup.Root
									bind:value={form.reason}
									class="flex w-full flex-wrap items-start gap-[16px]"
								>
									{#each reasonOptions as option (option)}
										<label
											class="relative flex shrink-0 cursor-pointer content-stretch items-start gap-[10px]"
											data-name="Radio"
										>
											<RadioGroup.Item value={option} />
											<span
												class="relative flex shrink-0 flex-col content-stretch items-start justify-center gap-[2px] self-stretch font-['Geist:Regular'] text-[14px] leading-[20px] font-normal [word-break:break-word] text-foreground"
												data-name="radio-container"
											>
												{option}
											</span>
										</label>
									{/each}
								</RadioGroup.Root>
							</div>
						</div>

						<div
							class="relative flex w-full shrink-0 flex-col content-stretch items-start gap-[6px]"
							data-name="Message Container"
						>
							<Label for="return-note" class="text-[16px] leading-[24px] font-medium">
								{m.account_shared_note_optional()}
							</Label>
							<Textarea
								id="return-note"
								bind:value={form.note}
								placeholder={m.account_return_item_note_placeholder()}
							/>
						</div>

						<div
							class="relative flex w-full shrink-0 flex-col content-stretch items-start gap-[16px] overflow-clip rounded-[14px] bg-card py-[16px] shadow-[0px_0px_0px_1px_color-mix(in_oklab,var(--foreground)_10%,transparent)]"
							data-name="Card"
						>
							<div
								class="relative flex w-full shrink-0 flex-col content-stretch items-start gap-[16px] px-[16px]"
								data-name="card-body"
							>
								<p
									class="relative w-full shrink-0 font-['Geist:SemiBold'] text-[20px] leading-[28px] font-semibold [word-break:break-word] text-foreground"
								>
									{m.account_return_item_resolution()}
								</p>
								<RadioGroup.Root
									bind:value={form.resolution}
									class="flex w-full flex-wrap items-start gap-[16px]"
								>
									{#each resolutionOptions as option (option.value)}
										<label
											class="relative flex shrink-0 cursor-pointer content-stretch items-start gap-[10px]"
											data-name="Radio"
										>
											<RadioGroup.Item value={option.value} />
											<span
												class="relative flex shrink-0 flex-col content-stretch items-start justify-center gap-[2px] self-stretch font-['Geist:Regular'] text-[14px] leading-[20px] font-normal [word-break:break-word] text-foreground"
												data-name="radio-container"
											>
												{option.label}
											</span>
										</label>
									{/each}
								</RadioGroup.Root>
							</div>
						</div>

						<p
							class="relative w-full shrink-0 font-['Geist:Regular'] text-[16px] leading-[24px] font-normal [word-break:break-word] text-success"
						>
							{m.account_shared_pickup_notice()}
						</p>

						{#if formError}
							<p class="text-sm text-destructive" role="alert">{formError}</p>
						{/if}

						<Button
							type="submit"
							class="w-full rounded-[10px] bg-primary px-[16px] py-[8px] text-primary-foreground hover:bg-primary/90"
							disabled={submitting || !selectedOrder}
							data-name="Solid Button"
						>
							{submitting ? m.account_shared_submitting() : m.account_return_item_confirm()}
						</Button>
					</form>
				{/if}
			</div>
		</div>
	</div>
	<SiteFooter />
</div>
