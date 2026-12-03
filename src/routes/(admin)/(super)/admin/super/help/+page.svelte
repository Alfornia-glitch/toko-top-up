<script lang="ts">
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { Eraser, ExternalLink, FileDown, RotateCcw, Save } from '@lucide/svelte';
	import ConfirmDialog from '#lib/frontend/components/admin/ConfirmDialog.svelte';
	import HelpHomeEditor from '#lib/frontend/components/admin/super/help/HelpHomeEditor.svelte';
	import HelpFaqEditor from '#lib/frontend/components/admin/super/help/HelpFaqEditor.svelte';
	import HelpArticlesEditor from '#lib/frontend/components/admin/super/help/HelpArticlesEditor.svelte';
	import HelpFooterEditor from '#lib/frontend/components/admin/super/help/HelpFooterEditor.svelte';
	import {
		articleIndexOf,
		clone,
		tidyHelp,
		translationGaps,
		type ConfirmSpec
	} from '#lib/frontend/components/admin/super/help/draft.ts';
	import { starterHelp } from '#lib/frontend/components/admin/super/help/starter.ts';
	import { help } from '#lib/frontend/modules/commerce/help.svelte.ts';
	import * as Tabs from '#lib/frontend/components/ui/tabs/index.ts';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import { Skeleton } from '#lib/frontend/components/ui/skeleton/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { errorMessage } from '#lib/frontend/i18n/index.ts';
	import { emptyHelp, type HelpContent } from '#shared/help.ts';

	/** Validation codes the server sends in `details`, translated before they reach a field. */
	const KNOWN_CODES = new Set(['help_translation_missing', 'help_slug_locked']);

	let draft = $state<HelpContent>(emptyHelp());
	let saved = $state(JSON.stringify(tidyHelp(emptyHelp())));
	let loading = $state(true);
	let saving = $state(false);
	let loadError = $state('');
	let saveError = $state('');
	let fieldErrors = $state<Record<string, string>>({});
	let tab = $state('home');
	let editingId = $state<string | null>(null);
	let confirmOpen = $state(false);
	let confirmSpec = $state<ConfirmSpec | null>(null);

	const dirty = $derived(JSON.stringify(tidyHelp(draft)) !== saved);
	const savedIds = $derived(
		new Set((JSON.parse(saved) as HelpContent).articles.map((article) => article.id))
	);
	const gaps = $derived(translationGaps(draft));
	const issueCount = $derived(Object.keys(fieldErrors).length);

	function ask(spec: ConfirmSpec) {
		confirmSpec = spec;
		confirmOpen = true;
	}

	async function runConfirm() {
		await confirmSpec?.action();
	}

	function readHelp(body: unknown): HelpContent {
		const data = (body as { data?: HelpContent } | null)?.data;
		if (!data) throw body;
		return data;
	}

	function apply(data: HelpContent) {
		draft = clone(data);
		saved = JSON.stringify(tidyHelp(draft));
	}

	/** Server `details` (dotted path to code or message) as field messages. */
	function detailErrors(body: unknown): Record<string, string> {
		const details = (body as { details?: unknown } | null)?.details;
		if (!details || typeof details !== 'object') return {};
		return Object.fromEntries(
			Object.entries(details as Record<string, unknown>).map(([path, issue]) => {
				const text = String(issue);
				return [path, KNOWN_CODES.has(text) ? errorMessage({ code: text }) : text];
			})
		);
	}

	/** Opens the tab, and the article, that holds the first failing field. */
	function reveal(path: string | undefined) {
		if (!path) return;
		const article = articleIndexOf(path);
		if (article >= 0) {
			tab = 'articles';
			editingId = draft.articles[article]?.id ?? null;
		} else if (path.startsWith('home.faq')) {
			tab = 'faq';
		} else if (path.startsWith('footer.')) {
			tab = 'footer';
		} else {
			tab = 'home';
		}
	}

	async function load() {
		loading = true;
		loadError = '';

		try {
			const response = await fetch('/api/admin/super/help');
			const body = await response.json().catch(() => ({}));
			if (!response.ok) throw body;
			apply(readHelp(body));
		} catch (cause) {
			loadError = errorMessage(cause, 'admin_super_help_load_failed');
		} finally {
			loading = false;
		}
	}

	async function save() {
		saveError = '';
		fieldErrors = {};
		saving = true;

		try {
			const response = await fetch('/api/admin/super/help', {
				method: 'PUT',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify(tidyHelp(draft))
			});
			const body = await response.json().catch(() => ({}));

			if (!response.ok) {
				fieldErrors = detailErrors(body);
				reveal(Object.keys(fieldErrors)[0]);
				throw body;
			}

			apply(readHelp(body));
			// The storefront footer and help pages read the cached copy; the next visit reads the new one.
			help.invalidate();
			toast.success(m.admin_super_help_saved());
		} catch (cause) {
			saveError = errorMessage(cause, 'admin_super_help_save_failed');
			toast.error(saveError);
		} finally {
			saving = false;
		}
	}

	function discard() {
		draft = clone(JSON.parse(saved) as HelpContent);
		saveError = '';
		fieldErrors = {};
	}

	function importStarter() {
		ask({
			title: m.admin_super_help_import_title(),
			description: m.admin_super_help_import_desc(),
			confirmLabel: m.admin_super_help_import(),
			action: () => {
				draft = starterHelp();
				editingId = null;
				saveError = '';
				fieldErrors = {};
			}
		});
	}

	function clearAll() {
		ask({
			title: m.admin_super_help_clear_title(),
			description: m.admin_super_help_clear_desc(),
			confirmLabel: m.admin_super_help_clear(),
			destructive: true,
			action: async () => {
				draft = emptyHelp();
				editingId = null;
				await save();
			}
		});
	}

	onMount(() => {
		void load();
	});
