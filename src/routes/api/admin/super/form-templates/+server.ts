import type { RequestHandler } from './$types';
import { requireSuperadmin } from '#lib/server/http/access.ts';
import { auditRequest } from '#lib/server/http/audit.ts';
import { assertActor, errorBody } from '#shared';
import { formTemplateWriteSchema } from '#modules/catalog/index.ts';

export const GET: RequestHandler = async (event) => {
	const denied = requireSuperadmin(event.locals.user);
	if (denied) return denied;

	const result = await event.locals.services.catalog.formTemplates.list(
		assertActor(event.locals.actor)
	);
	if (!result.ok) {
		return Response.json(errorBody(result.error), { status: result.error.status });
	}

	return Response.json({ data: result.value });
};

export const POST: RequestHandler = async (event) => {
	const denied = requireSuperadmin(event.locals.user);
	if (denied) return denied;

	let body: unknown;
	try {
		body = await event.request.json();
	} catch {
		return Response.json(
			{ error: 'Expected a JSON body', code: 'invalid_json_body' },
			{ status: 400 }
		);
	}

	const parsed = formTemplateWriteSchema.safeParse(body);
	if (!parsed.success) {
		return Response.json(
			{ error: 'Invalid form data', code: 'VALIDATION_ERROR', details: parsed.error.flatten() },
			{ status: 422 }
		);
	}

	const result = await event.locals.services.catalog.formTemplates.create(
		parsed.data,
		assertActor(event.locals.actor)
	);
	if (!result.ok) {
		return Response.json(errorBody(result.error), { status: result.error.status });
	}

	await auditRequest(event, event.locals.user!.id, {
		action: 'form_template.create',
		entityType: 'form_template',
		entityId: result.value.id,
		after: parsed.data
	});
	return Response.json({ data: result.value }, { status: 201 });
};
