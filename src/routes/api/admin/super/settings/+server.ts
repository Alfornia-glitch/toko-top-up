import type { RequestHandler } from './$types';
import { requireSuperadmin } from '#lib/server/http/access.ts';
import { auditRequest } from '#lib/server/http/audit.ts';
import { settingsWriteSchema } from '#lib/server/http/admin-validation.ts';
import { unwrap } from '#shared';
import { PAYMENT_METHODS_SETTING_KEY } from '#shared/payment-methods.ts';
import { SEO_SETTING_KEY } from '#shared/seo.ts';
import { HELP_SETTING_KEY } from '#shared/help.ts';
import { CONTACT_SETTING_KEY } from '#shared/contact.ts';

export const GET: RequestHandler = async ({ locals }) => {
	const denied = requireSuperadmin(locals.user);
	if (denied) return denied;
	return Response.json({ data: unwrap(await locals.services.content.content.listSettings()) });
};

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
	const parsed = settingsWriteSchema.safeParse(body);
	if (!parsed.success)
		return Response.json(
			{ error: 'Invalid settings payload', code: 'VALIDATION_ERROR' },
			{ status: 422 }
		);
	// Payment toggles have their own validated route; this generic editor would bypass the offer guard.
	if (PAYMENT_METHODS_SETTING_KEY in parsed.data)
		return Response.json(
			{
				error: 'Payment methods are saved from the payment methods page',
				code: 'payment_methods_reserved'
			},
			{ status: 422 }
		);
	// SEO settings have their own validated route (`/api/admin/super/seo`).
	if (SEO_SETTING_KEY in parsed.data)
		return Response.json(
			{ error: 'SEO settings are saved from the SEO page', code: 'seo_reserved' },
			{ status: 422 }
		);
	// Help content has its own validated route (`/api/admin/super/help`).
	if (HELP_SETTING_KEY in parsed.data)
		return Response.json(
			{ error: 'Help content is saved from the help page', code: 'help_reserved' },
			{ status: 422 }
		);
	// Contact details have their own validated route (`/api/admin/super/contact`).
	if (CONTACT_SETTING_KEY in parsed.data)
		return Response.json(
			{ error: 'Contact details are saved from the settings page', code: 'contact_reserved' },
			{ status: 422 }
		);
	const data = unwrap(
		await event.locals.services.content.content.putSettings(parsed.data, event.locals.actor)
	);
	await auditRequest(event, event.locals.user!.id, {
		action: 'settings.update',
		entityType: 'site_settings',
		after: parsed.data
	});
	return Response.json({ data });
};
