<script lang="ts">
	import { onMount } from 'svelte';
	import { ImagePlus, Pencil, Plus, Trash2 } from '@lucide/svelte';
	import DataTable, { type DataTableColumn } from '#lib/frontend/components/admin/DataTable.svelte';
	import MediaPicker from '#lib/frontend/components/admin/MediaPicker.svelte';
	import * as Dialog from '#lib/frontend/components/ui/dialog/index.ts';
	import * as AlertDialog from '#lib/frontend/components/ui/alert-dialog/index.ts';
	import * as Field from '#lib/frontend/components/ui/field/index.ts';
	import { Button } from '#lib/frontend/components/ui/button/index.ts';
	import { Input } from '#lib/frontend/components/ui/input/index.ts';
	import { Textarea } from '#lib/frontend/components/ui/textarea/index.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { errorMessage } from '#lib/frontend/i18n/index.ts';
	import { formatDateTime } from '#lib/frontend/modules/commerce/format.ts';
	import {
		STORE_LOGO_FOLDER,
		STORE_NAME_MAX_LENGTH,
		site
	} from '#lib/frontend/modules/commerce/site.svelte.ts';
	import {
		CONTACT_LIMITS,
		isContactEmail,
		isContactPhone,
		type StoreContact
	} from '#shared/contact.ts';

	type SettingRow = {
		key: string;
		valueJson: unknown;
		updatedBy: string | null;
		updatedAt: string;
	};

	const columns = $derived<DataTableColumn[]>([
		{ key: 'key', label: m.admin_super_settings_col_key(), mobile: 'title' },
		{
			key: 'valueJson',
			label: m.admin_super_settings_col_value(),
			class: 'max-w-md whitespace-normal',
			mobile: 'meta'
		},
		{ key: 'updatedAt', label: m.admin_super_col_updated(), mobile: 'meta' },
		{ key: 'actions', label: '', class: 'text-right', mobile: 'actions' }
	]);

	let settings = $state<SettingRow[]>([]);
	let loading = $state(true);
	let error = $state('');

	let dialogOpen = $state(false);
	let editingKey = $state<string | null>(null);
	let formKey = $state('');
	let formValue = $state('{}');
	let formError = $state('');
	let saving = $state(false);

	let deleteOpen = $state(false);
	let deletingKey = $state<string | null>(null);
	let deleteConfirm = $state('');
	let deleting = $state(false);

	const canDelete = $derived(deletingKey !== null && deleteConfirm.trim() === deletingKey);

	function stringify(value: unknown) {
		return JSON.stringify(value, null, 2) ?? 'null';
	}

	onMount(() => {
		void loadSettings();
		void loadStoreIdentity();
	});

	let storeNameInput = $state('');
	let storeLogoUrl = $state<string | null>(null);
	/** Media id picked from the library; `undefined` keeps the stored logo and `null` removes it. */
	let pendingLogoId = $state<string | null | undefined>(undefined);
	let storePickerOpen = $state(false);
	let storeSaving = $state(false);
	let storeSaved = $state(false);
	let storeError = $state('');

	async function loadStoreIdentity() {
		await site.load();
		storeNameInput = site.storeName;
		storeLogoUrl = site.logoUrl;
		pendingLogoId = undefined;
		syncContact();
	}

	type ContactField = keyof StoreContact;
	const CONTACT_FIELDS: ContactField[] = ['address1', 'address2', 'phone', 'email'];

	let contactForm = $state<StoreContact>({ address1: '', address2: '', phone: '', email: '' });
	/** The saved values; the form is dirty when it differs. */
	let contactBaseline = $state<StoreContact | null>(null);
	let contactFieldErrors = $state<Partial<Record<ContactField, string>>>({});
	let contactSaving = $state(false);
	let contactSaved = $state(false);
	let contactError = $state('');
	const contactDirty = $derived(
		contactBaseline !== null &&
			CONTACT_FIELDS.some((field) => contactForm[field].trim() !== contactBaseline![field])
	);

	/** Copies the stored contact (already resolved by the server) into the form. */
	function syncContact() {
		contactBaseline = { ...site.contact };
		contactForm = { ...site.contact };
		contactFieldErrors = {};
	}

	function validateContact(values: StoreContact): Partial<Record<ContactField, string>> {
		const errors: Partial<Record<ContactField, string>> = {};
		for (const field of ['address1', 'address2'] as const) {
			if (values[field].length > CONTACT_LIMITS.address) {
				errors[field] = m.admin_super_contact_too_long({ max: CONTACT_LIMITS.address });
			}
		}
		if (values.phone.length > CONTACT_LIMITS.phone) {
			errors.phone = m.admin_super_contact_too_long({ max: CONTACT_LIMITS.phone });
		} else if (!isContactPhone(values.phone)) {
			errors.phone = m.admin_super_contact_phone_invalid();
		}
		if (values.email.length > CONTACT_LIMITS.email) {
			errors.email = m.admin_super_contact_too_long({ max: CONTACT_LIMITS.email });
		} else if (!isContactEmail(values.email)) {
			errors.email = m.admin_super_contact_email_invalid();
		}
		return errors;
	}

	async function saveContact(event: SubmitEvent) {
		event.preventDefault();
		contactError = '';
		contactSaved = false;

		const values: StoreContact = {
			address1: contactForm.address1.trim(),
			address2: contactForm.address2.trim(),
			phone: contactForm.phone.trim(),
			email: contactForm.email.trim()
		};
		const errors = validateContact(values);
		contactFieldErrors = errors;
		if (Object.keys(errors).length > 0) return;

		contactSaving = true;

		try {
			const response = await fetch('/api/admin/super/contact', {
				method: 'PUT',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify(values)
			});
			const payload = await response.json().catch(() => ({}));

			if (!response.ok) {
				// The server reports field errors by name; show the generic field message on each.
				if (payload.details && typeof payload.details === 'object') {
					const serverErrors: Partial<Record<ContactField, string>> = {};
					for (const field of CONTACT_FIELDS) {
						if (field in payload.details)
							serverErrors[field] = m.admin_super_contact_field_invalid();
					}
					contactFieldErrors = serverErrors;
					contactError = m.admin_super_contact_save_failed();
					return;
				}
				throw payload;
			}

			contactSaved = true;
			await site.load();
			syncContact();
		} catch (err) {
			contactError = errorMessage(err, 'admin_super_contact_save_failed');
		} finally {
			contactSaving = false;
		}
	}

	function pickLogo(asset: { id: string; url: string }) {
		pendingLogoId = asset.id;
		storeLogoUrl = asset.url;
		storeSaved = false;
	}

	function removeLogo() {
		pendingLogoId = null;
		storeLogoUrl = null;
		storeSaved = false;
	}

	async function saveStoreIdentity(event: SubmitEvent) {
		event.preventDefault();
		storeError = '';
		storeSaved = false;

		const storeName = storeNameInput.trim();
		if (!storeName || storeName.length > STORE_NAME_MAX_LENGTH) {
			storeError = m.admin_super_store_name_invalid();
			return;
		}

		storeSaving = true;

		try {
			const response = await fetch('/api/admin/super/store-identity', {
				method: 'PUT',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ storeName, logoMediaId: pendingLogoId })
			});
			const payload = await response.json().catch(() => ({}));

			if (!response.ok) throw payload;

			storeSaved = true;
			await loadStoreIdentity();
		} catch (err) {
			storeError = errorMessage(err, 'admin_super_store_save_failed');
		} finally {
			storeSaving = false;
		}
	}

	async function loadSettings() {
		loading = true;
		error = '';

		try {
			const response = await fetch('/api/admin/super/settings');
			const payload = await response.json().catch(() => ({}));

			if (!response.ok) throw payload;

			settings = payload.data ?? [];
		} catch (err) {
			error = errorMessage(err, 'admin_super_settings_load_failed');
		} finally {
			loading = false;
		}
	}

	function openCreate() {
		editingKey = null;
		formKey = '';
		formValue = '{}';
		formError = '';
		dialogOpen = true;
	}

	function openEdit(row: Record<string, unknown>) {
		const item = settings.find((setting) => setting.key === String(row.key));
		if (!item) return;

		editingKey = item.key;
		formKey = item.key;
		formValue = stringify(item.valueJson);
		formError = '';
		dialogOpen = true;
	}

	function openDelete(row: Record<string, unknown>) {
		const item = settings.find((setting) => setting.key === String(row.key));
		if (!item) return;

		deletingKey = item.key;
		deleteConfirm = '';
		error = '';
		deleteOpen = true;
	}

	async function saveSetting(event: SubmitEvent) {
		event.preventDefault();
		formError = '';

		const key = formKey.trim();
		if (!key) {
			formError = m.admin_super_settings_key_required();
			return;
		}

		let parsed: unknown;
		try {
			parsed = JSON.parse(formValue);
		} catch {
			formError = m.admin_super_settings_invalid_json();
			return;
		}

		saving = true;

		try {
			const response = await fetch('/api/admin/super/settings', {
				method: 'PUT',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ [key]: parsed })
			});
			const payload = await response.json().catch(() => ({}));

			if (!response.ok) throw payload;

			dialogOpen = false;
			await loadSettings();
		} catch (err) {
			formError = errorMessage(err, 'admin_super_settings_save_failed');
		} finally {
			saving = false;
		}
	}

	async function deleteSetting() {
		if (!deletingKey || !canDelete) return;

		deleting = true;
		error = '';

		try {
			const response = await fetch(`/api/admin/super/settings/${encodeURIComponent(deletingKey)}`, {
				method: 'DELETE'
			});
			const payload = await response.json().catch(() => ({}));

			if (!response.ok) throw payload;

			deleteOpen = false;
			deletingKey = null;
			await loadSettings();
		} catch (err) {
			error = errorMessage(err, 'admin_super_settings_delete_failed');
		} finally {
			deleting = false;
		}
	}

	const layoutOptions = $derived([
		{
			value: 'regular',
			label: m.admin_super_settings_layout_regular_label(),
			description: m.admin_super_settings_layout_regular_desc()
		},
		{
			value: 'topup',
			label: m.admin_super_settings_layout_topup_label(),
			description: m.admin_super_settings_layout_topup_desc()
		}
	] as const);

	const currentLayout = $derived(
		settings.find((setting) => setting.key === 'storefrontLayout')?.valueJson === 'topup'
			? 'topup'
			: 'regular'
	);

	let layoutSaving = $state(false);

	async function saveLayout(value: 'regular' | 'topup') {
		if (value === currentLayout || layoutSaving) return;

		layoutSaving = true;
		error = '';

		try {
			const response = await fetch('/api/admin/super/settings', {
				method: 'PUT',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ storefrontLayout: value })
			});
			const payload = await response.json().catch(() => ({}));

			if (!response.ok) throw payload;

			await loadSettings();
		} catch (err) {
			error = errorMessage(err, 'admin_super_settings_layout_save_failed');
		} finally {
			layoutSaving = false;
		}
	}
