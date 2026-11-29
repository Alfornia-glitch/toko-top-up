import { m } from '#lib/paraglide/messages.js';
import type { AccountFieldType, AccountFormField } from '#lib/frontend/modules/commerce/models.ts';

/** Input type labels shared by the field editor and the read-only template preview. */
export function fieldTypeLabel(type: AccountFieldType): string {
	switch (type) {
		case 'text':
			return m.admin_super_account_form_type_text();
		case 'number':
			return m.admin_super_account_form_type_number();
		case 'email':
			return m.admin_super_account_form_type_email();
		case 'tel':
			return m.admin_super_account_form_type_tel();
		case 'select':
			return m.admin_super_account_form_type_select();
		case 'textarea':
			return m.admin_super_account_form_type_textarea();
	}
}

/**
 * Checks a form's fields before saving. Returns a translated message, or an empty string when the
 * fields are valid. A form needs at least one field, unique `[a-z0-9_]` ids, labels, and options
 * for every select.
 */
export function validateFormFields(fields: AccountFormField[]): string {
	if (fields.length === 0) return m.components_form_fields_required();

	const ids = new Set<string>();

	for (const [index, field] of fields.entries()) {
		const position = index + 1;
		if (!field.label) return m.admin_super_account_form_label_required({ position });
		if (!/^[a-z0-9_]{1,40}$/.test(field.id))
			return m.admin_super_account_form_id_invalid({ position });
		if (ids.has(field.id)) return m.admin_super_account_form_id_duplicate({ id: field.id });
		if (field.type === 'select' && field.options.length === 0)
			return m.admin_super_account_form_options_required({ label: field.label });
		ids.add(field.id);
	}

	return '';
}
