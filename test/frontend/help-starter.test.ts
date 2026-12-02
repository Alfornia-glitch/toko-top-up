import { describe, expect, it } from 'vitest';
import { helpWriteSchema } from '#lib/server/http/admin-validation.ts';
import { starterHelp } from '#lib/frontend/components/admin/super/help/starter.ts';
import { helpMissingTranslations } from '#shared/help.ts';

describe('help starter content', () => {
	it('passes the write schema, so Import followed by Save is accepted', () => {
		const result = helpWriteSchema.safeParse(starterHelp());
		expect(result.success).toBe(true);
	});

	it('has both translations for every field', () => {
		expect(helpMissingTranslations(starterHelp())).toEqual([]);
	});

	it('gives every imported article a fresh id', () => {
		const first = starterHelp();
		const second = starterHelp();
		expect(first.articles.map((article) => article.slug)).toEqual([
			'shipping',
			'purchase-protection'
		]);
		const ids = [...first.articles, ...second.articles].map((article) => article.id);
		expect(new Set(ids).size).toBe(ids.length);
	});

	it('leaves out the shipping-cost questions', () => {
		const text = JSON.stringify(starterHelp()).toLowerCase();
		expect(text).not.toContain('how much does shipping cost');
		expect(text).not.toContain('when does shipping become free');
	});
});
