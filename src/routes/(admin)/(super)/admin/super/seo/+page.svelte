<script lang="ts">
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { ExternalLink, ImagePlus, Plus, RotateCcw, Trash2, TriangleAlert } from '@lucide/svelte';
	import ConfirmDialog from '#lib/frontend/components/admin/ConfirmDialog.svelte';
	import MediaPicker from '#lib/frontend/components/admin/MediaPicker.svelte';
	import SeoPreview from '#lib/frontend/components/admin/super/seo/SeoPreview.svelte';
	import * as Card from '#lib/frontend/components/ui/card/index.ts';
	import * as Field from '#lib/frontend/components/ui/field/index.ts';
	import * as Select from '#lib/frontend/components/ui/select/index.ts';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import { Input } from '#lib/frontend/components/ui/input/index.ts';
	import { Skeleton } from '#lib/frontend/components/ui/skeleton/index.ts';
	import { Switch } from '#lib/frontend/components/ui/switch/index.ts';
	import { Textarea } from '#lib/frontend/components/ui/textarea/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { errorMessage } from '#lib/frontend/i18n/index.ts';
	import { site } from '#lib/frontend/modules/commerce/site.svelte.ts';
	import type { SeoPageKey, SeoSettings } from '#lib/frontend/modules/commerce/models.ts';
	import { DEFAULT_SEO_SETTINGS, SEO_PAGE_KEYS } from '#lib/frontend/modules/seo/index.ts';

	const TITLE_SOFT = 60;
	const TITLE_MAX = 70;
	const TEMPLATE_MAX = 80;
	const DESCRIPTION_SOFT = 155;
	const DESCRIPTION_MAX = 300;
	const KEYWORDS_MAX = 500;
	const HANDLE_MAX = 30;
	const VERIFICATION_MAX = 200;
	const ROBOTS_MAX = 50;
	const ORGANIZATION_TYPES = ['Organization', 'Store', 'OnlineStore'] as const;

	const pageLabels: Record<SeoPageKey, () => string> = {
		'/': () => m.admin_super_seo_page_home(),
		'/products': () => m.admin_super_seo_page_products(),
		'/categories': () => m.admin_super_seo_page_categories(),
		'/help': () => m.admin_super_seo_page_help(),
		'/privacy-policy': () => m.admin_super_seo_page_privacy()
	};

	let draft = $state<SeoSettings>(clone(DEFAULT_SEO_SETTINGS));
	let saved = $state(JSON.stringify(DEFAULT_SEO_SETTINGS));
	let loading = $state(true);
	let saving = $state(false);
	let loadError = $state('');
	let saveError = $state('');
	let fieldErrors = $state<string[]>([]);
	let pageKey = $state<SeoPageKey>('/');
	let pickerOpen = $state(false);
	let pickerTarget = $state<'default' | 'page'>('default');
	let resetOpen = $state(false);
	let robotsDraft = $state('');
	let robotsError = $state('');

	const dirty = $derived(JSON.stringify(draft) !== saved);
	const page = $derived(draft.pages[pageKey]);
	const robotsInvalid = $derived(draft.robotsDisallow.some((path) => !path.startsWith('/')));
	const origin = $derived(
		draft.canonicalOrigin.trim().replace(/\/+$/, '') ||
			(typeof window === 'undefined' ? '' : window.location.origin)
	);

	function clone<T>(value: T): T {
		return JSON.parse(JSON.stringify(value)) as T;
	}

	function fill(template: string, values: Record<string, string>) {
		return template.replace(/%(\w+)%|%s/g, (token, name?: string) => {
			const key = name ?? 's';
			return key in values ? values[key] : token;
		});
	}

	const previewTitle = $derived.by(() => {
		const storeName = site.storeName;
		if (page.title.trim()) {
			return pageKey === '/'
				? page.title.trim()
				: fill(draft.titleTemplate, { s: page.title.trim(), site: storeName });
		}
		if (pageKey === '/') return draft.homeTitle.trim() || storeName;
		return fill(draft.titleTemplate, { s: pageLabels[pageKey](), site: storeName });
	});
	const previewDescription = $derived(
		page.description.trim() ||
			draft.defaultDescription.trim() ||
			m.admin_super_seo_preview_default_description()
	);
	const previewImage = $derived(page.imageUrl || draft.defaultImageUrl);

	function readSeo(body: unknown): SeoSettings {
		const data = (body as { data?: SeoSettings } | null)?.data;
		if (!data) throw body;
		return data;
	}

	function apply(data: SeoSettings) {
		draft = clone(data);
		saved = JSON.stringify(draft);
	}

	async function load() {
		loading = true;
		loadError = '';

		try {
			await site.ensure();
			const response = await fetch('/api/admin/super/seo');
			const body = await response.json().catch(() => ({}));
			if (!response.ok) throw body;
			apply(readSeo(body));
		} catch (cause) {
			loadError = errorMessage(cause, 'admin_super_seo_load_failed');
		} finally {
			loading = false;
		}
	}

	function detailMessages(body: unknown): string[] {
		const details = (body as { details?: unknown } | null)?.details;
		if (!details || typeof details !== 'object') return [];
		return Object.entries(details as Record<string, unknown>).map(
			([field, issue]) => `${field}: ${Array.isArray(issue) ? issue.join(', ') : String(issue)}`
		);
	}

	async function save() {
		if (robotsInvalid) return;
		saveError = '';
		fieldErrors = [];
		saving = true;

		try {
			const response = await fetch('/api/admin/super/seo', {
				method: 'PUT',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify(draft)
			});
			const body = await response.json().catch(() => ({}));

			if (!response.ok) {
				fieldErrors = detailMessages(body);
				throw body;
			}

			apply(readSeo(body));
			await site.load();
			toast.success(m.admin_super_seo_saved());
		} catch (cause) {
			saveError = errorMessage(cause, 'admin_super_seo_save_failed');
			toast.error(saveError);
		} finally {
			saving = false;
		}
	}

	function discard() {
		draft = clone(JSON.parse(saved) as SeoSettings);
		saveError = '';
		fieldErrors = [];
	}

	function resetDefaults() {
		draft = clone(DEFAULT_SEO_SETTINGS);
		saveError = '';
		fieldErrors = [];
	}

	function openPicker(target: 'default' | 'page') {
		pickerTarget = target;
		pickerOpen = true;
	}

	function pickImage(asset: { url: string }) {
		if (pickerTarget === 'default') draft.defaultImageUrl = asset.url;
		else draft.pages[pageKey].imageUrl = asset.url;
	}

	function addRobots(event: SubmitEvent) {
		event.preventDefault();
		const path = robotsDraft.trim();
		robotsError = '';

		if (!path.startsWith('/')) {
			robotsError = m.admin_super_seo_robots_invalid();
			return;
		}
		if (draft.robotsDisallow.length >= ROBOTS_MAX) {
			robotsError = m.admin_super_seo_robots_limit({ count: ROBOTS_MAX });
			return;
		}
		if (!draft.robotsDisallow.includes(path)) draft.robotsDisallow.push(path);
		robotsDraft = '';
	}

	onMount(() => {
		void load();
	});
