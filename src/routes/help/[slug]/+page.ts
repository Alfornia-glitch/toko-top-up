import { error, redirect } from '@sveltejs/kit';
import type { PageLoad } from './$types';
import { help } from '#lib/frontend/modules/commerce/help.svelte.ts';
import { PRIVACY_POLICY_SLUG, articlePath } from '#shared/help.ts';

export const prerender = false;

/**
 * One published article by slug; unknown and unpublished slugs are 404. The privacy policy has its
 * own public path, so its help URL redirects there.
 */
export const load: PageLoad = async ({ fetch, params }) => {
	if (params.slug === PRIVACY_POLICY_SLUG) redirect(308, articlePath(PRIVACY_POLICY_SLUG));

	const content = await help.ensure(fetch);
	const article = content.articles.find((item) => item.slug === params.slug && item.published);
	if (!article) error(404, 'Article not found');

	return {
		article,
		related: content.articles
			.filter((item) => item.published && item.slug !== article.slug)
			.slice(0, 3)
	};
};
