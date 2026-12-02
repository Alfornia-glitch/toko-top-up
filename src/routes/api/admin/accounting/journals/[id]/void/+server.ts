import type { RequestHandler } from './$types';
import { requireAdmin } from '#lib/server/http/access.ts';
import { auditRequest } from '#lib/server/http/audit.ts';
import { apiErrorResponse } from '#lib/server/http/api-error.ts';
import { journalVoidSchema } from '#lib/server/http/accounting-validation.ts';
import { validationErrorResponse, readJsonBody } from '#lib/server/http/accounting-request.ts';
import { unwrap } from '#shared';

export const POST: RequestHandler = async (event) => {
	const denied = requireAdmin(event.locals.user);
	if (denied) return denied;

	const body = await readJsonBody(event.request);
	if (!body.ok) return body.response;

	const parsed = journalVoidSchema.safeParse(body.value);
	if (!parsed.success) return validationErrorResponse('Invalid void request', parsed.error);

	try {
		const reversal = unwrap(
			await event.locals.services.accounting.accounting.voidJournal(
				event.params.id,
				parsed.data.reason,
				event.locals.actor
			)
		);
		await auditRequest(event, event.locals.user!.id, {
			action: 'accounting.journal.void',
			entityType: 'accounting_journal',
			entityId: event.params.id,
			after: { reason: parsed.data.reason, voidJournalId: reversal.id }
		});
		return Response.json({ data: reversal });
	} catch (error) {
		return apiErrorResponse(error, 'void accounting journal');
	}
};
