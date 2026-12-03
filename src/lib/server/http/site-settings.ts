import type { AppError, Result } from '#shared';
import { resolveSiteSettings, type SiteSettings } from '#modules/storefront/index.ts';

/**
 * The site settings for one request, read at most once and shared by the page load, the theme and
 * SEO heads, robots.txt and the sitemap (the memo lives on `event.locals`).
 */
function readSiteSettings(locals: App.Locals): Promise<Result<SiteSettings, AppError>> {
	locals.siteSettings ??= locals.services.storefront.storefront.getSiteSettings();
	return locals.siteSettings;
}

/** The settings, or null when the lookup fails (the caller decides what a failure means). */
export async function loadSiteSettings(locals: App.Locals): Promise<SiteSettings | null> {
	try {
		const result = await readSiteSettings(locals);
		return result.ok ? result.value : null;
	} catch {
		return null;
	}
}

/** The settings, or the built-in defaults when the lookup fails; never rejects. */
export async function siteSettingsFor(locals: App.Locals): Promise<SiteSettings> {
	return (await loadSiteSettings(locals)) ?? resolveSiteSettings([]);
}
