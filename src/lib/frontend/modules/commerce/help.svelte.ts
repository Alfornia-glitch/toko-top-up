import type { HelpContent } from '#shared/help.ts';
import { fetchHelpContent } from './help-content.ts';

/**
 * Published help content, read once per visit and shared by the footer and the help routes. The
 * footer calls `ensure()` on mount; the article and privacy loads reuse the same request.
 */
class HelpStore {
	content = $state<HelpContent | null>(null);

	private inflight: Promise<HelpContent> | null = null;

	/** Resolves with the cached content, or fetches it once. Rejects when the request fails. */
	ensure(fetcher: typeof globalThis.fetch = globalThis.fetch): Promise<HelpContent> {
		if (this.content) return Promise.resolve(this.content);
		this.inflight ??= fetchHelpContent(fetcher)
			.then((content) => {
				this.content = content;
				return content;
			})
			.finally(() => {
				this.inflight = null;
			});
		return this.inflight;
	}

	/** Drops the cache so the next `ensure()` reads the server again (after an admin save). */
	invalidate(): void {
		this.content = null;
	}
}

export const help = new HelpStore();
