import type { PageServerLoad } from './$types';
import type { HomeData, SiteSettings } from '#lib/frontend/modules/commerce/models.ts';
import { loadSiteSettings, siteSettingsFor } from '#lib/server/http/site-settings.ts';
import { siteOrigin } from '#lib/server/http/seo.ts';

/**
 * The landing page's content, read on the server. The values are normalised through JSON so they
 * have the same shape as the `/api/storefront/*` responses the stores read on the client (dates
 * become strings, for example), which is what the client types describe.
 */
function asJson<R>(value: unknown): R {
	return JSON.parse(JSON.stringify(value)) as R;
}

export const load: PageServerLoad = async (event) => {
	const { locals } = event;
	const [home, site, settings] = await Promise.all([
		locals.services.storefront.storefront.getHome(),
		loadSiteSettings(locals),
		siteSettingsFor(locals)
	]);

	return {
		// Null when a read fails: the stores then fetch on the client, as the other pages do.
		home: home.ok ? asJson<HomeData>(home.value) : null,
		site: site ? asJson<SiteSettings>(site) : null,
		publicOrigin: siteOrigin(event, settings.seo)
	};
};
