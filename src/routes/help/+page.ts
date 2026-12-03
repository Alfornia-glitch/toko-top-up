import type { PageLoad } from './$types';
import { help } from '#lib/frontend/modules/commerce/help.svelte.ts';

// Client-rendered: the content is read from the public API on each visit. The page streams the
// promise, so the skeleton shows while it loads.
export const prerender = false;

export const load: PageLoad = ({ fetch }) => ({ content: help.ensure(fetch) });
