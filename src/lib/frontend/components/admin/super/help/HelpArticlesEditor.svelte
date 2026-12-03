<script lang="ts">
	import { Pencil, Plus, Trash2 } from '@lucide/svelte';
	import { m } from '#lib/paraglide/messages.js';
	import * as Card from '#lib/frontend/components/ui/card/index.ts';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import { Switch } from '#lib/frontend/components/ui/switch/index.ts';
	import HelpArticleEditor from './HelpArticleEditor.svelte';
	import { articleGaps, newArticle, type ConfirmSpec } from './draft.ts';
	import { HELP_LIMITS, articlePath, type HelpArticle } from '#shared/help.ts';

	let {
		articles = $bindable(),
		editingId = $bindable(null),
		savedIds,
		errors = {},
		onAsk
	}: {
		articles: HelpArticle[];
		editingId?: string | null;
		/** Ids of the articles in the last saved content. Their slugs are locked. */
		savedIds: Set<string>;
		errors?: Record<string, string>;
		onAsk: (spec: ConfirmSpec) => void;
	} = $props();

	const editingIndex = $derived(
		editingId ? articles.findIndex((article) => article.id === editingId) : -1
	);

	function addArticle() {
		if (articles.length >= HELP_LIMITS.articles) return;
		const article = newArticle();
		articles.push(article);
		editingId = article.id;
	}

	function askDelete(id: string) {
		onAsk({
			title: m.admin_super_help_delete_article_title(),
			description: m.admin_super_help_delete_article_desc(),
			confirmLabel: m.common_delete(),
			destructive: true,
			action: () => {
				const at = articles.findIndex((article) => article.id === id);
				if (at >= 0) articles.splice(at, 1);
				if (editingId === id) editingId = null;
			}
		});
	}
</script>

{#if editingIndex >= 0}
	<HelpArticleEditor
		bind:article={articles[editingIndex]}
		path={`articles.${editingIndex}`}
		locked={savedIds.has(articles[editingIndex].id)}
		{errors}
		onBack={() => (editingId = null)}
		onDelete={() => askDelete(articles[editingIndex].id)}
	/>
{:else}
	<Card.Root>
		<Card.Header>
			<Card.Title>{m.admin_super_help_articles()}</Card.Title>
			<Card.Description>
				{m.admin_super_help_articles_desc()}
				<span class="tabular-nums">{articles.length}/{HELP_LIMITS.articles}</span>
			</Card.Description>
			<Card.Action>
				<Button
					type="button"
					class="h-11 md:h-8"
					disabled={articles.length >= HELP_LIMITS.articles}
					onclick={addArticle}
				>
					<Plus class="size-4" />
					{m.admin_super_help_new_article()}
				</Button>
			</Card.Action>
		</Card.Header>
		<Card.Content>
			{#if articles.length === 0}
				<p class="text-sm text-muted-foreground">{m.admin_super_help_articles_empty()}</p>
			{:else}
				<ul class="divide-y rounded-lg border">
					{#each articles as article, i (article)}
						{@const gaps = articleGaps(article).length}
						{@const blocked = !article.published && gaps > 0}
						<li class="flex flex-wrap items-center gap-3 p-3">
							<div class="min-w-0 flex-1 basis-48 space-y-0.5">
								<p class="truncate font-medium">
									{article.title.en || article.title.id || m.admin_super_help_untitled()}
								</p>
								<p class="truncate font-mono text-xs text-muted-foreground">
									{article.slug ? articlePath(article.slug) : '/help/…'}
								</p>
							</div>
							<label
								class="flex min-h-11 items-center gap-2 text-sm"
								title={blocked ? m.admin_super_help_publish_blocked({ count: gaps }) : undefined}
							>
								<Switch
									id={`article-list-published-${i}`}
									bind:checked={articles[i].published}
									disabled={blocked}
									aria-label={m.admin_super_help_published()}
								/>
								<span class="text-muted-foreground">
									{article.published ? m.admin_super_help_published() : m.admin_super_help_draft()}
								</span>
							</label>
							<div class="flex items-center gap-1">
								<Button
									type="button"
									variant="outline"
									class="h-11 md:h-8"
									onclick={() => (editingId = article.id)}
								>
									<Pencil class="size-4" />
									{m.admin_super_help_edit()}
								</Button>
								<Button
									type="button"
									variant="ghost"
									size="icon"
									class="size-11 text-destructive hover:bg-destructive/10 md:size-8"
									aria-label={m.admin_super_help_delete_article_aria({
										name: article.title.en || article.slug || String(i + 1)
									})}
									onclick={() => askDelete(article.id)}
								>
									<Trash2 class="size-4" />
								</Button>
							</div>
						</li>
					{/each}
				</ul>
			{/if}
		</Card.Content>
	</Card.Root>
{/if}
