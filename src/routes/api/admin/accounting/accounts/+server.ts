import type { RequestHandler } from './$types';
import { requireAdmin } from '#lib/server/http/access.ts';
import { auditRequest } from '#lib/server/http/audit.ts';
import { apiErrorResponse } from '#lib/server/http/api-error.ts';
import { accountCreateSchema } from '#lib/server/http/accounting-validation.ts';
import { validationErrorResponse, readJsonBody } from '#lib/server/http/accounting-request.ts';
import { unwrap } from '#shared';

export const GET: RequestHandler = async ({ locals }) => {
	const denied = requireAdmin(locals.user);
	if (denied) return denied;

	try {
		return Response.json({
			data: unwrap(await locals.services.accounting.accounting.listAccounts(locals.actor))
		});
	} catch (error) {
		return apiErrorResponse(error, 'list accounting accounts');
	}
};

export const POST: RequestHandler = async (event) => {
	const denied = requireAdmin(event.locals.user);
	if (denied) return denied;

	const body = await readJsonBody(event.request);
	if (!body.ok) return body.response;

	const parsed = accountCreateSchema.safeParse(body.value);
	if (!parsed.success) return validationErrorResponse('Invalid account', parsed.error);

	try {
		const account = unwrap(
			await event.locals.services.accounting.accounting.createAccount(
				parsed.data,
				event.locals.actor
			)
		);
		await auditRequest(event, event.locals.user!.id, {
			action: 'accounting.account.create',
			entityType: 'accounting_account',
			entityId: account.id,
			after: account
		});
		return Response.json({ data: account }, { status: 201 });
	} catch (error) {
		return apiErrorResponse(error, 'create accounting account');
	}
};
