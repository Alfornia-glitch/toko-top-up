# Plan: compile the admin manual into a PDF

Goal: one command, `pnpm run manual:pdf`, turns `docs/manual/*.md` and `docs/manual/screenshots/*.png` into `docs/manual/build/admin-manual.pdf`. The output is A4, with a cover page, a clickable table of contents, PDF bookmarks, page numbers and every screenshot.

## What the machine has today

| Tool                                          | Status                                                  |
| --------------------------------------------- | ------------------------------------------------------- |
| pandoc, LaTeX, wkhtmltopdf, WeasyPrint, Typst | Not installed                                           |
| Playwright 1.65 plus Chromium                 | Installed; `page.pdf()` supports `outline` and `tagged` |
| Markdown parser (marked, markdown-it)         | Not installed                                           |
| Image tools (sharp, Pillow, pngquant)         | Not installed                                           |

Decision: render Markdown to HTML in Node, then print it with the Chromium that Playwright already ships. Pandoc plus LaTeX would add more than 1 GB of system packages for no extra benefit. Chromium prints the HTML and CSS the manual needs, and Netlify and CI already have it through Playwright.

## Pipeline

```
README.md + 01…08.md ──marked──▶ HTML fragments ──merge──▶ manual.html (+ print.css)
                                                              │
                                    Playwright Chromium ◀─────┘ file:// URL
                                              │ page.pdf({ format:'A4', outline:true, tagged:true,
                                              ▼            displayHeaderFooter:true })
                                    docs/manual/build/admin-manual.pdf
```

## Steps

1. **Dependency.** Run `pnpm add -D marked@<current pinned>`: one package with no dependencies, and GFM tables built in. Nothing else is needed.
2. **Script: `scripts/build-manual-pdf.ts`**, run through `tsx` like the other scripts. Add a `"manual:pdf"` entry to `package.json`.
   - Read the files in a fixed order: README first (it becomes the introduction), then `01`…`08`.
   - Give each chapter's HTML a `<section id="ch-01">` wrapper. Prefix heading ids with the chapter number, so a repeated "Common questions" gets a unique anchor in each chapter.
   - **Rewrite links.** `02-orders-payments-returns.md` becomes `#ch-02`, and `file.md#anchor` becomes `#ch-NN-anchor`. Report a dead internal link as an error and exit with a non-zero code.
   - **Rewrite images.** `screenshots/x.png` becomes an absolute `file://` URL. Report a missing image as an error.
   - **Generate the cover page:** title, "Admin & Superadmin Manual", version from `git describe --always`, and build date.
   - **Generate the TOC** from H1 and H2 as `<a href="#…">` links. Chromium keeps internal links clickable in the PDF. Printed page numbers in the TOC are left out on purpose, because Chromium cannot compute them in one pass. The PDF bookmark pane (`outline: true`) covers navigation instead.
   - Open the file with `page.goto('file://…')`, wait until every `<img>` has loaded (`img.complete && naturalWidth > 0`, and fail if not), then run `page.pdf(...)`.
   - Header and footer templates: manual title on the left, "Page X of Y" on the right, and margins of 18 mm top/bottom and 15 mm sides.
3. **Print stylesheet: `docs/manual/pdf/print.css`.**
   - `@page { size: A4 }`, body font Inter (already in `static/`) at 10.5 pt, and a monospace font for code.
   - `section.chapter { break-before: page }`, and `h2, h3 { break-after: avoid }`.
   - `table, figure, blockquote, pre { break-inside: avoid }` (allowed to break if longer than a page), with header rows repeated through `thead { display: table-header-group }`.
   - **Screenshots:** `max-width: 100%; max-height: 235mm; object-fit: contain; border: 1px solid #ddd`, with a figure caption from the alt text. Three screenshots are taller than 2,700 px (`admin-accounting-accounts`, `super-seo`, `super-theme`). The height cap scales them down to fit on one page instead of splitting them across pages.
   - **Caution blockquotes** (lines that start with `**Caution:**`) get an amber left border and a light tint. Use print-safe colours with no dark-mode rules.
   - Wide tables: `font-size: 9pt`, with word-break on long cells.
4. **Output and git.** Write to `docs/manual/build/`, and add `docs/manual/build/` to `.gitignore`. The PDF is a build artefact. It gets attached to releases or shared directly, not committed.
5. **Size.** The PNGs total 8.5 MB, and Chromium embeds them losslessly, so expect a PDF of about 9 to 10 MB. That is fine to email or share. If smaller is wanted, there is an optional `--compress` flag: before printing, load each PNG into a page `<canvas>`, downscale it to 1,200 px wide, re-encode it as JPEG at quality 82 into a data URL, and inject that. This needs no new dependency. Expected size: about 3 to 4 MB.
6. **Verification**, done by the script and once by hand:
   - The script exits with a non-zero code on a missing image, a dead link or an image that fails to load.
   - Open the PDF and check the cover, the TOC links, the bookmarks, a page break before each chapter, the three tall screenshots on single pages, table headers repeated across pages, and the caution boxes.
   - Run `pnpm run lint` and `pnpm run check` for the new script. Run Prettier on the CSS.

## Optional, later

- **Indonesian edition:** translate the chapters into `docs/manual/id/`, retake the screenshots with the `id` locale cookie, and run the same script with `--lang id`.
- **Netlify or CI:** build the PDF in a CI job and upload it as an artifact. Keep it out of the Netlify site build, which does not need it.
- **TOC page numbers:** a two-pass build (print once, read the heading pages with `pdfjs-dist`, then inject the numbers and print again). Only worth it if a printed copy is required.

## Effort

About 150 lines of TypeScript and 120 lines of CSS, roughly 1 to 2 hours including a visual pass over the PDF.
