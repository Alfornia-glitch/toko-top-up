<script lang="ts">
	import {
		ChevronDown,
		Heart,
		LogOut,
		Menu,
		Package,
		Search,
		ShoppingCart,
		Store,
		User
	} from '@lucide/svelte';
	import { onMount } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import LanguageSwitcher from '#lib/frontend/components/LanguageSwitcher.svelte';
	import ThemeToggle from '#lib/frontend/components/ThemeToggle.svelte';
	import { afterNavigate, goto } from '$app/navigation';
	import MegaMenu from './MegaMenu.svelte';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import * as DropdownMenu from '#lib/frontend/components/ui/dropdown-menu/index.ts';
	import * as Sheet from '#lib/frontend/components/ui/sheet/index.ts';
	import UserAvatar from '#lib/frontend/components/UserAvatar.svelte';
	import { authClient, signOutUser } from '#frontend/modules/auth/index.ts';
	import { home } from '#lib/frontend/modules/commerce/home.svelte.ts';
	import { site } from '#lib/frontend/modules/commerce/site.svelte.ts';
	import { cart } from '#lib/frontend/modules/commerce/cart.svelte.ts';

	type MenuName = 'shops' | 'deals' | 'new';

	const ROTATE_MS = 5000;

	let { announcementCount = 6 }: { announcementCount?: number } = $props();

	let menu = $state<MenuName | null>(null);
	let drawerOpen = $state(false);
	let query = $state('');
	let announcementIndex = $state(0);

	const announcements = $derived(home.announcements.slice(0, announcementCount));
	const announcement = $derived(
		announcements.length > 0 ? announcements[announcementIndex % announcements.length] : null
	);
	const rootCategories = $derived(home.categories.filter((category) => category.parentId === null));

	const session = authClient.useSession();
	const user = $derived($session.data?.user);

	onMount(() => {
		void home.ensure();
		void site.ensure();
		void cart.refresh();

		const timer = setInterval(() => {
			if (announcements.length > 1) announcementIndex += 1;
		}, ROTATE_MS);
		return () => clearInterval(timer);
	});

	afterNavigate(() => {
		menu = null;
		drawerOpen = false;
	});

	function toggleMenu(name: MenuName) {
		menu = menu === name ? null : name;
	}

	function categoryHref(id: string): string {
		return `/products?categoryId=${encodeURIComponent(id)}`;
	}

	function submitSearch(event: SubmitEvent) {
		event.preventDefault();
		const trimmed = query.trim();
		void goto(trimmed ? `/products?q=${encodeURIComponent(trimmed)}` : '/products');
	}

	function onWindowKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') menu = null;
	}
</script>

<svelte:window onkeydown={onWindowKeydown} />

