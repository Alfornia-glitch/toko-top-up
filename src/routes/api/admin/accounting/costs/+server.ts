import type { RequestHandler } from './$types';
import { requireAdmin } from '#lib/server/http/access.ts';
import { auditRequest } from '#lib/server/http/audit.ts';
import { apiErrorResponse } from '#lib/server/http/api-error.ts';
import {
	variantCostListQuerySchema,
	variantCostUpdateSchema
} from '#lib/server/http/accounting-validation.ts';
import {
	invalidQueryResponse,
	readJsonBody,
	searchParamsObject,
	validationErrorResponse
} from '#lib/server/http/accounting-request.ts';
import { unwrap } from '#shared';

export const GET: RequestHandler = async ({ locals, url }) => {
	const denied = requireAdmin(locals.user);
	if (denied) return denied;

	const parsed = variantCostListQuerySchema.safeParse(searchParamsObject(url));
	if (!parsed.success) return invalidQueryResponse();

	try {
		return Response.json(
			unwrap(
				await locals.services.accounting.accounting.listVariantCosts(parsed.data, locals.actor)
			)
		);
	} catch (error) {
		return apiErrorResponse(error, 'list variant costs');
	}
};

export const PUT: RequestHandler = async (event) => {
	const denied = requireAdmin(event.locals.user);
	if (denied) return denied;

	const body = await readJsonBody(event.request);
	if (!body.ok) return body.response;

	const parsed = variantCostUpdateSchema.safeParse(body.value);
	if (!parsed.success) return validationErrorResponse('Invalid variant costs', parsed.error);

	try {
		const result = unwrap(
			await event.locals.services.accounting.accounting.updateVariantCosts(
				parsed.data.items,
				event.locals.actor
			)
		);
		await auditRequest(event, event.locals.user!.id, {
			action: 'accounting.variant_costs.update',
			entityType: 'accounting_variant_cost',
			after: {
				updated: result.updated,
				variantIds: parsed.data.items.map((item) => item.variantId)
			}
		});
		return Response.json({ data: result });
	} catch (error) {
		return apiErrorResponse(error, 'update variant costs');
	}
};
