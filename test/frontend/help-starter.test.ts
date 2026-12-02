import { describe, expect, it } from 'vitest';
import { helpWriteSchema } from '#lib/server/http/admin-validation.ts';
import { starterHelp } from '#lib/frontend/components/admin/super/help/starter.ts';
import { articlePath, helpMissingTranslations } from '#shared/help.ts';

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
			'purchase-protection',
			'privacy-policy',
			'returns-exchanges'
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

describe('help starter footer and policy articles', () => {
	it('publishes the privacy policy and returns articles at their public paths', () => {
		const paths = starterHelp()
			.articles.filter((article) => article.published)
			.map((article) => articlePath(article.slug));
		expect(paths).toEqual(expect.arrayContaining(['/privacy-policy', '/help/returns-exchanges']));
	});

	it('points the footer terms block at the policy pages', () => {
		const hrefs = starterHelp().footer.links.map((link) => link.href);
		expect(hrefs).toEqual([
			'/help/returns-exchanges',
			'/privacy-policy',
			'/help/purchase-protection',
			'/help'
		]);
	});

	it('gives the returns topic the public article, not the logged-in form', () => {
		const returns = starterHelp().home.topics.find((topic) => topic.id === 'returns');
		expect(returns?.href).toBe('/help/returns-exchanges');
	});
});
