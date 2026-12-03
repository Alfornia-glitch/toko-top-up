import type { RequestHandler } from './$types';
import { requireAdmin } from '#lib/server/http/access.ts';
import { auditRequest } from '#lib/server/http/audit.ts';
import { apiErrorResponse } from '#lib/server/http/api-error.ts';
import { unwrap } from '#shared';

export const POST: RequestHandler = async (event) => {
	const denied = requireAdmin(event.locals.user);
	if (denied) return denied;

	try {
		const result = unwrap(
			await event.locals.services.accounting.accounting.syncFromOrders(event.locals.actor)
		);
		await auditRequest(event, event.locals.user!.id, {
			action: 'accounting.sync',
			entityType: 'accounting_journal',
			after: result
		});
		return Response.json({ data: result });
	} catch (error) {
		return apiErrorResponse(error, 'sync accounting journals');
	}
};
