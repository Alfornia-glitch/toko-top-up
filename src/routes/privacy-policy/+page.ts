import { error } from '@sveltejs/kit';
import type { PageLoad } from './$types';
import { help } from '#lib/frontend/modules/commerce/help.svelte.ts';
import { PRIVACY_POLICY_SLUG } from '#shared/help.ts';

// Client-rendered like the help articles; the SEO head comes from the server (see seoHandle).
export const prerender = false;

/** The published privacy policy article; a missing or unpublished one is 404. */
export const load: PageLoad = async ({ fetch }) => {
	const content = await help.ensure(fetch);
	const article = content.articles.find(
		(item) => item.slug === PRIVACY_POLICY_SLUG && item.published
	);
	if (!article) error(404, 'Article not found');

	return {
		article,
		related: content.articles
			.filter((item) => item.published && item.slug !== article.slug)
			.slice(0, 3)
	};
};
