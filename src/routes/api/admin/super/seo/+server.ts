import type { RequestHandler } from './$types';
import { requireSuperadmin } from '#lib/server/http/access.ts';
import { auditRequest } from '#lib/server/http/audit.ts';
import { seoWriteSchema } from '#lib/server/http/admin-validation.ts';
import { siteSettingsFor } from '#lib/server/http/site-settings.ts';
import { sanitizeSeo } from '#shared/seo.ts';
import { unwrap } from '#shared';

/** Superadmin-only: the search and social settings, as the server would render them. */
export const GET: RequestHandler = async (event) => {
	const denied = requireSuperadmin(event.locals.user);
	if (denied) return denied;

	const { seo } = await siteSettingsFor(event.locals);
	return Response.json({ data: seo });
};

/** Superadmin-only: replaces the whole SEO settings object. */
export const PUT: RequestHandler = async (event) => {
	const denied = requireSuperadmin(event.locals.user);
	if (denied) return denied;

	let body: unknown;
	try {
		body = await event.request.json();
	} catch {
		return Response.json(
			{ error: 'Expected a JSON body', code: 'invalid_json_body' },
			{ status: 400 }
		);
	}

	const parsed = seoWriteSchema.safeParse(body);
	if (!parsed.success) {
		// Field messages keyed by dotted path (`pages./help.title`) so the form can show them inline.
		const details: Record<string, string> = {};
		for (const issue of parsed.error.issues) {
			const field = issue.path.join('.');
			details[field] ??= issue.message;
		}
		return Response.json(
			{ error: 'Invalid SEO payload', code: 'VALIDATION_ERROR', details },
			{ status: 400 }
		);
	}

	const { storefront } = event.locals.services.storefront;
	const before = unwrap(await storefront.getSiteSettings()).seo;
	const seo = sanitizeSeo(parsed.data);

	unwrap(await event.locals.services.content.content.putSettings({ seo }, event.locals.actor));

	await auditRequest(event, event.locals.user!.id, {
		action: 'settings.seo',
		entityType: 'site_settings',
		before,
		after: seo
	});

	return Response.json({ data: seo });
};
