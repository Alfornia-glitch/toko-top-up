/**
 * Compiles docs/manual/*.md and docs/manual/screenshots/*.png into one A4 PDF.
 *
 * Markdown is rendered with marked, merged into a single HTML document and printed
 * with the Chromium that Playwright ships. Run with `pnpm run manual:pdf`.
 *
 * Flags:
 *   --compress      downscale screenshots to 1200px wide and re-encode as JPEG q=0.82
 *   --out <path>    output PDF (default docs/manual/build/admin-manual.pdf)
 *   --lang <code>   read docs/manual/<code>/ instead of docs/manual (en = docs/manual)
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { chromium, type Page } from '@playwright/test';
import { Marked, type Token, type Tokens } from 'marked';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MANUAL_DIR = join(ROOT, 'docs', 'manual');
const BUILD_DIR = join(MANUAL_DIR, 'build');
const PRINT_CSS = join(MANUAL_DIR, 'pdf', 'print.css');

interface Strings {
	title: string;
	subtitle: string;
	contents: string;
	introduction: string;
	version: string;
	built: string;
	/** Bold label that opens a caution blockquote. */
	caution: string;
	/** Footer page counter, written as CSS `content` values. */
	pageCounter: string;
}

const STRINGS: Record<string, Strings> = {
	en: {
		title: 'Admin & Superadmin Manual',
		subtitle: 'Running the store admin panel and superadmin tools',
		contents: 'Contents',
		introduction: 'Introduction',
		version: 'Version',
		built: 'Built',
		caution: 'Caution:',
		pageCounter: "'Page ' counter(page) ' of ' counter(pages)"
	},
	id: {
		title: 'Buku Panduan Admin & Superadmin',
		subtitle: 'Mengelola panel admin toko dan alat superadmin',
		contents: 'Daftar isi',
		introduction: 'Pendahuluan',
		version: 'Versi',
		built: 'Dibuat',
		caution: 'Perhatian:',
		pageCounter: "'Halaman ' counter(page) ' dari ' counter(pages)"
	}
};

let T: Strings = STRINGS.en;
let LANG = 'en';

interface Options {
	compress: boolean;
	out: string | null;
	lang: string;
}

interface Chapter {
	file: string;
	num: number;
	id: string;
	cls: string;
	title: string;
	headings: Heading[];
}

interface Heading {
	depth: number;
	text: string;
	id: string;
}

interface Ctx {
	srcDir: string;
	chapters: Chapter[];
	byFile: Map<string, Chapter>;
	errors: string[];
	imageFiles: Set<string>;
}

function parseArgs(argv: string[]): Options {
	const opts: Options = { compress: false, out: null, lang: 'en' };
	for (let i = 0; i < argv.length; i++) {
		const arg = argv[i];
		if (arg === '--') continue;
		if (arg === '--compress') {
			opts.compress = true;
		} else if (arg === '--out' || arg === '--lang') {
			const value = argv[++i];
			if (!value || value.startsWith('--')) throw new Error(`${arg} needs a value`);
			if (arg === '--out') opts.out = value;
			else opts.lang = value;
		} else {
			throw new Error(`Unknown argument: ${arg}`);
		}
	}
	if (!/^[a-z]{2,3}(-[A-Za-z0-9]+)?$/.test(opts.lang)) {
		throw new Error(`Invalid --lang code: ${opts.lang}`);
	}
	return opts;
}

function gitVersion(): string {
	try {
		const out = execFileSync('git', ['describe', '--always', '--dirty'], {
			cwd: ROOT,
			stdio: ['ignore', 'pipe', 'ignore']
		})
			.toString()
			.trim();
		return out || 'unversioned';
	} catch {
		return 'unversioned';
	}
}

function escapeHtml(value: string): string {
	return value
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#39;');
}

