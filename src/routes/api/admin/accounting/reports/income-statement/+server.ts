import type { RequestHandler } from './$types';
import { requireAdmin } from '#lib/server/http/access.ts';
import { apiErrorResponse } from '#lib/server/http/api-error.ts';
import { reportRangeQuerySchema } from '#lib/server/http/accounting-validation.ts';
import { invalidQueryResponse, searchParamsObject } from '#lib/server/http/accounting-request.ts';
import { unwrap } from '#shared';

export const GET: RequestHandler = async ({ locals, url }) => {
	const denied = requireAdmin(locals.user);
	if (denied) return denied;

	const parsed = reportRangeQuerySchema.safeParse(searchParamsObject(url));
	if (!parsed.success) return invalidQueryResponse();

	try {
		return Response.json({
			data: unwrap(
				await locals.services.accounting.reports.incomeStatement(parsed.data, locals.actor)
			)
		});
	} catch (error) {
		return apiErrorResponse(error, 'income statement report');
	}
};