{#snippet searchForm(id: string)}
	<form class="relative w-full" role="search" onsubmit={submitSearch}>
		<Search
			class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
		/>
		<input
			{id}
			type="search"
			placeholder={m.components_regular_search_placeholder()}
			aria-label={m.components_regular_search_label()}
			bind:value={query}
			class="h-10 w-full rounded-lg border bg-background pr-3 pl-9 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
		/>
	</form>
{/snippet}

<header class="sticky top-0 z-40 w-full bg-background">
	{#if announcement}
		<div
			class="bg-foreground px-4 py-1.5 text-center text-xs font-medium text-background sm:py-2 sm:text-sm"
		>
			{#if announcement.link}
				<a href={announcement.link} class="block truncate hover:underline">{announcement.text}</a>
			{:else}<span class="block truncate">{announcement.text}</span>
			{/if}
		</div>
	{/if}

	<div class="relative border-b">
		<div class="mx-auto flex h-14 max-w-7xl items-center gap-3 px-4 sm:gap-6 sm:px-8 md:h-16">
			<Sheet.Root bind:open={drawerOpen}>
				<Sheet.Trigger>
					{#snippet child({ props })}
						<Button
							{...props}
							variant="outline"
							size="icon"
							class="size-10 md:hidden"
							aria-label={m.components_regular_header_open_menu()}
						>
							<Menu />
						</Button>
					{/snippet}
				</Sheet.Trigger>
				<Sheet.Content side="left" class="overflow-y-auto p-4">
					<Sheet.Header class="p-0">
						<Sheet.Title>{site.storeName}</Sheet.Title>
						<Sheet.Description class="sr-only"
							>{m.components_regular_header_site_nav()}</Sheet.Description
						>
					</Sheet.Header>
					{@render searchForm('search-mobile')}
					<nav aria-label={m.components_regular_header_mobile_nav()} class="flex flex-col gap-1">
						<a
							href="/products?deal=true"
							class="flex h-12 items-center rounded-lg px-3 font-medium text-destructive hover:bg-muted"
						>
							{m.components_regular_nav_deals()}
						</a>
						<a
							href="/products?newArrival=true"
							class="flex h-12 items-center rounded-lg px-3 font-medium hover:bg-muted"
						>
							{m.components_regular_nav_new()}
						</a>
						<a
							href="/products"
							class="flex h-12 items-center rounded-lg px-3 font-medium hover:bg-muted"
						>
							{m.components_regular_nav_all_products()}
						</a>
						<div role="separator" class="my-2 border-t"></div>
						<p
							class="px-3 pt-4 pb-1 text-xs font-semibold tracking-wider text-muted-foreground uppercase"
						>
							{m.common_categories()}
						</p>
						{#each rootCategories as root (root.id)}
							{@const children = home.categories.filter((c) => c.parentId === root.id)}
							{#if children.length > 0}
								<details class="group rounded-lg">
									<summary
										class="flex h-12 cursor-pointer list-none items-center justify-between rounded-lg px-3 hover:bg-muted"
									>
										{root.name}
										<ChevronDown class="size-4 transition-transform group-open:rotate-180" />
									</summary>
									<div class="flex flex-col pl-6">
										<a
											href={categoryHref(root.id)}
											class="flex min-h-10 items-center rounded-lg px-3 text-sm hover:bg-muted"
										>
											{m.components_regular_nav_all_category({ name: root.name })}
										</a>
										{#each children as child (child.id)}
											<a
												href={categoryHref(child.id)}
												class="flex min-h-10 items-center rounded-lg px-3 text-sm text-muted-foreground hover:bg-muted"
											>
												{child.name}
											</a>
										{/each}
									</div>
								</details>
							{:else}
								<a
									href={categoryHref(root.id)}
									class="flex h-12 items-center rounded-lg px-3 hover:bg-muted"
								>
									{root.name}
								</a>
							{/if}
						{/each}
					</nav>
					<div class="mt-auto flex flex-col gap-1 border-t pt-3">
						<div class="flex items-center gap-2 px-3 pb-2">
							<LanguageSwitcher />
							<ThemeToggle />
						</div>
						<a
							href="/cart"
							class="flex h-12 items-center gap-2 rounded-lg px-3 font-medium hover:bg-muted"
						>
							<ShoppingCart class="size-4" />
							{m.components_site_header_cart()}
							{#if cart.count > 0}
								<span
									class="ml-auto rounded-full bg-destructive px-2 text-xs leading-5 font-medium text-white"
								>
									{cart.count}
								</span>
							{/if}
						</a>
						{#if user}
							<a href="/account" class="flex h-12 items-center rounded-lg px-3 hover:bg-muted"
								>{m.components_site_header_my_account()}</a
							>
							<a
								href="/account/orders"
								class="flex h-12 items-center rounded-lg px-3 hover:bg-muted"
								>{m.components_site_header_my_orders()}</a
							>
							<a
								href="/account/wishlist"
								class="flex h-12 items-center rounded-lg px-3 hover:bg-muted"
								>{m.components_regular_my_wishlist()}</a
							>
							<button
								type="button"
								onclick={() => void signOutUser('/login')}
								class="flex h-12 items-center gap-2 rounded-lg px-3 text-left text-destructive hover:bg-muted"
							>
								<LogOut class="size-4" />
								{m.common_logout()}
							</button>
						{:else}
							<Button href="/login" variant="outline" class="h-10 w-full">{m.common_login()}</Button
							>
						{/if}
					</div>
				</Sheet.Content>
			</Sheet.Root>

			<a
				href="/"
				class="flex shrink-0 items-center gap-2"
				aria-label={m.components_auth_logo_home({ name: site.storeName })}
			>
				{#if site.logoUrl}
					<img src={site.logoUrl} alt="" class="size-8 rounded-lg object-contain" />
				{:else}
					<span
						class="flex size-8 items-center justify-center rounded-lg bg-foreground text-background"
					>
						<Store class="size-4" />
					</span>
				{/if}
				<span class="hidden text-lg font-semibold sm:inline sm:text-xl">{site.storeName}</span>
			</a>

			<div class="mx-auto hidden w-full max-w-xl md:block">
				{@render searchForm('search-desktop')}
			</div>

			<div class="ml-auto flex items-center gap-1 sm:gap-2">
				<div class="hidden sm:contents">
					<LanguageSwitcher />
					<ThemeToggle />
				</div>
				<Button
					href="/products"
					variant="ghost"
					size="icon"
					class="size-10 md:hidden"
					aria-label={m.components_regular_search_label()}
				>
					<Search />
				</Button>
				<Button
					href="/account/wishlist"
					variant="ghost"
					size="icon"
					class="hidden size-10 sm:inline-flex"
					aria-label={m.common_wishlist()}
				>
					<Heart />
				</Button>
				<Button
					href="/cart"
					variant="ghost"
					size="icon"
					class="relative size-10"
					aria-label={m.components_regular_cart_label({ count: cart.count })}
				>
					<ShoppingCart />
					{#if cart.count > 0}
						<span
							class="absolute -top-0.5 -right-0.5 flex min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] leading-4 font-medium text-white"
						>
							{cart.count}
						</span>
					{/if}
				</Button>
				{#if user}
					<DropdownMenu.Root>
						<DropdownMenu.Trigger>
							{#snippet child({ props })}
								<button
									{...props}
									type="button"
									class="ml-1 cursor-pointer rounded-full focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
									aria-label={m.components_site_header_account_menu()}
								>
									<UserAvatar
										image={user.image}
										name={user.name}
										email={user.email}
										class="size-8"
										labelClass="text-xs"
									/>
								</button>
							{/snippet}
						</DropdownMenu.Trigger>
						<DropdownMenu.Content align="end" class="w-56">
							<DropdownMenu.Label>
								<div class="truncate font-medium">
									{user.name ?? m.components_site_header_account_fallback()}
								</div>
								<div class="truncate text-xs text-muted-foreground">{user.email ?? ''}</div>
							</DropdownMenu.Label>
							<DropdownMenu.Separator />
							<DropdownMenu.Item onclick={() => void goto('/account')}>
								<User />
								{m.components_site_header_my_account()}
							</DropdownMenu.Item>
							<DropdownMenu.Item onclick={() => void goto('/account/orders')}>
								<Package />
								{m.components_site_header_my_orders()}
							</DropdownMenu.Item>
							<DropdownMenu.Item onclick={() => void goto('/account/wishlist')}>
								<Heart />
								{m.components_regular_my_wishlist()}
							</DropdownMenu.Item>
							<DropdownMenu.Separator />
							<DropdownMenu.Item variant="destructive" onclick={() => void signOutUser('/login')}>
								<LogOut />
								{m.common_logout()}
							</DropdownMenu.Item>
						</DropdownMenu.Content>
					</DropdownMenu.Root>
				{:else}
					<Button href="/login" variant="outline" class="ml-1">{m.common_login()}</Button>
				{/if}
			</div>
		</div>
	</div>
</header>
