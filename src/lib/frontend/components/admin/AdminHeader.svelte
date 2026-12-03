<script lang="ts">
	import { page } from '$app/state';
	import { Languages, LogOut, Monitor, Moon, Search, Sun } from '@lucide/svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { cn } from '#lib/frontend/utils.ts';
	import {
		APP_LOCALES,
		currentLocale,
		switchLocale,
		type AppLocale
	} from '#lib/frontend/i18n/locale.ts';
	import LanguageSwitcher from '#lib/frontend/components/LanguageSwitcher.svelte';
	import ThemeToggle from '#lib/frontend/components/ThemeToggle.svelte';
	import * as Sidebar from '#lib/frontend/components/ui/sidebar/index.ts';
	import * as Breadcrumb from '#lib/frontend/components/ui/breadcrumb/index.ts';
	import * as DropdownMenu from '#lib/frontend/components/ui/dropdown-menu/index.ts';
	import { Input } from '#lib/frontend/components/ui/input/index.ts';
	import UserAvatar from '#lib/frontend/components/UserAvatar.svelte';
	import { authClient, signOutUser } from '#frontend/modules/auth/index.ts';
	import { site } from '#lib/frontend/modules/commerce/site.svelte.ts';
	import { themePreference } from '#lib/frontend/modules/commerce/theme-preference.svelte.ts';
	import { THEME_MODES, type ThemeMode } from '#shared/theme.ts';

	const session = authClient.useSession();
	const user = $derived($session.data?.user);

	const displayName = $derived(user?.name || user?.email || m.admin_header_fallback_name());

	// Language and theme live in the avatar menu below md (the header keeps them inline from md up).
	const activeLocale = currentLocale();
	const localeNames: Record<AppLocale, () => string> = {
		id: () => m.common_language_id(),
		en: () => m.common_language_en()
	};
	const themeLabels: Record<ThemeMode, () => string> = {
		light: () => m.common_theme_light(),
		dark: () => m.common_theme_dark(),
		system: () => m.common_theme_system()
	};
	const themeIcons = { light: Sun, dark: Moon, system: Monitor } as const;
	const currentTheme = $derived(themePreference.effective(site.theme.mode));

	const labels: Record<string, () => string> = {
		admin: () => m.admin_header_crumb_admin(),
		super: () => m.admin_header_crumb_super(),
		'gift-cards': () => m.admin_header_crumb_gift_cards(),
		'audit-logs': () => m.admin_header_crumb_audit_logs(),
		new: () => m.admin_header_crumb_new(),
		'payment-options': () => m.admin_super_payment_options_title()
	};

	const crumbs = $derived.by(() =>
		page.url.pathname
			.split('/')
			.filter(Boolean)
			.map((segment, index, segments) => ({
				label:
					labels[segment]?.() ?? segment.replaceAll('-', ' ').replace(/^./, (c) => c.toUpperCase()),
				href: `/${segments.slice(0, index + 1).join('/')}`
			}))
	);
</script>

<header class="flex h-14 shrink-0 items-center gap-2 border-b bg-background px-3 md:px-4">
	<Sidebar.Trigger class="size-10 md:size-7" />

	<div class="min-w-0 flex-1">
		<Breadcrumb.Root>
			<Breadcrumb.List class="flex-nowrap">
				{#each crumbs as crumb, index (crumb.href)}
					<Breadcrumb.Item
						class={cn('min-w-0', index < crumbs.length - 1 && 'hidden md:inline-flex')}
					>
						{#if index === crumbs.length - 1}
							<Breadcrumb.Page class="min-w-0 truncate capitalize">{crumb.label}</Breadcrumb.Page>
						{:else}
							<Breadcrumb.Link href={crumb.href} class="truncate capitalize"
								>{crumb.label}</Breadcrumb.Link
							>
						{/if}
					</Breadcrumb.Item>
					{#if index < crumbs.length - 1}
						<Breadcrumb.Separator class="hidden md:block" />
					{/if}
				{/each}
			</Breadcrumb.List>
		</Breadcrumb.Root>
	</div>

	<div class="flex shrink-0 items-center gap-2">
		<LanguageSwitcher class="hidden md:inline-flex" />
		<div class="hidden md:block">
			<ThemeToggle />
		</div>
		<div class="relative hidden md:block">
			<Search class="absolute top-1/2 left-2 size-4 -translate-y-1/2 text-muted-foreground" />
			<Input
				class="w-56 pl-8"
				placeholder={m.admin_header_search_placeholder()}
				aria-label={m.admin_header_search_label()}
			/>
		</div>

		<DropdownMenu.Root>
			<DropdownMenu.Trigger>
				{#snippet child({ props })}
					<button
						{...props}
						type="button"
						class="flex items-center gap-2 rounded-lg p-1 hover:bg-muted"
					>
						<UserAvatar
							image={user?.image}
							name={user?.name}
							email={user?.email}
							class="size-8 rounded-full"
							labelClass="text-xs"
						/>
						<span class="hidden max-w-32 truncate text-sm md:inline">{displayName}</span>
					</button>
				{/snippet}
			</DropdownMenu.Trigger>
			<DropdownMenu.Content align="end" class="w-56">
				<DropdownMenu.Label>
					<div class="truncate font-medium">{user?.name ?? m.admin_header_fallback_name()}</div>
					<div class="truncate text-xs text-muted-foreground">{user?.email ?? ''}</div>
				</DropdownMenu.Label>
				<DropdownMenu.Separator />
				<DropdownMenu.Group class="md:hidden">
					<DropdownMenu.Label class="pb-1 text-xs font-normal text-muted-foreground">
						{m.common_language_switch_label()}
					</DropdownMenu.Label>
					<DropdownMenu.RadioGroup
						value={activeLocale}
						onValueChange={(value) => switchLocale(value as AppLocale)}
					>
						{#each APP_LOCALES as locale (locale)}
							<DropdownMenu.RadioItem value={locale}>
								{localeNames[locale]()}
							</DropdownMenu.RadioItem>
						{/each}
					</DropdownMenu.RadioGroup>
				</DropdownMenu.Group>
				<DropdownMenu.Separator class="md:hidden" />
				<DropdownMenu.Group class="md:hidden">
					<DropdownMenu.Label class="pb-1 text-xs font-normal text-muted-foreground">
						{m.common_theme_label()}
					</DropdownMenu.Label>
					<DropdownMenu.RadioGroup
						value={currentTheme}
						onValueChange={(value) => themePreference.set(value as ThemeMode)}
					>
						{#each THEME_MODES as mode (mode)}
							{@const Icon = themeIcons[mode]}
							<DropdownMenu.RadioItem value={mode}>
								<Icon />
								{themeLabels[mode]()}
							</DropdownMenu.RadioItem>
						{/each}
					</DropdownMenu.RadioGroup>
				</DropdownMenu.Group>
				<DropdownMenu.Separator class="md:hidden" />
				<DropdownMenu.Item variant="destructive" onclick={() => void signOutUser('/login')}>
					<LogOut />
					{m.admin_header_sign_out()}
				</DropdownMenu.Item>
			</DropdownMenu.Content>
		</DropdownMenu.Root>
	</div>
</header>
