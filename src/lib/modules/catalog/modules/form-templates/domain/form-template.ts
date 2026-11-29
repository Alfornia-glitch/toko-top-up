import { z } from 'zod';
import {
	ACCOUNT_FORM_MAX_FIELDS,
	sanitizeAccountForm,
	type AccountFormField
} from '#shared/account-form.ts';

/**
 * A reusable account form that superadmins define once and products link to. Fields are
 * normalised on write, so a stored template never holds an invalid id or an empty select.
 */
export const formTemplateWriteSchema = z
	.object({
		name: z.string().trim().min(1).max(80),
		description: z.string().trim().max(200).nullable().optional(),
		fields: z.array(z.unknown()).max(ACCOUNT_FORM_MAX_FIELDS)
	})
	.refine((value) => sanitizeAccountForm(value.fields).length > 0, {
		message: 'A form needs at least one valid field',
		path: ['fields']
	})
	.transform((value) => ({
		name: value.name,
		description: value.description || null,
		fields: sanitizeAccountForm(value.fields)
	}));

export type FormTemplateWriteInput = z.input<typeof formTemplateWriteSchema>;
export type FormTemplateWrite = z.output<typeof formTemplateWriteSchema>;

export interface FormTemplate {
	id: string;
	name: string;
	description: string | null;
	fields: AccountFormField[];
	createdBy: string | null;
	createdAt: Date;
	updatedAt: Date;
}

export interface FormTemplateSummary {
	id: string;
	name: string;
	description: string | null;
	fieldCount: number;
	/** Products with a form linked to this template; a template in use cannot be deleted. */
	linkedProductCount: number;
	updatedAt: Date;
}