</script>

<div class="space-y-6">
	<div class="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-start md:justify-between">
		<div>
			<h1 class="text-xl font-semibold tracking-tight md:text-2xl">{m.common_settings()}</h1>
			<p class="text-sm text-muted-foreground">
				{m.admin_super_settings_subtitle()}
			</p>
		</div>
		<Button onclick={openCreate} class="h-10 w-full md:h-9 md:w-auto">
			<Plus class="size-4" />
			{m.admin_super_settings_new()}
		</Button>
	</div>

	{#if error}
		<div
			class="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
		>
			{error}
		</div>
	{/if}

	<section
		class="space-y-4 rounded-xl border bg-card p-4 md:rounded-lg"
		aria-labelledby="store-identity-heading"
	>
		<div>
			<h2 id="store-identity-heading" class="text-base font-medium">
				{m.admin_super_store_title()}
			</h2>
			<p class="text-sm text-muted-foreground">
				{m.admin_super_store_desc()}
			</p>
		</div>

		<form class="grid gap-4 sm:max-w-xl" onsubmit={saveStoreIdentity}>
			<Field.Group>
				<Field.Field>
					<Field.Label for="store-name">{m.admin_super_store_name_label()}</Field.Label>
					<Input
						id="store-name"
						bind:value={storeNameInput}
						maxlength={STORE_NAME_MAX_LENGTH}
						required
					/>
					<Field.Description>{m.admin_super_store_name_hint()}</Field.Description>
				</Field.Field>

				<Field.Field>
					<Field.Label for="store-logo-choose">{m.admin_super_store_logo_label()}</Field.Label>
					<div class="flex items-center gap-4">
						<div
							class="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted/40"
						>
							{#if storeLogoUrl}
								<img
									src={storeLogoUrl}
									alt={m.admin_super_store_logo_preview()}
									class="size-full object-contain"
								/>
							{:else}
								<ImagePlus class="size-6 text-muted-foreground" />
							{/if}
						</div>
						<div class="flex flex-wrap gap-2">
							<Button
								id="store-logo-choose"
								type="button"
								variant="outline"
								onclick={() => (storePickerOpen = true)}
							>
								{m.admin_super_store_logo_choose()}
							</Button>
							{#if storeLogoUrl}
								<Button type="button" variant="ghost" onclick={removeLogo}>
									{m.admin_super_store_logo_remove()}
								</Button>
							{/if}
						</div>
					</div>
					<Field.Description>{m.admin_super_store_logo_hint()}</Field.Description>
				</Field.Field>
			</Field.Group>

			{#if storeError}
				<Field.Error>{storeError}</Field.Error>
			{/if}

			{#if storeSaved}
				<p class="text-sm text-primary" role="status">{m.admin_super_store_saved()}</p>
			{/if}

			<div>
				<Button type="submit" disabled={storeSaving} class="h-10 w-full md:w-auto">
					{storeSaving ? m.common_saving() : m.admin_super_store_save()}
				</Button>
			</div>
		</form>
	</section>

	<section
		class="space-y-4 rounded-xl border bg-card p-4 md:rounded-lg"
		aria-labelledby="store-contact-heading"
	>
		<div>
			<h2 id="store-contact-heading" class="text-base font-medium">
				{m.admin_super_contact_title()}
			</h2>
			<p class="text-sm text-muted-foreground">
				{m.admin_super_contact_desc()}
			</p>
		</div>

		<form class="grid gap-4 sm:max-w-xl" novalidate onsubmit={saveContact}>
			<Field.Group>
				<Field.Field>
					<Field.Label for="contact-address1">{m.admin_super_contact_address1_label()}</Field.Label>
					<Input
						id="contact-address1"
						bind:value={contactForm.address1}
						maxlength={CONTACT_LIMITS.address}
						aria-invalid={contactFieldErrors.address1 ? 'true' : undefined}
					/>
					{#if contactFieldErrors.address1}
						<Field.Error>{contactFieldErrors.address1}</Field.Error>
					{:else}
						<Field.Description>{m.admin_super_contact_address_hint()}</Field.Description>
					{/if}
				</Field.Field>

				<Field.Field>
					<Field.Label for="contact-address2">{m.admin_super_contact_address2_label()}</Field.Label>
					<Input
						id="contact-address2"
						bind:value={contactForm.address2}
						maxlength={CONTACT_LIMITS.address}
						aria-invalid={contactFieldErrors.address2 ? 'true' : undefined}
					/>
					{#if contactFieldErrors.address2}
						<Field.Error>{contactFieldErrors.address2}</Field.Error>
					{:else}
						<Field.Description>{m.admin_super_contact_address_hint()}</Field.Description>
					{/if}
				</Field.Field>

				<Field.Field>
					<Field.Label for="contact-phone">{m.admin_super_contact_phone_label()}</Field.Label>
					<Input
						id="contact-phone"
						type="tel"
						bind:value={contactForm.phone}
						maxlength={CONTACT_LIMITS.phone}
						aria-invalid={contactFieldErrors.phone ? 'true' : undefined}
					/>
					{#if contactFieldErrors.phone}
						<Field.Error>{contactFieldErrors.phone}</Field.Error>
					{:else}
						<Field.Description>{m.admin_super_contact_phone_hint()}</Field.Description>
					{/if}
				</Field.Field>

				<Field.Field>
					<Field.Label for="contact-email">{m.admin_super_contact_email_label()}</Field.Label>
					<Input
						id="contact-email"
						type="email"
						bind:value={contactForm.email}
						maxlength={CONTACT_LIMITS.email}
						aria-invalid={contactFieldErrors.email ? 'true' : undefined}
					/>
					{#if contactFieldErrors.email}
						<Field.Error>{contactFieldErrors.email}</Field.Error>
					{/if}
				</Field.Field>
			</Field.Group>

			{#if contactError}
				<Field.Error>{contactError}</Field.Error>
			{/if}

			{#if contactSaved}
				<p class="text-sm text-primary" role="status">{m.admin_super_contact_saved()}</p>
			{/if}

			<div>
				<Button
					type="submit"
					disabled={contactSaving || !contactDirty}
					class="h-10 w-full md:w-auto"
				>
					{contactSaving ? m.common_saving() : m.admin_super_contact_save()}
				</Button>
			</div>
		</form>
	</section>

	<section
		class="space-y-3 rounded-xl border bg-card p-4 md:rounded-lg md:border-0 md:bg-transparent md:p-0"
		aria-labelledby="storefront-layout-heading"
	>
		<div>
			<h2 id="storefront-layout-heading" class="text-base font-medium">
				{m.admin_super_settings_layout_title()}
			</h2>
			<p class="text-sm text-muted-foreground">
				{m.admin_super_settings_layout_desc()}
			</p>
		</div>
		<div class="grid gap-2 md:grid-cols-2 md:gap-3">
			{#each layoutOptions as option (option.value)}
				{@const selected = currentLayout === option.value}
				<button
					type="button"
					aria-pressed={selected}
					disabled={layoutSaving}
					onclick={() => saveLayout(option.value)}
					class="flex min-h-14 items-center justify-between gap-3 rounded-lg border p-3 text-left transition-colors disabled:opacity-60 md:p-4 {selected
						? 'border-primary bg-primary/5'
						: 'border-border hover:bg-muted'}"
				>
					<span class="min-w-0">
						<span class="block text-sm font-medium">{option.label}</span>
						<span class="mt-0.5 block text-xs text-muted-foreground md:mt-1 md:text-sm"
							>{option.description}</span
						>
					</span>
					{#if selected}
						<span class="shrink-0 text-xs font-medium text-primary">{m.common_active()}</span>
					{/if}
				</button>
			{/each}
		</div>
	</section>

	<p class="text-sm text-muted-foreground">
		{m.admin_super_settings_forms_hint()}
		<a
			href="/admin/super/forms"
			class="font-medium text-foreground underline-offset-4 hover:underline"
			>{m.admin_super_settings_forms_link()}</a
		>
	</p>

	<DataTable
		{columns}
		rows={settings as unknown as Record<string, unknown>[]}
		{loading}
		emptyMessage={m.admin_super_settings_empty()}
		page={1}
		pageSize={Math.max(1, settings.length)}
		total={settings.length}
	>
		{#snippet cell(row, column)}
			{#if column.key === 'key'}
				<code class="text-xs font-medium">{String(row.key ?? '')}</code>
			{:else if column.key === 'valueJson'}
				<pre
					class="max-h-40 overflow-auto text-xs break-words whitespace-pre-wrap text-muted-foreground">{stringify(
						row.valueJson
					)}</pre>
			{:else if column.key === 'updatedAt'}
				<span class="text-muted-foreground"
					>{formatDateTime(String(row.updatedAt ?? '')) || m.common_dash()}</span
				>
			{:else if column.key === 'actions'}
				<div class="flex items-center justify-end gap-1">
					<Button
						variant="ghost"
						size="icon-sm"
						aria-label={m.admin_super_settings_edit_aria()}
						onclick={() => openEdit(row)}
					>
						<Pencil class="size-4" />
					</Button>
					<Button
						variant="ghost"
						size="icon-sm"
						class="text-destructive hover:bg-destructive/10"
						aria-label={m.admin_super_settings_delete_aria()}
						onclick={() => openDelete(row)}
					>
						<Trash2 class="size-4" />
					</Button>
				</div>
			{:else}
				{String(row[column.key] ?? m.common_dash())}
			{/if}
		{/snippet}
	</DataTable>
</div>

<MediaPicker bind:open={storePickerOpen} folder={STORE_LOGO_FOLDER} onSelect={pickLogo} />

{#if dialogOpen}
	<Dialog.Root bind:open={dialogOpen}>
		<Dialog.Content class="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
			<Dialog.Header>
				<Dialog.Title
					>{editingKey
						? m.admin_super_settings_edit_title()
						: m.admin_super_settings_new()}</Dialog.Title
				>
				<Dialog.Description>
					{editingKey ? m.admin_super_settings_edit_desc() : m.admin_super_settings_new_desc()}
				</Dialog.Description>
			</Dialog.Header>

			<form class="grid gap-4" onsubmit={saveSetting}>
				<Field.Group>
					<Field.Field>
						<Field.Label for="setting-key">{m.admin_super_settings_col_key()}</Field.Label>
						<Input
							id="setting-key"
							bind:value={formKey}
							placeholder={m.admin_super_settings_key_placeholder()}
							disabled={editingKey !== null}
							required
						/>
					</Field.Field>

					<Field.Field>
						<Field.Label for="setting-value">{m.admin_super_settings_value_label()}</Field.Label>
						<Textarea
							id="setting-value"
							bind:value={formValue}
							class="min-h-40 font-mono text-xs"
							spellcheck="false"
							required
						/>
						<Field.Description>
							{m.admin_super_settings_value_hint()}
						</Field.Description>
					</Field.Field>
				</Field.Group>

				{#if formError}
					<Field.Error>{formError}</Field.Error>
				{/if}

				<Dialog.Footer>
					<Button
						type="button"
						variant="outline"
						onclick={() => (dialogOpen = false)}
						disabled={saving}
					>
						{m.common_cancel()}
					</Button>
					<Button type="submit" disabled={saving}>
						{saving ? m.common_saving() : m.admin_super_settings_save()}
					</Button>
				</Dialog.Footer>
			</form>
		</Dialog.Content>
	</Dialog.Root>
{/if}

<AlertDialog.Root bind:open={deleteOpen}>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>{m.admin_super_settings_delete_title()}</AlertDialog.Title>
			<AlertDialog.Description>
				{m.admin_super_settings_delete_before()}
				<code class="font-medium">{deletingKey ?? ''}</code>
				{m.admin_super_settings_delete_after()}
			</AlertDialog.Description>
		</AlertDialog.Header>

		<div class="grid gap-2">
			<Field.Label for="delete-setting-confirm">{m.common_confirm()}</Field.Label>
			<Input
				id="delete-setting-confirm"
				bind:value={deleteConfirm}
				placeholder={deletingKey ?? ''}
			/>
		</div>

		{#if error}
			<Field.Error>{error}</Field.Error>
		{/if}

		<AlertDialog.Footer>
			<AlertDialog.Cancel>{m.common_cancel()}</AlertDialog.Cancel>
			<Button
				type="button"
				class="bg-destructive text-white hover:bg-destructive/90"
				disabled={!canDelete || deleting}
				onclick={deleteSetting}
			>
				{deleting ? m.common_deleting() : m.common_delete()}
			</Button>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
