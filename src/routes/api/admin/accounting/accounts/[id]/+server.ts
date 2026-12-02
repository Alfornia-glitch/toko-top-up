import type { RequestHandler } from './$types';
import { requireAdmin } from '#lib/server/http/access.ts';
import { auditRequest } from '#lib/server/http/audit.ts';
import { apiErrorResponse } from '#lib/server/http/api-error.ts';
import { accountUpdateSchema } from '#lib/server/http/accounting-validation.ts';
import { validationErrorResponse, readJsonBody } from '#lib/server/http/accounting-request.ts';
import { unwrap } from '#shared';

export const PATCH: RequestHandler = async (event) => {
	const denied = requireAdmin(event.locals.user);
	if (denied) return denied;

	const body = await readJsonBody(event.request);
	if (!body.ok) return body.response;

	const parsed = accountUpdateSchema.safeParse(body.value);
	if (!parsed.success) return validationErrorResponse('Invalid account update', parsed.error);

	try {
		const account = unwrap(
			await event.locals.services.accounting.accounting.updateAccount(
				event.params.id,
				parsed.data,
				event.locals.actor
			)
		);
		await auditRequest(event, event.locals.user!.id, {
			action: 'accounting.account.update',
			entityType: 'accounting_account',
			entityId: event.params.id,
			after: parsed.data
		});
		return Response.json({ data: account });
	} catch (error) {
		return apiErrorResponse(error, 'update accounting account');
	}
};
