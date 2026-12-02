import type { RequestHandler } from './$types';
import { requireAdmin } from '#lib/server/http/access.ts';
import { auditRequest } from '#lib/server/http/audit.ts';
import { apiErrorResponse } from '#lib/server/http/api-error.ts';
import { manualJournalSchema } from '#lib/server/http/accounting-validation.ts';
import { validationErrorResponse, readJsonBody } from '#lib/server/http/accounting-request.ts';
import { unwrap } from '#shared';

export const POST: RequestHandler = async (event) => {
	const denied = requireAdmin(event.locals.user);
	if (denied) return denied;

	const body = await readJsonBody(event.request);
	if (!body.ok) return body.response;

	const parsed = manualJournalSchema.safeParse(body.value);
	if (!parsed.success) return validationErrorResponse('Invalid opening balance', parsed.error);

	try {
		const journal = unwrap(
			await event.locals.services.accounting.accounting.createOpeningBalance(
				parsed.data,
				event.locals.actor
			)
		);
		await auditRequest(event, event.locals.user!.id, {
			action: 'accounting.opening_balance.create',
			entityType: 'accounting_journal',
			entityId: journal.id,
			after: { number: journal.number, totalDebit: journal.totalDebit }
		});
		return Response.json({ data: journal }, { status: 201 });
	} catch (error) {
		return apiErrorResponse(error, 'create opening balance');
	}
};
