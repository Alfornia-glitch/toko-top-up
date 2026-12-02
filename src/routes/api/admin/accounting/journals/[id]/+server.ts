import type { RequestHandler } from './$types';
import { requireAdmin } from '#lib/server/http/access.ts';
import { apiErrorResponse } from '#lib/server/http/api-error.ts';
import { unwrap } from '#shared';

export const GET: RequestHandler = async ({ locals, params }) => {
	const denied = requireAdmin(locals.user);
	if (denied) return denied;

	try {
		return Response.json({
			data: unwrap(await locals.services.accounting.accounting.getJournal(params.id, locals.actor))
		});
	} catch (error) {
		return apiErrorResponse(error, 'get accounting journal');
	}
};
