<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { goto } from '$app/navigation';
	import AuthShell from '#lib/frontend/components/auth/AuthShell.svelte';
	import * as Field from '#lib/frontend/components/ui/field/index.ts';
	import { Input } from '#lib/frontend/components/ui/input/index.ts';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import { Spinner } from '#lib/frontend/components/ui/spinner/index.ts';
	import { authClient, authErrorMessage } from '#frontend/modules/auth/index.ts';

	let email = $state('');
	let loading = $state(false);
	let sent = $state(false);
	let error = $state('');

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		error = '';
		sent = false;
		loading = true;

		try {
			const { error: authError } = await authClient.requestPasswordReset({
				email,
				redirectTo: `${window.location.origin}/reset-password`
			});

			if (authError) {
				error = authErrorMessage(authError);
				return;
			}

			sent = true;
		} catch (err) {
			error = authErrorMessage(err);
		} finally {
			loading = false;
		}
	}
</script>

<AuthShell title={m.auth_forgot_title()} description={m.auth_forgot_description()}>
	<form class="grid gap-4" onsubmit={handleSubmit}>
		<Field.Group>
			<Field.Field>
				<Field.Label for="email">{m.common_email()}</Field.Label>
				<Input
					class="h-10 sm:h-8"
					id="email"
					type="email"
					placeholder={m.auth_email_placeholder()}
					autocomplete="email"
					bind:value={email}
					required
				/>
			</Field.Field>
		</Field.Group>
		{#if sent}
			<p class="text-sm text-muted-foreground" role="status">
				{m.auth_forgot_sent()}
			</p>
		{/if}
		{#if error}
			<Field.Error>{error}</Field.Error>
		{/if}
		<div class="grid gap-2">
			<Button type="submit" class="h-10 w-full sm:h-8" disabled={loading}>
				{#if loading}
					<Spinner />
				{/if}
				{m.auth_forgot_submit()}
			</Button>
			<Button
				type="button"
				variant="outline"
				class="h-10 w-full sm:h-8"
				onclick={() => goto('/login')}
			>
				{m.auth_back_to_login()}
			</Button>
		</div>
	</form>
</AuthShell>