/** GitHub-style slug, so `#accounting-basics-for-shop-staff` links resolve as they do on GitHub. */
function slugify(text: string): string {
	return text
		.toLowerCase()
		.trim()
		.replace(/<[^>]*>/g, '')
		.replace(/[ -⁯⸀-⹿\\'!"#$%&()*+,./:;<=>?@[\]^`{|}~]/g, '')
		.replace(/\s/g, '-');
}

function plainText(value: string): string {
	return value.replace(/[*_`]/g, '').trim();
}

function discoverChapters(srcDir: string): Chapter[] {
	if (!existsSync(join(srcDir, 'README.md'))) {
		throw new Error(`Missing README.md in ${srcDir}`);
	}
	const numbered = readdirSync(srcDir)
		.filter((file) => /^\d{2}-.+\.md$/.test(file))
		.sort();
	const files = ['README.md', ...numbered];
	const chapters: Chapter[] = files.map((file) => {
		const num = file === 'README.md' ? 0 : Number.parseInt(file.slice(0, 2), 10);
		const id = `ch-${String(num).padStart(2, '0')}`;
		return {
			file,
			num,
			id,
			cls: file === 'README.md' ? 'chapter intro' : 'chapter',
			title: '',
			headings: []
		};
	});
	const nums = new Set(chapters.map((ch) => ch.num));
	if (nums.size !== chapters.length) {
		throw new Error(`Duplicate chapter numbers in ${srcDir}`);
	}
	return chapters;
}

function isExternal(href: string): boolean {
	return /^[a-z][a-z0-9+.-]*:/i.test(href);
}

function rewriteHref(href: string, chapter: Chapter, ctx: Ctx): string {
	if (isExternal(href)) return href;
	if (href.startsWith('#')) {
		const anchor = href.slice(1);
		return anchor ? `#${chapter.id}-${anchor}` : `#${chapter.id}`;
	}
	const hashAt = href.indexOf('#');
	const pathPart = hashAt === -1 ? href : href.slice(0, hashAt);
	const anchor = hashAt === -1 ? '' : href.slice(hashAt + 1);
	if (pathPart.endsWith('.md')) {
		const target = ctx.byFile.get(basename(pathPart));
		if (!target) {
			ctx.errors.push(`${chapter.file}: dead link to "${href}" (no such chapter)`);
			return href;
		}
		return anchor ? `#${target.id}-${anchor}` : `#${target.id}`;
	}
	const abs = resolve(ctx.srcDir, pathPart);
	if (!existsSync(abs)) {
		ctx.errors.push(`${chapter.file}: dead link to "${href}" (file not found)`);
		return href;
	}
	return pathToFileURL(abs).href + (anchor ? `#${anchor}` : '');
}

function rewriteImage(href: string, chapter: Chapter, ctx: Ctx): string {
	if (isExternal(href)) return href;
	const abs = resolve(ctx.srcDir, href);
	if (!existsSync(abs) || !statSync(abs).isFile()) {
		ctx.errors.push(`${chapter.file}: missing image "${href}"`);
		return href;
	}
	ctx.imageFiles.add(abs);
	return pathToFileURL(abs).href;
}

function renderChapter(chapter: Chapter, ctx: Ctx): string {
	const source = readFileSync(join(ctx.srcDir, chapter.file), 'utf8');
	const slugCounts = new Map<string, number>();
	const uniqueSlug = (text: string): string => {
		const base = slugify(text);
		const count = slugCounts.get(base) ?? 0;
		slugCounts.set(base, count + 1);
		return count === 0 ? base : `${base}-${count}`;
	};

	const marked = new Marked({ gfm: true }).use({
		walkTokens(token: Token) {
			if (token.type === 'link') {
				token.href = rewriteHref(token.href, chapter, ctx);
			} else if (token.type === 'image') {
				token.href = rewriteImage(token.href, chapter, ctx);
			}
		},
		renderer: {
			heading({ tokens, depth, text }: Tokens.Heading) {
				const id = `${chapter.id}-${uniqueSlug(text)}`;
				const label = plainText(text);
				chapter.headings.push({ depth, text: label, id });
				if (depth === 1 && !chapter.title) chapter.title = label;
				return `<h${depth} id="${id}">${this.parser.parseInline(tokens)}</h${depth}>\n`;
			},
			paragraph({ tokens }: Tokens.Paragraph) {
				const inner = this.parser.parseInline(tokens);
				const only = tokens.length === 1 ? tokens[0] : undefined;
				if (only?.type === 'image') {
					const caption = only.text.trim();
					const figcaption = caption ? `<figcaption>${escapeHtml(caption)}</figcaption>` : '';
					return `<figure>${inner}${figcaption}</figure>\n`;
				}
				return `<p>${inner}</p>\n`;
			},
			blockquote({ tokens }: Tokens.Blockquote) {
				const body = this.parser.parse(tokens);
				const caution = body.trimStart().startsWith(`<p><strong>${T.caution}</strong>`);
				return `<blockquote${caution ? ' class="caution"' : ''}>\n${body}</blockquote>\n`;
			}
		}
	});

	return marked.parse(source, { async: false });
}

function buildToc(chapters: Chapter[]): string {
	const items = chapters.map((ch) => {
		const subs = ch.headings
			.filter((h) => h.depth === 2)
			.map((h) => `<li><a href="#${h.id}">${escapeHtml(h.text)}</a></li>`)
			.join('');
		const label = ch.num === 0 ? T.introduction : ch.title;
		return `<li class="toc-chapter"><a href="#${ch.id}">${escapeHtml(label)}</a>${
			subs ? `<ul>${subs}</ul>` : ''
		}</li>`;
	});
	return `<nav class="toc" aria-label="${escapeHtml(T.contents)}"><h1>${escapeHtml(T.contents)}</h1><ol>${items.join('')}</ol></nav>`;
}

function buildCover(version: string, date: string): string {
	return `<section class="cover">
<h1 class="cover-title">${escapeHtml(T.title)}</h1>
<p class="cover-subtitle">${escapeHtml(T.subtitle)}</p>
<dl class="cover-meta">
<dt>${escapeHtml(T.version)}</dt><dd>${escapeHtml(version)}</dd>
<dt>${escapeHtml(T.built)}</dt><dd>${escapeHtml(date)}</dd>
</dl>
</section>`;
}

function assembleHtml(bodies: string[], chapters: Chapter[], cover: string, css: string): string {
	const sections = chapters.map(
		(ch, i) => `<section class="${ch.cls}" id="${ch.id}">\n${bodies[i]}</section>`
	);
	return `<!doctype html>
<html lang="${LANG}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(T.title)}</title>
<style>
${css}
@page {
	@bottom-left { content: '${T.title.replace(/'/g, "\\'")}'; }
	@bottom-right { content: ${T.pageCounter}; }
}
</style>
</head>
<body>
${cover}
${buildToc(chapters)}
${sections.join('\n')}
</body>
</html>
`;
}

/** Checks that every internal href has a target and that no id is declared twice. */
function checkIds(html: string): string[] {
	const errors: string[] = [];
	const ids = new Map<string, number>();
	for (const match of html.matchAll(/\sid="([^"]*)"/g)) {
		ids.set(match[1], (ids.get(match[1]) ?? 0) + 1);
	}
	for (const [id, count] of ids) {
		if (count > 1) errors.push(`duplicate id "${id}" (${count} times)`);
	}
	const seenMissing = new Set<string>();
	for (const match of html.matchAll(/href="#([^"]*)"/g)) {
		const target = match[1];
		if (!ids.has(target) && !seenMissing.has(target)) {
			seenMissing.add(target);
			errors.push(`dead internal link: #${target}`);
		}
	}
	return errors;
}

async function imagesLoaded(page: Page): Promise<string[]> {
	await page.waitForFunction(
		() => Array.from(document.images).every((img) => img.complete),
		undefined,
		{ timeout: 60_000 }
	);
	return page.evaluate(() =>
		Array.from(document.images)
			.filter((img) => img.naturalWidth === 0)
			.map((img) => img.getAttribute('src') ?? '(no src)')
	);
}

/**
 * Runs inside the page. Each original image is drawn on a canvas, downscaled to 1200px wide
 * and re-encoded as JPEG q=0.82. The original data URLs come from Node, because a canvas
 * cannot read file:// images.
 */
async function compressInPage(entries: [string, string][]): Promise<number> {
	const originals = new Map(entries);
	const cache = new Map<string, string>();
	let count = 0;
	for (const img of Array.from(document.images)) {
		const key = img.getAttribute('src') ?? '';
		const original = originals.get(key);
		if (!original) continue;
		let jpeg = cache.get(key);
		if (!jpeg) {
			const source = new Image();
			source.src = original;
			await source.decode();
			const width = Math.min(1200, source.naturalWidth);
			const height = Math.round((source.naturalHeight * width) / source.naturalWidth);
			const canvas = document.createElement('canvas');
			canvas.width = width;
			canvas.height = height;
			const context = canvas.getContext('2d');
			if (!context) throw new Error('2d canvas context unavailable');
			context.fillStyle = '#fff';
			context.fillRect(0, 0, width, height);
			context.drawImage(source, 0, 0, width, height);
			jpeg = canvas.toDataURL('image/jpeg', 0.82);
			cache.set(key, jpeg);
		}
		img.src = jpeg;
		await img.decode();
		count++;
	}
	return count;
}

function countPdfPages(pdf: Buffer): number {
	return (pdf.toString('latin1').match(/\/Type\s*\/Page\b/g) ?? []).length;
}

async function main(): Promise<void> {
	const opts = parseArgs(process.argv.slice(2));
	const strings = STRINGS[opts.lang];
	if (!strings) {
		throw new Error(`No cover/footer strings for --lang ${opts.lang}; add them to STRINGS`);
	}
	T = strings;
	LANG = opts.lang;
	const srcDir = opts.lang === 'en' ? MANUAL_DIR : join(MANUAL_DIR, opts.lang);
	if (!existsSync(srcDir)) throw new Error(`Manual source folder not found: ${srcDir}`);

	const outPath = resolve(
		ROOT,
		opts.out ??
			(opts.lang === 'en'
				? 'docs/manual/build/admin-manual.pdf'
				: `docs/manual/build/admin-manual-${opts.lang}.pdf`)
	);
	const outDir = dirname(outPath);
	mkdirSync(outDir, { recursive: true });
	const htmlPath = outPath.replace(/\.pdf$/i, '') + '.html';

	const chapters = discoverChapters(srcDir);
	const ctx: Ctx = {
		srcDir,
		chapters,
		byFile: new Map(chapters.map((ch) => [ch.file, ch])),
		errors: [],
		imageFiles: new Set()
	};

	const bodies = chapters.map((ch) => renderChapter(ch, ctx));
	const version = gitVersion();
	const date = new Date().toISOString().slice(0, 10);
	const css = readFileSync(PRINT_CSS, 'utf8');
	const html = assembleHtml(bodies, chapters, buildCover(version, date), css);
	writeFileSync(htmlPath, html);

	const errors = [...ctx.errors, ...checkIds(html)];
	if (errors.length > 0) {
		console.error(`Manual build failed with ${errors.length} error(s):`);
		for (const error of errors) console.error(`  - ${error}`);
		process.exitCode = 1;
		return;
	}

	const browser = await chromium.launch();
	try {
		const page = await browser.newPage();
		await page.goto(pathToFileURL(htmlPath).href, { waitUntil: 'load' });

		const broken = await imagesLoaded(page);
		if (broken.length > 0) {
			console.error(`Images failed to load (${broken.length}):`);
			for (const src of broken) console.error(`  - ${src}`);
			process.exitCode = 1;
			return;
		}

		if (opts.compress) {
			const entries: [string, string][] = [...ctx.imageFiles].map((abs) => {
				const ext = abs.split('.').pop()?.toLowerCase() ?? 'png';
				const mime = `image/${ext === 'jpg' ? 'jpeg' : ext}`;
				const data = readFileSync(abs).toString('base64');
				return [pathToFileURL(abs).href, `data:${mime};base64,${data}`];
			});
			const compressed = await page.evaluate(compressInPage, entries);
			console.log(`Compressed ${compressed} screenshot(s)`);
			const brokenAfter = await imagesLoaded(page);
			if (brokenAfter.length > 0) {
				console.error(`Compressed images failed to load: ${brokenAfter.join(', ')}`);
				process.exitCode = 1;
				return;
			}
		}

		// Page size, margins and the footer come from the @page rules in print.css.
		const pdf = await page.pdf({
			path: outPath,
			format: 'A4',
			printBackground: true,
			outline: true,
			tagged: true,
			preferCSSPageSize: true
		});
		const sizeMb = (pdf.length / (1024 * 1024)).toFixed(2);
		console.log(`Wrote ${outPath}`);
		console.log(`Pages: ${countPdfPages(pdf)}, size: ${sizeMb} MB`);
	} finally {
		await browser.close();
	}
}

main().catch((error: unknown) => {
	console.error(error instanceof Error ? error.message : error);
	process.exitCode = 1;
});
