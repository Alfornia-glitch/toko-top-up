# sv

Everything you need to build a Svelte project, powered by [`sv`](https://github.com/sveltejs/cli).

## Developing

Requires Node >= 22.22.2 and pnpm. Install dependencies from this directory and start the dev server:

```sh
pnpm install
pnpm run dev

# or start the server and open the app in a new browser tab
pnpm run dev --open
```

## Building

The build uses `@sveltejs/adapter-netlify`, which writes the server function to `.netlify/v1/` and static assets to `build/`:

```sh
pnpm run build
pnpm run preview
```

## Deploying (Netlify)

The app deploys to Netlify from git (`netlify.toml`: `pnpm run build`, publish `build`, Node 22).

Use the Supabase profile (`env.supabase.example`) in the Netlify site settings. SQLite needs a persistent disk, and Netlify's function filesystem is ephemeral. Set `DB_PROVIDER=postgres`, `STORAGE_PROVIDER=supabase`, `DATABASE_URL`, the `SUPABASE_*` variables, `BETTER_AUTH_SECRET`, and `BETTER_AUTH_URL` (the public Netlify origin). Make sure the variables are available to Functions (runtime), not only to builds.

Run `pnpm run db:push` once against the Supabase database from a local machine. The build does not migrate.

The VPS profile (SQLite + RustFS) is not supported on Netlify, but runs on any Node host.

## Payments

Orders start `pending`. Two ways to pay:

- **Manual settlement** (always available): the buyer picks cash, bank transfer or other, and an admin marks the payment received on the order page.
- **iPaymu** (virtual account, QRIS, e-wallet): the buyer is redirected to the iPaymu page and the order is settled by iPaymu's callback.

Setup for iPaymu:

1. Set the store currency to `IDR` (the gateway is offered only for IDR stores). The seed uses `USD`.
2. Set `IPAYMU_VA` and `IPAYMU_API_KEY` (from the iPaymu dashboard). Until both are set, iPaymu is hidden at checkout and the super admin integrations page shows it as not configured.
3. Keep `IPAYMU_SANDBOX=true` for the sandbox. Set it to `false` for production.
4. Set `PUBLIC_BASE_URL` to the public origin if it differs from `BETTER_AUTH_URL` or `ORIGIN`. Return and notify URLs are built from it.
5. In the iPaymu dashboard, set the callback URL to `<public origin>/api/payments/ipaymu/notify` and the callback content type to **`application/json`**. Form-encoded callbacks are rejected by SvelteKit's CSRF check before they reach the app.

The callback is verified with the `X-Signature` header (HMAC keyed by the VA), so the route is not behind the login. An iPaymu payment is settled only by its callback; the return page (`/checkout/return`) only reads the state. Admins still settle manual payments by hand.
