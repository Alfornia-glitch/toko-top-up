import type { AccountFormField } from '#shared/account-form.ts';
import type { FormTemplate, FormTemplateSummary } from '../domain/form-template.ts';

export interface FormTemplateUpdate {
	name: string;
	description: string | null;
	fields: AccountFormField[];
	updatedAt: Date;
}

export interface FormTemplateRepository {
	list(): Promise<FormTemplateSummary[]>;
	findById(id: string): Promise<FormTemplate | null>;
	findByName(name: string, excludeId?: string): Promise<{ id: string } | null>;
	/** Products that have a form linked to this template, by name. */
	findLinkedProducts(templateId: string): Promise<Array<{ id: string; name: string }>>;
	insert(template: FormTemplate): Promise<void>;
	update(id: string, input: FormTemplateUpdate): Promise<FormTemplate | null>;
	delete(id: string): Promise<void>;
}
