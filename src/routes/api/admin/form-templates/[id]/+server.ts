import type { RequestHandler } from './$types';
import { requireAdmin } from '#lib/server/http/access.ts';
import { assertActor, errorBody } from '#shared';

/** Read-only template with its fields, so the product editor can preview or detach a template. */
export const GET: RequestHandler = async (event) => {
	const denied = requireAdmin(event.locals.user);
	if (denied) return denied;

	const result = await event.locals.services.catalog.formTemplates.get(
		event.params.id,
		assertActor(event.locals.actor)
	);
	if (!result.ok) {
		return Response.json(errorBody(result.error), { status: result.error.status });
	}

	return Response.json({ data: result.value });
};
