import { m } from '#lib/paraglide/messages.js';
import { goto } from '$app/navigation';
import { createAuthClient } from 'better-auth/svelte';
import { adminClient } from 'better-auth/client/plugins';
import { wishlist } from '#lib/frontend/modules/account/index.ts';

export const authClient = createAuthClient({ plugins: [adminClient()] });

function knownErrorMessage(code: string): string | undefined {
	switch (code) {
		case 'INVALID_EMAIL_OR_PASSWORD':
			return m.components_auth_invalid_credentials();
		case 'INVALID_EMAIL':
			return m.components_auth_invalid_email();
		case 'INVALID_PASSWORD':
			return m.components_auth_invalid_password();
		case 'PASSWORD_TOO_SHORT':
			return m.components_auth_password_too_short();
		case 'USER_ALREADY_EXISTS':
		case 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL':
			return m.components_auth_user_exists();
		default:
			return undefined;
	}
}

/** Message for the `?error=` code better-auth appends when a Google sign-in or link fails. */
export function oauthErrorMessage(code: string): string {
	switch (code) {
		case 'email_does_not_match':
			return m.components_auth_link_email_mismatch();
		case 'unable_to_link_account':
		case 'account_already_linked_to_different_user':
			return m.components_auth_link_failed();
		default:
			return m.components_auth_google_unavailable();
	}
}

/** Where better-auth sends a failed Google sign-in or link, keeping the post-login target. */
export function oauthErrorURL(redirectTo: string): string {
	return `/login?redirectTo=${encodeURIComponent(redirectTo)}`;
}

export function safeRedirect(target: string | null | undefined, fallback = '/'): string {
	if (target && target.startsWith('/') && !target.startsWith('//')) {
		return target;
	}

	return fallback;
}

export function authErrorMessage(error: unknown, fallback?: string): string {
	const defaultMessage = fallback ?? m.components_auth_generic_error();
	if (!error) return defaultMessage;

	const code =
		typeof error === 'object' && error !== null && 'error' in error
			? (error as { error?: { code?: string } }).error?.code
			: undefined;

	const known = code ? knownErrorMessage(code) : undefined;
	if (known) return known;

	if (error instanceof Error && error.message) {
		return error.message;
	}

	if (typeof error === 'object' && error !== null && 'message' in error) {
		const message = (error as { message?: unknown }).message;
		if (typeof message === 'string' && message) return message;
	}

	return defaultMessage;
}

export async function signOutUser(redirectTo = '/login'): Promise<void> {
	await authClient.signOut();
	wishlist.reset();
	await goto(redirectTo, { replaceState: true });
}
