import {
	ConflictError,
	NotFoundError,
	ValidationError,
	assertPermission,
	err,
	newId,
	ok,
	systemClock,
	toAppError,
	type Actor,
	type AppError,
	type Clock,
	type Result
} from '#shared';
import {
	formTemplateWriteSchema,
	type FormTemplate,
	type FormTemplateSummary,
	type FormTemplateWriteInput
} from '../domain/form-template.ts';
import type { FormTemplateRepository } from './form-template-repository.ts';

export interface FormTemplateService {
	list(actor: Actor): Promise<Result<FormTemplateSummary[], AppError>>;
	get(id: string, actor: Actor): Promise<Result<FormTemplate, AppError>>;
	create(input: FormTemplateWriteInput, actor: Actor): Promise<Result<FormTemplate, AppError>>;
	update(
		id: string,
		input: FormTemplateWriteInput,
		actor: Actor
	): Promise<Result<FormTemplate, AppError>>;
	delete(id: string, actor: Actor): Promise<Result<{ id: string }, AppError>>;
}

/** Errors the database raises when a RESTRICT foreign key still points at the row (SQLite and Postgres wording). */
function isForeignKeyViolation(error: unknown): boolean {
	return error instanceof Error && /foreign key/i.test(error.message);
}

export function createFormTemplateService(
	repository: FormTemplateRepository,
	clock: Clock = systemClock
): FormTemplateService {
	async function ensureNameAvailable(name: string, excludeId?: string): Promise<void> {
		if (await repository.findByName(name, excludeId)) {
			throw new ConflictError('A form with this name already exists', {
				messageKey: 'form_template_name_in_use',
				params: { name }
			});
		}
	}

	return {
		async list(actor) {
			try {
				assertPermission(actor, 'catalog:read');
				return ok(await repository.list());
			} catch (error) {
				return err(toAppError(error));
			}
		},

		async get(id, actor) {
			try {
				assertPermission(actor, 'catalog:read');
				const template = await repository.findById(id);
				if (!template)
					return err(
						new NotFoundError('Form not found', { messageKey: 'form_template_not_found' })
					);
				return ok(template);
			} catch (error) {
				return err(toAppError(error));
			}
		},

		async create(input, actor) {
			try {
				assertPermission(actor, 'super:access');
				const parsed = formTemplateWriteSchema.safeParse(input);
				if (!parsed.success) {
					return err(new ValidationError('Invalid form data', { details: parsed.error.flatten() }));
				}

				await ensureNameAvailable(parsed.data.name);

				const now = clock.now();
				const template: FormTemplate = {
					id: newId(),
					name: parsed.data.name,
					description: parsed.data.description,
					fields: parsed.data.fields,
					createdBy: actor.id,
					createdAt: now,
					updatedAt: now
				};
				await repository.insert(template);
				return ok(template);
			} catch (error) {
				return err(toAppError(error));
			}
		},

		async update(id, input, actor) {
			try {
				assertPermission(actor, 'super:access');
				const parsed = formTemplateWriteSchema.safeParse(input);
				if (!parsed.success) {
					return err(new ValidationError('Invalid form data', { details: parsed.error.flatten() }));
				}

				await ensureNameAvailable(parsed.data.name, id);

				const updated = await repository.update(id, {
					name: parsed.data.name,
					description: parsed.data.description,
					fields: parsed.data.fields,
					updatedAt: clock.now()
				});
				if (!updated)
					return err(
						new NotFoundError('Form not found', { messageKey: 'form_template_not_found' })
					);
				return ok(updated);
			} catch (error) {
				return err(toAppError(error));
			}
		},

		async delete(id, actor) {
			try {
				assertPermission(actor, 'super:access');
				const existing = await repository.findById(id);
				if (!existing)
					return err(
						new NotFoundError('Form not found', { messageKey: 'form_template_not_found' })
					);

				const linked = await repository.findLinkedProducts(id);
				if (linked.length > 0) {
					return err(inUseError(linked));
				}

				try {
					await repository.delete(id);
				} catch (error) {
					// A product linked between the check above and the delete: the RESTRICT foreign key refuses it.
					if (isForeignKeyViolation(error)) {
						return err(inUseError(await repository.findLinkedProducts(id)));
					}
					throw error;
				}
				return ok({ id });
			} catch (error) {
				return err(toAppError(error));
			}
		}
	};
}

function inUseError(linked: Array<{ id: string; name: string }>): ConflictError {
	return new ConflictError('Unlink or detach this form from its products first', {
		messageKey: 'form_template_in_use',
		params: { count: linked.length },
		details: { products: linked.map((product) => ({ id: product.id, name: product.name })) }
	});
}
