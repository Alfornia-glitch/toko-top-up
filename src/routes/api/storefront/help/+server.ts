import type { RequestHandler } from './$types';
import { unwrap } from '#shared';
import { publishedHelp } from '#shared/help.ts';

/** Public help content: published articles only, both locales. */
export const GET: RequestHandler = async ({ locals }) =>
	Response.json({
		data: publishedHelp(unwrap(await locals.services.storefront.storefront.getHelpContent()))
	});
