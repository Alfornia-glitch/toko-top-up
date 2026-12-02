import { error } from '@sveltejs/kit';
import type { PageLoad } from './$types';
import { fetchHelpContent } from '#lib/frontend/modules/commerce/help-content.ts';

export const prerender = false;

/** One published article by slug; unknown and unpublished slugs are 404. */
export const load: PageLoad = async ({ fetch, params }) => {
	const content = await fetchHelpContent(fetch);
	const article = content.articles.find((item) => item.slug === params.slug && item.published);
	if (!article) error(404, 'Article not found');

	return {
		article,
		related: content.articles
			.filter((item) => item.published && item.slug !== article.slug)
			.slice(0, 3)
	};
};
