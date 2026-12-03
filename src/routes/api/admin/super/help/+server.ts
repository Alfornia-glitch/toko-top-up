import type { RequestHandler } from './$types';
import { requireSuperadmin } from '#lib/server/http/access.ts';
import { auditRequest } from '#lib/server/http/audit.ts';
import { helpWriteSchema } from '#lib/server/http/admin-validation.ts';
import { unwrap } from '#shared';
import { HELP_LIMITS, findLockedSlugs, sanitizeHelp, type HelpContent } from '#shared/help.ts';

/** Superadmin-only: all help content, drafts included, as the server stores it. */
export const GET: RequestHandler = async (event) => {
	const denied = requireSuperadmin(event.locals.user);
	if (denied) return denied;

	const { storefront } = event.locals.services.storefront;
	return Response.json({ data: unwrap(await storefront.getHelpContent()) });
};

/** Superadmin-only: replaces the whole help content. */
export const PUT: RequestHandler = async (event) => {
	const denied = requireSuperadmin(event.locals.user);
	if (denied) return denied;

	const raw = await event.request.text();
	if (new TextEncoder().encode(raw).byteLength > HELP_LIMITS.payloadBytes) {
		return Response.json(
			{ error: 'Help content is too large', code: 'help_too_large' },
			{ status: 413 }
		);
	}

	let body: unknown;
	try {
		body = JSON.parse(raw);
	} catch {
		return Response.json(
			{ error: 'Expected a JSON body', code: 'invalid_json_body' },
			{ status: 400 }
		);
	}

	const { storefront } = event.locals.services.storefront;
	const before = unwrap(await storefront.getHelpContent());

	const parsed = helpWriteSchema.safeParse(body);
	// Field messages keyed by dotted path (`articles.2.blocks.0.text.en`) so the editor can show them inline.
	const details: Record<string, string> = {};
	if (!parsed.success) {
		for (const issue of parsed.error.issues) {
			const field = issue.path.join('.');
			details[field] ??= issue.message;
		}
	} else {
		for (const path of findLockedSlugs(before, parsed.data as HelpContent)) {
			details[path] = 'help_slug_locked';
		}
	}
	if (!parsed.success || Object.keys(details).length > 0) {
		return Response.json(
			{ error: 'Invalid help payload', code: 'VALIDATION_ERROR', details },
			{ status: 400 }
		);
	}

	const after = sanitizeHelp(parsed.data);

	unwrap(
		await event.locals.services.content.content.putSettings({ help: after }, event.locals.actor)
	);

	await auditRequest(event, event.locals.user!.id, {
		action: 'settings.help',
		entityType: 'site_settings',
		before,
		after
	});

	return Response.json({ data: after });
};
