/**
 * Inline markup for help text: `**bold**` and `[label](href)`. Pure so the renderer and the tests
 * share one parser. There is no nesting, and anything malformed stays plain text. Newlines are left
 * in the text; the renderer shows them with `whitespace-pre-line`.
 */
import { isHelpHref } from './help.ts';

export type InlineToken =
	| { type: 'text'; value: string }
	| { type: 'strong'; value: string }
	| { type: 'link'; label: string; href: string; external: boolean };

/** `**bold**` (no `*` or newline inside), or `[label](href)` (no brackets or whitespace in the href). */
const INLINE_PATTERN = /\*\*([^*\n]+)\*\*|\[([^[\]\n]+)\]\(([^()\s]+)\)/g;

function pushText(tokens: InlineToken[], value: string): void {
	const last = tokens[tokens.length - 1];
	if (last?.type === 'text') last.value += value;
	else tokens.push({ type: 'text', value });
}

export function parseInline(text: string): InlineToken[] {
	const tokens: InlineToken[] = [];
	let cursor = 0;

	for (const match of text.matchAll(INLINE_PATTERN)) {
		const start = match.index;
		if (start > cursor) pushText(tokens, text.slice(cursor, start));
		cursor = start + match[0].length;

		const [raw, bold, label, href] = match;
		if (bold !== undefined) {
			if (bold.trim() === '') pushText(tokens, raw);
			else tokens.push({ type: 'strong', value: bold });
			continue;
		}
		if (label !== undefined && href !== undefined && label.trim() !== '' && isHelpHref(href)) {
			tokens.push({ type: 'link', label, href, external: href.startsWith('https:') });
		} else {
			pushText(tokens, raw);
		}
	}

	if (cursor < text.length) pushText(tokens, text.slice(cursor));
	return tokens;
}
