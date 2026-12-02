import type { RequestHandler } from './$types';
import { storefrontCacheHeaders } from '#lib/server/http/cdn-cache.ts';
import { siteOrigin } from '#lib/server/http/seo.ts';
import { siteSettingsFor } from '#lib/server/http/site-settings.ts';
import { renderRobotsTxt } from '#lib/server/http/seo-files.ts';

export const GET: RequestHandler = async (event) => {
	const { seo } = await siteSettingsFor(event.locals);

	return new Response(renderRobotsTxt(siteOrigin(event, seo), seo), {
		headers: {
			'content-type': 'text/plain; charset=utf-8',
			...storefrontCacheHeaders(3600)
		}
	});
};
