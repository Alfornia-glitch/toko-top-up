import { betterAuth } from 'better-auth';
import { admin } from 'better-auth/plugins';
import { adminAc, userAc } from 'better-auth/plugins/admin/access';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { sveltekitCookies } from 'better-auth/svelte-kit';
import { getRequestEvent } from '$app/server';
import { dev } from '$app/env';
import {
	BETTER_AUTH_SECRET,
	BETTER_AUTH_URL,
	GOOGLE_CLIENT_ID,
	GOOGLE_CLIENT_SECRET
} from '$app/env/private';
import { db, dbProvider } from '#db';
import { claimForGmailOwner, guardImplicitGoogleLink } from './account-linking.ts';

const google =
	GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET
		? { google: { clientId: GOOGLE_CLIENT_ID, clientSecret: GOOGLE_CLIENT_SECRET } }
		: undefined;

/** better-auth appends `/api/auth` verbatim, so a trailing slash would break its route matching. */
const baseURL = new URL(BETTER_AUTH_URL).origin;

/**
 * In dev the app is reached on localhost and through an ngrok tunnel (for OAuth), so the base URL
 * follows the request host. ngrok forwards over plain http, so its `x-forwarded-proto` is trusted.
 */
const devBaseURL = {
	allowedHosts: [
		'localhost:*',
		'127.0.0.1:*',
		'*.ngrok-free.dev',
		'*.ngrok-free.app',
		new URL(BETTER_AUTH_URL).host
	],
	protocol: 'auto' as const,
	fallback: baseURL
};

export const auth = betterAuth({
	secret: BETTER_AUTH_SECRET,
	baseURL: dev ? devBaseURL : baseURL,
	...(dev ? { advanced: { trustedProxyHeaders: true } } : {}),
	database: drizzleAdapter(db, { provider: dbProvider === 'postgres' ? 'pg' : 'sqlite' }),
	emailAndPassword: { enabled: true },
	...(google ? { socialProviders: google } : {}),
	// Unverified accounts may be linked; account-linking.ts decides who keeps them.
	account: { accountLinking: { enabled: true, requireLocalEmailVerified: false } },
	user: { validateUserInfo: guardImplicitGoogleLink },
	databaseHooks: { account: { create: { after: claimForGmailOwner } } },
	plugins: [
		admin({
			defaultRole: 'customer',
			adminRoles: ['admin', 'superadmin'],
			roles: { customer: userAc, admin: adminAc, superadmin: adminAc }
		}),
		sveltekitCookies(getRequestEvent)
	]
});
