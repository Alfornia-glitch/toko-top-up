import type { HelpContent } from '#shared/help.ts';

/** Published help content (both locales, published articles only) from the public API. */
export async function fetchHelpContent(fetch: typeof globalThis.fetch): Promise<HelpContent> {
	const response = await fetch('/api/storefront/help');
	if (!response.ok) throw new Error(`Help content request failed with ${response.status}`);
	const payload = (await response.json()) as { data: HelpContent };
	return payload.data;
}