</script>

<div class="space-y-6">
	<div class="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-start md:justify-between">
		<div>
			<h1 class="text-xl font-semibold tracking-tight md:text-2xl">{m.admin_super_help_title()}</h1>
			<p class="text-sm text-muted-foreground">{m.admin_super_help_subtitle()}</p>
		</div>
		<div class="flex flex-wrap gap-2 max-md:[&>*]:h-11 max-md:[&>*]:flex-1">
			<Button variant="outline" size="sm" href="/help" target="_blank" rel="noopener">
				<ExternalLink class="size-4" />
				{m.admin_super_help_view_page()}
			</Button>
			<Button variant="outline" size="sm" disabled={loading || saving} onclick={importStarter}>
				<FileDown class="size-4" />
				{m.admin_super_help_import()}
			</Button>
			<Button
				variant="outline"
				size="sm"
				class="text-destructive hover:bg-destructive/10"
				disabled={loading || saving}
				onclick={clearAll}
			>
				<Eraser class="size-4" />
				{m.admin_super_help_clear()}
			</Button>
			<Button variant="outline" size="sm" disabled={loading || saving || !dirty} onclick={discard}>
				<RotateCcw class="size-4" />
				{m.admin_super_help_discard()}
			</Button>
			<Button size="sm" disabled={loading || saving || !dirty} onclick={save}>
				<Save class="size-4" />
				{saving ? m.common_saving() : m.admin_super_help_save()}
			</Button>
		</div>
	</div>

	<p
		class="rounded-lg border p-3 text-sm {dirty
			? 'font-medium text-warning'
			: 'text-muted-foreground'}"
		role="status"
	>
		{dirty ? m.admin_super_help_unsaved() : m.admin_super_help_all_saved()}
		{#if gaps.all.length > 0}
			<span class="block pt-1 text-xs text-muted-foreground md:inline md:pt-0 md:pl-2">
				{m.admin_super_help_missing_summary({ enCount: gaps.en, idCount: gaps.id })}
			</span>
		{/if}
	</p>

	{#if loadError}
		<div
			class="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
			role="alert"
		>
			<span>{loadError}</span>
			<Button variant="outline" size="sm" onclick={load}>{m.common_retry()}</Button>
		</div>
	{/if}

	{#if saveError}
		<div
			class="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
			role="alert"
		>
			<p>{saveError}</p>
			{#if issueCount > 0}
				<p class="mt-1">{m.admin_super_help_save_issues({ count: issueCount })}</p>
			{/if}
		</div>
	{/if}

	{#if loading}
		<Skeleton class="h-96 w-full rounded-lg" />
	{:else if !loadError}
		<Tabs.Root bind:value={tab}>
			<Tabs.List class="w-full md:w-auto">
				<Tabs.Trigger value="home" class="h-11 flex-1 md:h-8 md:flex-none">
					{m.admin_super_help_tab_home()}
				</Tabs.Trigger>
				<Tabs.Trigger value="faq" class="h-11 flex-1 md:h-8 md:flex-none">
					{m.admin_super_help_tab_faq()}
				</Tabs.Trigger>
				<Tabs.Trigger value="articles" class="h-11 flex-1 md:h-8 md:flex-none">
					{m.admin_super_help_tab_articles()}
				</Tabs.Trigger>
				<Tabs.Trigger value="footer" class="h-11 flex-1 md:h-8 md:flex-none">
					{m.admin_super_help_tab_footer()}
				</Tabs.Trigger>
			</Tabs.List>

			<Tabs.Content value="home" class="pt-4">
				<HelpHomeEditor bind:home={draft.home} errors={fieldErrors} onAsk={ask} />
			</Tabs.Content>
			<Tabs.Content value="faq" class="pt-4">
				<HelpFaqEditor bind:home={draft.home} errors={fieldErrors} onAsk={ask} />
			</Tabs.Content>
			<Tabs.Content value="articles" class="pt-4">
				<HelpArticlesEditor
					bind:articles={draft.articles}
					bind:editingId
					{savedIds}
					errors={fieldErrors}
					onAsk={ask}
				/>
			</Tabs.Content>
			<Tabs.Content value="footer" class="pt-4">
				<HelpFooterEditor bind:footer={draft.footer} errors={fieldErrors} onAsk={ask} />
			</Tabs.Content>
		</Tabs.Root>
	{/if}
</div>

<ConfirmDialog
	bind:open={confirmOpen}
	destructive={confirmSpec?.destructive ?? false}
	title={confirmSpec?.title ?? ''}
	description={confirmSpec?.description ?? ''}
	confirmLabel={confirmSpec?.confirmLabel ?? ''}
	onConfirm={runConfirm}
/>
