import { describe, expect, it } from 'vitest';
import { parseInline } from '#shared/help-inline.ts';

describe('parseInline', () => {
	it('returns no tokens for empty text', () => {
		expect(parseInline('')).toEqual([]);
	});

	it('turns **bold** into a strong token', () => {
		expect(parseInline('Gratis **ongkir**!')).toEqual([
			{ type: 'text', value: 'Gratis ' },
			{ type: 'strong', value: 'ongkir' },
			{ type: 'text', value: '!' }
		]);
	});

	it('turns a root link into an internal link token', () => {
		expect(parseInline('Lihat [akun](/account).')).toEqual([
			{ type: 'text', value: 'Lihat ' },
			{ type: 'link', label: 'akun', href: '/account', external: false },
			{ type: 'text', value: '.' }
		]);
	});

	it('marks https links as external', () => {
		expect(parseInline('[Situs](https://example.com)')).toEqual([
			{ type: 'link', label: 'Situs', href: 'https://example.com', external: true }
		]);
	});

	it('keeps unsafe or malformed links as text', () => {
		for (const text of [
			'[x](javascript:alert(1))',
			'[x](//evil.example)',
			'[x](http://example.com)',
			'[](/account)',
			'[x](/a b)',
			'[x](/a'
		]) {
			expect(parseInline(text)).toEqual([{ type: 'text', value: text }]);
		}
	});

	it('keeps unbalanced or empty bold markers as text', () => {
		expect(parseInline('**tanpa penutup')).toEqual([{ type: 'text', value: '**tanpa penutup' }]);
		expect(parseInline('a **** b')).toEqual([{ type: 'text', value: 'a **** b' }]);
	});

	it('does not nest: a link inside bold stays literal text', () => {
		expect(parseInline('**[x](/a)**')).toEqual([{ type: 'strong', value: '[x](/a)' }]);
	});

	it('leaves newlines in the text', () => {
		expect(parseInline('Baris satu\nBaris **dua**')).toEqual([
			{ type: 'text', value: 'Baris satu\nBaris ' },
			{ type: 'strong', value: 'dua' }
		]);
	});
});
