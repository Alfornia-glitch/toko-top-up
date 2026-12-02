// The landing page is server-rendered: its content is public and identical for every visitor, so
// crawlers get the full markup. The root layout keeps `ssr = false`, and this page-level option
// overrides it for `/` only, so every other route stays an SPA shell.
export const ssr = true;
export const prerender = false;
