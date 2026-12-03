import type { RequestHandler } from './$types';
import { requireAdmin } from '#lib/server/http/access.ts';
import { auditRequest } from '#lib/server/http/audit.ts';
import { apiErrorResponse } from '#lib/server/http/api-error.ts';
import {
	journalListQuerySchema,
	manualJournalSchema
} from '#lib/server/http/accounting-validation.ts';
import {
	readJsonBody,
	searchParamsObject,
	validationErrorResponse,
	invalidQueryResponse
} from '#lib/server/http/accounting-request.ts';
import { unwrap } from '#shared';

export const GET: RequestHandler = async ({ locals, url }) => {
	const denied = requireAdmin(locals.user);
	if (denied) return denied;

	const parsed = journalListQuerySchema.safeParse(searchParamsObject(url));
	if (!parsed.success) return invalidQueryResponse();

	try {
		return Response.json(
			unwrap(await locals.services.accounting.accounting.listJournals(parsed.data, locals.actor))
		);
	} catch (error) {
		return apiErrorResponse(error, 'list accounting journals');
	}
};

export const POST: RequestHandler = async (event) => {
	const denied = requireAdmin(event.locals.user);
	if (denied) return denied;

	const body = await readJsonBody(event.request);
	if (!body.ok) return body.response;

	const parsed = manualJournalSchema.safeParse(body.value);
	if (!parsed.success) return validationErrorResponse('Invalid journal', parsed.error);

	try {
		const journal = unwrap(
			await event.locals.services.accounting.accounting.createManualJournal(
				parsed.data,
				event.locals.actor
			)
		);
		await auditRequest(event, event.locals.user!.id, {
			action: 'accounting.journal.create',
			entityType: 'accounting_journal',
			entityId: journal.id,
			after: { number: journal.number, kind: journal.kind, totalDebit: journal.totalDebit }
		});
		return Response.json({ data: journal }, { status: 201 });
	} catch (error) {
		return apiErrorResponse(error, 'create manual journal');
	}
};
