import type { ZodError } from 'zod';

export type JsonBodyResult =
	| { readonly ok: true; readonly value: unknown }
	| { readonly ok: false; readonly response: Response };

/** Reads the request body as JSON, or returns the 400 response to send back. */
export async function readJsonBody(request: Request): Promise<JsonBodyResult> {
	try {
		return { ok: true, value: await request.json() };
	} catch {
		return {
			ok: false,
			response: Response.json(
				{ error: 'Expected a JSON body', code: 'invalid_json_body' },
				{ status: 400 }
			)
		};
	}
}

/** 400 body for a failed zod parse of a request body, in the shape the other admin routes use. */
export function validationErrorResponse(message: string, error: ZodError): Response {
	return Response.json(
		{ error: message, code: 'VALIDATION_ERROR', details: error.flatten() },
		{ status: 400 }
	);
}

export function invalidQueryResponse(): Response {
	return Response.json(
		{ error: 'Invalid query parameters', code: 'invalid_query' },
		{ status: 400 }
	);
}

export function searchParamsObject(url: URL): Record<string, string> {
	return Object.fromEntries(url.searchParams);
}
