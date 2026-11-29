import type { RequestHandler } from './$types';
import { requireSuperadmin } from '#lib/server/http/access.ts';
import { auditRequest } from '#lib/server/http/audit.ts';
import { assertActor, errorBody } from '#shared';
import { formTemplateWriteSchema } from '#modules/catalog/index.ts';

export const GET: RequestHandler = async (event) => {
	const denied = requireSuperadmin(event.locals.user);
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

export const PUT: RequestHandler = async (event) => {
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

	const result = await event.locals.services.catalog.formTemplates.update(
		event.params.id,
		parsed.data,
		assertActor(event.locals.actor)
	);
	if (!result.ok) {
		return Response.json(errorBody(result.error), { status: result.error.status });
	}

	await auditRequest(event, event.locals.user!.id, {
		action: 'form_template.update',
		entityType: 'form_template',
		entityId: result.value.id,
		after: parsed.data
	});
	return Response.json({ data: result.value });
};

export const DELETE: RequestHandler = async (event) => {
	const denied = requireSuperadmin(event.locals.user);
	if (denied) return denied;

	const result = await event.locals.services.catalog.formTemplates.delete(
		event.params.id,
		assertActor(event.locals.actor)
	);
	if (!result.ok) {
		// A 409 lists the products still using the form, so the admin knows what to detach.
		const details = result.error.details;
		return Response.json(
			{ ...errorBody(result.error), ...(details ? { details } : {}) },
			{ status: result.error.status }
		);
	}

	await auditRequest(event, event.locals.user!.id, {
		action: 'form_template.delete',
		entityType: 'form_template',
		entityId: event.params.id
	});
	return Response.json({ data: { id: event.params.id } });
};