</script>

{#snippet counter(length: number, soft: number, max: number)}
	<span
		class="text-xs tabular-nums {length > soft ? 'text-warning' : 'text-muted-foreground'}"
		aria-live="polite"
	>
		{m.admin_super_seo_counter({ count: length, soft, max })}
	</span>
{/snippet}

<div class="space-y-6">
	<div class="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-start md:justify-between">
		<div>
			<h1 class="text-xl font-semibold tracking-tight md:text-2xl">{m.admin_super_seo_title()}</h1>
			<p class="text-sm text-muted-foreground">{m.admin_super_seo_subtitle()}</p>
		</div>
		<div class="flex flex-wrap gap-2 max-md:[&>*]:flex-1">
			<Button variant="outline" size="sm" href="/robots.txt" target="_blank" rel="noopener">
				<ExternalLink class="size-4" />
				{m.admin_super_seo_open_robots()}
			</Button>
			<Button variant="outline" size="sm" href="/sitemap.xml" target="_blank" rel="noopener">
				<ExternalLink class="size-4" />
				{m.admin_super_seo_open_sitemap()}
			</Button>
		</div>
	</div>

	{#if loadError}
		<div
			class="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
			role="alert"
		>
			<span>{loadError}</span>
			<Button variant="outline" size="sm" onclick={load}>{m.common_retry()}</Button>
		</div>
	{/if}

	{#if loading}
		<Skeleton class="h-96 w-full rounded-lg" />
	{:else if !loadError}
		{#if draft.noindexSite}
			<div
				class="flex items-start gap-3 rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive"
				role="alert"
			>
				<TriangleAlert class="mt-0.5 size-5 shrink-0" />
				<div>
					<p class="font-medium">{m.admin_super_seo_noindex_warning_title()}</p>
					<p>{m.admin_super_seo_noindex_warning_desc()}</p>
				</div>
			</div>
		{/if}

		<div class="grid gap-4 md:gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
			<div class="min-w-0 space-y-6">
				<Card.Root>
					<Card.Header>
						<Card.Title>{m.admin_super_seo_general_title()}</Card.Title>
						<Card.Description>{m.admin_super_seo_general_desc()}</Card.Description>
					</Card.Header>
					<Card.Content>
						<Field.Group>
							<Field.Field>
								<Field.Label for="seo-title-template">
									{m.admin_super_seo_title_template()}
								</Field.Label>
								<Input
									id="seo-title-template"
									bind:value={draft.titleTemplate}
									maxlength={TEMPLATE_MAX}
									class="font-mono text-sm"
								/>
								<Field.Description>{m.admin_super_seo_title_template_hint()}</Field.Description>
							</Field.Field>
							<Field.Field>
								<div class="flex items-center justify-between gap-2">
									<Field.Label for="seo-home-title">{m.admin_super_seo_home_title()}</Field.Label>
									{@render counter(draft.homeTitle.length, TITLE_SOFT, TITLE_MAX)}
								</div>
								<Input id="seo-home-title" bind:value={draft.homeTitle} maxlength={TITLE_MAX} />
								<Field.Description>{m.admin_super_seo_home_title_hint()}</Field.Description>
							</Field.Field>
							<Field.Field>
								<div class="flex items-center justify-between gap-2">
									<Field.Label for="seo-description">
										{m.admin_super_seo_default_description()}
									</Field.Label>
									{@render counter(
										draft.defaultDescription.length,
										DESCRIPTION_SOFT,
										DESCRIPTION_MAX
									)}
								</div>
								<Textarea
									id="seo-description"
									bind:value={draft.defaultDescription}
									maxlength={DESCRIPTION_MAX}
									rows={3}
								/>
								<Field.Description>{m.admin_super_seo_default_description_hint()}</Field.Description
								>
							</Field.Field>
							<Field.Field>
								<div class="flex items-center justify-between gap-2">
									<Field.Label for="seo-keywords">{m.admin_super_seo_keywords()}</Field.Label>
									<span class="text-xs text-muted-foreground tabular-nums">
										{draft.keywords.length}/{KEYWORDS_MAX}
									</span>
								</div>
								<Textarea
									id="seo-keywords"
									bind:value={draft.keywords}
									maxlength={KEYWORDS_MAX}
									rows={2}
								/>
								<Field.Description>{m.admin_super_seo_keywords_hint()}</Field.Description>
							</Field.Field>
						</Field.Group>
					</Card.Content>
				</Card.Root>

				<Card.Root>
					<Card.Header>
						<Card.Title>{m.admin_super_seo_social_title()}</Card.Title>
						<Card.Description>{m.admin_super_seo_social_desc()}</Card.Description>
					</Card.Header>
					<Card.Content>
						<Field.Group>
							<Field.Field>
								<Field.Label for="seo-default-image"
									>{m.admin_super_seo_default_image()}</Field.Label
								>
								<div class="flex flex-wrap items-center gap-4">
									<div
										class="flex aspect-[1.91/1] w-40 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted/40"
									>
										{#if draft.defaultImageUrl}
											<img
												src={draft.defaultImageUrl}
												alt={m.admin_super_seo_image_preview_alt()}
												class="size-full object-cover"
											/>
										{:else}
											<ImagePlus class="size-6 text-muted-foreground" />
										{/if}
									</div>
									<div class="flex flex-wrap gap-2">
										<Button
											id="seo-default-image"
											type="button"
											variant="outline"
											onclick={() => openPicker('default')}
										>
											{m.admin_super_seo_image_choose()}
										</Button>
										{#if draft.defaultImageUrl}
											<Button
												type="button"
												variant="ghost"
												onclick={() => (draft.defaultImageUrl = null)}
											>
												{m.admin_super_seo_image_remove()}
											</Button>
										{/if}
									</div>
								</div>
								<Field.Description>{m.admin_super_seo_default_image_hint()}</Field.Description>
							</Field.Field>
							<div class="grid gap-4 sm:grid-cols-2">
								<Field.Field>
									<Field.Label for="seo-twitter">{m.admin_super_seo_twitter()}</Field.Label>
									<Input
										id="seo-twitter"
										bind:value={draft.twitterHandle}
										maxlength={HANDLE_MAX}
										placeholder="@handle"
									/>
									<Field.Description>{m.admin_super_seo_twitter_hint()}</Field.Description>
								</Field.Field>
								<Field.Field>
									<Field.Label for="seo-og-locale">{m.admin_super_seo_og_locale()}</Field.Label>
									<Input
										id="seo-og-locale"
										bind:value={draft.ogLocale}
										maxlength={20}
										placeholder="id_ID"
									/>
									<Field.Description>{m.admin_super_seo_og_locale_hint()}</Field.Description>
								</Field.Field>
							</div>
						</Field.Group>
					</Card.Content>
				</Card.Root>

				<Card.Root>
					<Card.Header>
						<Card.Title>{m.admin_super_seo_indexing_title()}</Card.Title>
						<Card.Description>{m.admin_super_seo_indexing_desc()}</Card.Description>
					</Card.Header>
					<Card.Content>
						<Field.Group>
							<Field.Field orientation="horizontal">
								<Switch id="seo-noindex-site" bind:checked={draft.noindexSite} />
								<Field.Content>
									<Field.Label for="seo-noindex-site"
										>{m.admin_super_seo_noindex_site()}</Field.Label
									>
									<Field.Description>{m.admin_super_seo_noindex_site_hint()}</Field.Description>
								</Field.Content>
							</Field.Field>
							<Field.Field>
								<Field.Label for="seo-canonical">{m.admin_super_seo_canonical()}</Field.Label>
								<Input
									id="seo-canonical"
									type="url"
									bind:value={draft.canonicalOrigin}
									placeholder="https://example.com"
								/>
								<Field.Description>{m.admin_super_seo_canonical_hint()}</Field.Description>
							</Field.Field>
							<Field.Field>
								<Field.Label for="seo-robots-new">{m.admin_super_seo_robots()}</Field.Label>
								{#if draft.robotsDisallow.length === 0}
									<p class="text-sm text-muted-foreground">{m.admin_super_seo_robots_empty()}</p>
								{:else}
									<ul class="space-y-2">
										{#each draft.robotsDisallow as _path, index (index)}
											{@const invalid = !draft.robotsDisallow[index].startsWith('/')}
											<li class="flex items-center gap-2">
												<Input
													bind:value={draft.robotsDisallow[index]}
													class="font-mono text-sm"
													aria-label={m.admin_super_seo_robots_row_aria({ index: index + 1 })}
													aria-invalid={invalid}
												/>
												<Button
													type="button"
													variant="ghost"
													size="icon-sm"
													class="text-destructive hover:bg-destructive/10"
													aria-label={m.admin_super_seo_robots_remove_aria({ index: index + 1 })}
													onclick={() => draft.robotsDisallow.splice(index, 1)}
												>
													<Trash2 class="size-4" />
												</Button>
											</li>
										{/each}
									</ul>
								{/if}
								{#if robotsInvalid}
									<Field.Error>{m.admin_super_seo_robots_invalid()}</Field.Error>
								{/if}
								<form class="flex items-center gap-2" onsubmit={addRobots}>
									<Input
										id="seo-robots-new"
										bind:value={robotsDraft}
										class="font-mono text-sm"
										placeholder="/private"
									/>
									<Button type="submit" variant="outline">
										<Plus class="size-4" />
										{m.common_add()}
									</Button>
								</form>
								{#if robotsError}
									<Field.Error>{robotsError}</Field.Error>
								{/if}
								<Field.Description>{m.admin_super_seo_robots_hint()}</Field.Description>
							</Field.Field>
						</Field.Group>
					</Card.Content>
				</Card.Root>

				<Card.Root>
					<Card.Header>
						<Card.Title>{m.admin_super_seo_verification_title()}</Card.Title>
						<Card.Description>{m.admin_super_seo_verification_desc()}</Card.Description>
					</Card.Header>
					<Card.Content>
						<div class="grid gap-4 sm:grid-cols-2">
							<Field.Field>
								<Field.Label for="seo-google">{m.admin_super_seo_google()}</Field.Label>
								<Input
									id="seo-google"
									bind:value={draft.googleSiteVerification}
									maxlength={VERIFICATION_MAX}
									class="font-mono text-sm"
								/>
							</Field.Field>
							<Field.Field>
								<Field.Label for="seo-bing">{m.admin_super_seo_bing()}</Field.Label>
								<Input
									id="seo-bing"
									bind:value={draft.bingSiteVerification}
									maxlength={VERIFICATION_MAX}
									class="font-mono text-sm"
								/>
							</Field.Field>
						</div>
					</Card.Content>
				</Card.Root>

				<Card.Root>
					<Card.Header>
						<Card.Title>{m.admin_super_seo_structured_title()}</Card.Title>
						<Card.Description>{m.admin_super_seo_structured_desc()}</Card.Description>
					</Card.Header>
					<Card.Content>
						<Field.Field>
							<Field.Label for="seo-org-type">{m.admin_super_seo_org_type()}</Field.Label>
							<Select.Root
								type="single"
								value={draft.organizationType}
								onValueChange={(value) =>
									(draft.organizationType = value as SeoSettings['organizationType'])}
							>
								<Select.Trigger id="seo-org-type" class="w-full sm:w-64">
									{draft.organizationType}
								</Select.Trigger>
								<Select.Content>
									{#each ORGANIZATION_TYPES as type (type)}
										<Select.Item value={type} label={type}>{type}</Select.Item>
									{/each}
								</Select.Content>
							</Select.Root>
							<Field.Description>{m.admin_super_seo_org_type_hint()}</Field.Description>
						</Field.Field>
					</Card.Content>
				</Card.Root>

				<Card.Root>
					<Card.Header>
						<Card.Title>{m.admin_super_seo_templates_title()}</Card.Title>
						<Card.Description>{m.admin_super_seo_templates_desc()}</Card.Description>
					</Card.Header>
					<Card.Content>
						<Field.Group>
							<Field.Field>
								<Field.Label for="seo-product-template">
									{m.admin_super_seo_product_template()}
								</Field.Label>
								<Input
									id="seo-product-template"
									bind:value={draft.productTitleTemplate}
									maxlength={TEMPLATE_MAX}
									class="font-mono text-sm"
								/>
								<Field.Description>{m.admin_super_seo_product_template_hint()}</Field.Description>
							</Field.Field>
							<Field.Field>
								<Field.Label for="seo-category-template">
									{m.admin_super_seo_category_template()}
								</Field.Label>
								<Input
									id="seo-category-template"
									bind:value={draft.categoryTitleTemplate}
									maxlength={TEMPLATE_MAX}
									class="font-mono text-sm"
								/>
								<Field.Description>{m.admin_super_seo_category_template_hint()}</Field.Description>
							</Field.Field>
						</Field.Group>
					</Card.Content>
				</Card.Root>

				<Card.Root>
					<Card.Header>
						<Card.Title>{m.admin_super_seo_pages_title()}</Card.Title>
						<Card.Description>{m.admin_super_seo_pages_desc()}</Card.Description>
					</Card.Header>
					<Card.Content>
						<Field.Group>
							<Field.Field>
								<Field.Label for="seo-page-key">{m.admin_super_seo_pages_select()}</Field.Label>
								<Select.Root
									type="single"
									value={pageKey}
									onValueChange={(value) => (pageKey = value as SeoPageKey)}
								>
									<Select.Trigger id="seo-page-key" class="w-full sm:w-72">
										{pageLabels[pageKey]()} ({pageKey})
									</Select.Trigger>
									<Select.Content>
										{#each SEO_PAGE_KEYS as key (key)}
											<Select.Item value={key} label={pageLabels[key]()}>
												{pageLabels[key]()} ({key})
											</Select.Item>
										{/each}
									</Select.Content>
								</Select.Root>
							</Field.Field>
							<Field.Field>
								<div class="flex items-center justify-between gap-2">
									<Field.Label for="seo-page-title">{m.admin_super_seo_page_title()}</Field.Label>
									{@render counter(page.title.length, TITLE_SOFT, TITLE_MAX)}
								</div>
								<Input id="seo-page-title" bind:value={page.title} maxlength={TITLE_MAX} />
								<Field.Description>{m.admin_super_seo_page_title_hint()}</Field.Description>
							</Field.Field>
							<Field.Field>
								<div class="flex items-center justify-between gap-2">
									<Field.Label for="seo-page-description">
										{m.admin_super_seo_page_description()}
									</Field.Label>
									{@render counter(page.description.length, DESCRIPTION_SOFT, DESCRIPTION_MAX)}
								</div>
								<Textarea
									id="seo-page-description"
									bind:value={page.description}
									maxlength={DESCRIPTION_MAX}
									rows={3}
								/>
								<Field.Description>{m.admin_super_seo_page_description_hint()}</Field.Description>
							</Field.Field>
							<Field.Field>
								<Field.Label for="seo-page-image">{m.admin_super_seo_page_image()}</Field.Label>
								<div class="flex flex-wrap items-center gap-2">
									<Button
										id="seo-page-image"
										type="button"
										variant="outline"
										onclick={() => openPicker('page')}
									>
										{m.admin_super_seo_image_choose()}
									</Button>
									{#if page.imageUrl}
										<Button
											type="button"
											variant="ghost"
											onclick={() => (draft.pages[pageKey].imageUrl = null)}
										>
											{m.admin_super_seo_image_remove()}
										</Button>
									{/if}
								</div>
								<Field.Description>{m.admin_super_seo_page_image_hint()}</Field.Description>
							</Field.Field>
							<Field.Field orientation="horizontal">
								<Switch id="seo-page-noindex" bind:checked={draft.pages[pageKey].noindex} />
								<Field.Content>
									<Field.Label for="seo-page-noindex"
										>{m.admin_super_seo_page_noindex()}</Field.Label
									>
									<Field.Description>{m.admin_super_seo_page_noindex_hint()}</Field.Description>
								</Field.Content>
							</Field.Field>
						</Field.Group>
					</Card.Content>
				</Card.Root>
			</div>

			<aside
				class="space-y-3 lg:sticky lg:top-4 lg:self-start"
				aria-label={m.admin_super_seo_preview()}
			>
				<div>
					<h2 class="text-sm font-medium">{m.admin_super_seo_preview()}</h2>
					<p class="text-xs text-muted-foreground">
						{m.admin_super_seo_preview_page({ page: pageLabels[pageKey]() })}
					</p>
				</div>
				<SeoPreview
					{origin}
					path={pageKey}
					title={previewTitle}
					description={previewDescription}
					imageUrl={previewImage}
				/>
			</aside>
		</div>

		{#if saveError}
			<div
				class="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
				role="alert"
			>
				<p>{saveError}</p>
				{#if fieldErrors.length}
					<ul class="mt-1 list-disc pl-5">
						{#each fieldErrors as message (message)}
							<li>{message}</li>
						{/each}
					</ul>
				{/if}
			</div>
		{/if}

		<div
			class="sticky bottom-0 z-10 -mx-1 flex flex-col gap-3 rounded-lg border bg-background/95 p-3 shadow-sm backdrop-blur md:flex-row md:flex-wrap md:items-center md:justify-between"
		>
			<p
				class="text-sm {dirty ? 'font-medium text-warning' : 'text-muted-foreground'}"
				role="status"
			>
				{dirty ? m.admin_super_seo_unsaved() : m.admin_super_seo_all_saved()}
			</p>
			<div class="flex flex-wrap items-center gap-2 max-md:[&>*]:h-10 max-md:[&>*]:flex-1">
				<Button variant="ghost" disabled={saving} onclick={() => (resetOpen = true)}>
					<RotateCcw class="size-4" />
					{m.admin_super_seo_reset()}
				</Button>
				<Button variant="outline" disabled={saving || !dirty} onclick={discard}>
					{m.admin_super_seo_discard()}
				</Button>
				<Button disabled={saving || !dirty || robotsInvalid} onclick={save}>
					{saving ? m.common_saving() : m.admin_super_seo_save()}
				</Button>
			</div>
		</div>
	{/if}
</div>

<MediaPicker bind:open={pickerOpen} folder="seo" onSelect={pickImage} />

<ConfirmDialog
	bind:open={resetOpen}
	destructive
	title={m.admin_super_seo_reset_title()}
	description={m.admin_super_seo_reset_desc()}
	confirmLabel={m.admin_super_seo_reset()}
	onConfirm={resetDefaults}
/>
