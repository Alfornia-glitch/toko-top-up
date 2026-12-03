<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import AuthShell from '#lib/frontend/components/auth/AuthShell.svelte';
	import PasswordField from '#lib/frontend/components/auth/PasswordField.svelte';
	import SocialButtons from '#lib/frontend/components/auth/SocialButtons.svelte';
	import * as Field from '#lib/frontend/components/ui/field/index.ts';
	import { Input } from '#lib/frontend/components/ui/input/index.ts';
	import { Checkbox } from '#lib/frontend/components/ui/checkbox/index.ts';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import { Spinner } from '#lib/frontend/components/ui/spinner/index.ts';
	import { authClient, authErrorMessage, safeRedirect } from '#frontend/modules/auth/index.ts';
	import { site } from '#lib/frontend/modules/commerce/site.svelte.ts';

	const session = authClient.useSession();
	const redirectTo = safeRedirect(page.url.searchParams.get('redirectTo'));

	let email = $state('');
	let password = $state('');
	let remember = $state(false);
	let loading = $state(false);
	let error = $state('');

	$effect(() => {
		if (!$session.isPending && $session.data) {
			void goto(redirectTo, { replaceState: true });
		}
	});

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		error = '';
		loading = true;

		try {
			const { error: authError } = await authClient.signIn.email({
				email,
				password,
				rememberMe: remember
			});

			if (authError) {
				error = authErrorMessage(authError);
				return;
			}

			await goto(redirectTo, { replaceState: true });
		} catch (err) {
			error = authErrorMessage(err);
		} finally {
			loading = false;
		}
	}
</script>

<AuthShell title={m.auth_login_title()} description={m.auth_login_description()}>
	<div class="grid gap-6">
		<form class="grid gap-4" onsubmit={handleSubmit}>
			<Field.Group>
				<Field.Field>
					<Field.Label for="email">{m.common_email()}</Field.Label>
					<Input
						class="h-11 md:h-8"
						id="email"
						type="email"
						placeholder={m.auth_email_placeholder()}
						autocomplete="email"
						bind:value={email}
						required
					/>
				</Field.Field>
				<PasswordField
					id="password"
					label={m.common_password()}
					bind:value={password}
					placeholder={m.auth_password_placeholder()}
					autocomplete="current-password"
				/>
			</Field.Group>
			{#if error}
				<Field.Error>{error}</Field.Error>
			{/if}
			<div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
				<div class="flex items-center gap-2">
					<Checkbox id="remember" bind:checked={remember} />
					<Field.Label for="remember" class="font-normal text-muted-foreground">
						{m.auth_login_remember_me()}
					</Field.Label>
				</div>
				<a href="/forgot-password" class="text-sm font-medium underline-offset-4 hover:underline">
					{m.auth_forgot_title()}
				</a>
			</div>
			<Button type="submit" class="h-11 w-full md:h-8" disabled={loading}>
				{#if loading}
					<Spinner />
					{m.auth_login_submitting()}
				{:else}
					{m.auth_login_submit({ store: site.storeName })}
				{/if}
			</Button>
		</form>
		<SocialButtons callbackURL={redirectTo} />
	</div>

	{#snippet footer()}
		<p class="text-sm text-muted-foreground">
			{m.auth_login_new_here()}
			<a href="/signup" class="font-medium text-foreground underline-offset-4 hover:underline">
				{m.auth_login_create_account()}
			</a>
		</p>
	{/snippet}
</AuthShell>
