import type { RequestHandler } from './$types';
import { requireAdmin } from '#lib/server/http/access.ts';
import { auditRequest } from '#lib/server/http/audit.ts';
import { apiErrorResponse } from '#lib/server/http/api-error.ts';
import { accountingSettingsUpdateSchema } from '#lib/server/http/accounting-validation.ts';
import { readJsonBody, validationErrorResponse } from '#lib/server/http/accounting-request.ts';
import { unwrap } from '#shared';

export const GET: RequestHandler = async ({ locals }) => {
	const denied = requireAdmin(locals.user);
	if (denied) return denied;

	try {
		return Response.json({
			data: unwrap(await locals.services.accounting.accounting.getSettings(locals.actor))
		});
	} catch (error) {
		return apiErrorResponse(error, 'get accounting settings');
	}
};

export const PUT: RequestHandler = async (event) => {
	const denied = requireAdmin(event.locals.user);
	if (denied) return denied;

	const body = await readJsonBody(event.request);
	if (!body.ok) return body.response;

	const parsed = accountingSettingsUpdateSchema.safeParse(body.value);
	if (!parsed.success) return validationErrorResponse('Invalid accounting settings', parsed.error);

	try {
		const settings = unwrap(
			await event.locals.services.accounting.accounting.updateSettings(
				parsed.data,
				event.locals.actor
			)
		);
		await auditRequest(event, event.locals.user!.id, {
			action: 'accounting.settings.update',
			entityType: 'accounting_settings',
			after: parsed.data
		});
		return Response.json({ data: settings });
	} catch (error) {
		return apiErrorResponse(error, 'update accounting settings');
	}
};
