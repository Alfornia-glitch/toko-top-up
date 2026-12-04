import type { Account, BetterAuthOptions, GenericEndpointContext } from 'better-auth';
import { getOAuthState } from 'better-auth/api';

/**
 * Google sign-in for an email that already has an unverified password account.
 *
 * Self-registered users stay unverified, so linking on the email alone would let someone who
 * pre-registered the address with their own password share the account with its real owner
 * (pre-account hijacking). Two policies:
 * - Gmail addresses: Google is the mailbox provider, so the Google user owns the email. The link
 *   goes through and the old password login and every session are removed.
 * - Other addresses: the implicit link is refused with `account_not_linked`; the login page asks
 *   for the password and links Google explicitly (`linkSocial`).
 */

type ValidateUserInfo = NonNullable<NonNullable<BetterAuthOptions['user']>['validateUserInfo']>;

const GOOGLE_MAILBOX_DOMAINS = ['gmail.com', 'googlemail.com'];

function isGoogleMailbox(email: string): boolean {
	const domain = email.toLowerCase().split('@').at(-1);
	return !!domain && GOOGLE_MAILBOX_DOMAINS.includes(domain);
}

/**
 * True when Google is about to be attached to an unverified user by email match alone. Explicit
 * `linkSocial` flows carry `link` in the OAuth state (the owner signed in first) and are excluded.
 */
async function isImplicitUnverifiedLink(ctx: GenericEndpointContext, userId: string) {
	const state = await getOAuthState();
	if (state?.link) return false;

	const user = await ctx.context.internalAdapter.findUserById(userId);
	return !!user && !user.emailVerified;
}

export const guardImplicitGoogleLink: ValidateUserInfo = async ({ user, source }, ctx) => {
	if (source.action !== 'link-account' || source.method !== 'oauth') return;
	if (source.oauth?.providerId !== 'google') return;
	if (typeof user.id !== 'string' || typeof user.email !== 'string') return;
	if (isGoogleMailbox(user.email)) return;

	if (await isImplicitUnverifiedLink(ctx, user.id)) return { error: 'account_not_linked' };
};

/** Runs before better-auth marks the email verified, so the user still reads as unverified. */
export async function claimForGmailOwner(account: Account, ctx: GenericEndpointContext | null) {
	if (!ctx || account.providerId !== 'google') return;
	if (!(await isImplicitUnverifiedLink(ctx, account.userId))) return;

	const user = await ctx.context.internalAdapter.findUserById(account.userId);
	if (!user || !isGoogleMailbox(user.email)) return;

	const { internalAdapter } = ctx.context;
	const accounts = await internalAdapter.findAccounts(account.userId);
	for (const existing of accounts) {
		if (existing.providerId === 'credential') await internalAdapter.deleteAccount(existing.id);
	}
	await internalAdapter.deleteUserSessions(account.userId);

	console.info(JSON.stringify({ event: 'auth.gmail_owner_claimed', userId: account.userId }));
}
