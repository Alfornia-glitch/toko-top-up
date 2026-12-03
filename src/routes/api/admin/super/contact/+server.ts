import type { RequestHandler } from './$types';
import { requireSuperadmin } from '#lib/server/http/access.ts';
import { auditRequest } from '#lib/server/http/audit.ts';
import { contactWriteSchema } from '#lib/server/http/admin-validation.ts';
import { siteSettingsFor } from '#lib/server/http/site-settings.ts';
import { unwrap } from '#shared';
import { DEFAULT_STORE_CONTACT, sanitizeContact } from '#shared/contact.ts';

/** Superadmin-only: the store contact details, as the storefront would render them. */
export const GET: RequestHandler = async (event) => {
	const denied = requireSuperadmin(event.locals.user);
	if (denied) return denied;

	const { contact } = await siteSettingsFor(event.locals);
	return Response.json({ data: contact });
};

/** Superadmin-only: replaces the whole contact object (address lines, phone and email). */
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

	const parsed = contactWriteSchema.safeParse(body);
	if (!parsed.success) {
		// Field messages keyed by field name so the form can show them inline.
		const details: Record<string, string> = {};
		for (const issue of parsed.error.issues) {
			const field = issue.path.join('.');
			details[field] ??= issue.message;
		}
		return Response.json(
			{ error: 'Invalid contact payload', code: 'VALIDATION_ERROR', details },
			{ status: 400 }
		);
	}

	const { storefront } = event.locals.services.storefront;
	const before = unwrap(await storefront.getSiteSettings()).contact;
	const contact = sanitizeContact(parsed.data, DEFAULT_STORE_CONTACT);

	unwrap(await event.locals.services.content.content.putSettings({ contact }, event.locals.actor));

	await auditRequest(event, event.locals.user!.id, {
		action: 'settings.contact',
		entityType: 'site_settings',
		before,
		after: contact
	});

	return Response.json({ data: contact });
};
