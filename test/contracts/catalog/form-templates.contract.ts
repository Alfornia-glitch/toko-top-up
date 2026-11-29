import { beforeEach, describe, expect, test } from 'vitest';
import type { AppError, Result } from '#shared';
import type { FormTemplateService, ProductService } from '#modules/catalog/server.ts';
import { productWriteSchema } from '#modules/catalog/index.ts';
import type { TestClock } from '../support/clock.ts';
import { createAdminActor, createForbiddenActor, createSuperAdminActor } from '../support/actor.ts';

const START = new Date('2026-01-01T00:00:00.000Z');
const LATER = new Date('2026-01-02T03:04:05.000Z');

export interface FormTemplateContractContext {
	formTemplates: FormTemplateService;
	products: ProductService;
	clock: TestClock;
	reset(): Promise<void>;
}

const MOBILE_FIELDS = [
	{ label: 'User ID', type: 'number', required: true },
	{ label: 'Server', type: 'select', options: ['Asia', '', 'Asia'] },
	{ label: '   ', type: 'text' }
];

export function runFormTemplateContract(context: FormTemplateContractContext): void {
	const { formTemplates, products, clock, reset } = context;
	const superAdmin = createSuperAdminActor('contract-actor');
	const admin = createAdminActor('contract-actor');
	const forbidden = createForbiddenActor();

	beforeEach(async () => {
		await reset();
		clock.set(START);
	});

	describe('form templates contract', () => {
		test('creates a template with normalised fields', async () => {
			const created = valueOf(
				await formTemplates.create(
					{ name: 'Mobile Legends', description: '  ', fields: MOBILE_FIELDS },
					superAdmin
				)
			);

			expect(created).toMatchObject({
				name: 'Mobile Legends',
				description: null,
				createdBy: 'contract-actor'
			});
			expect(created.fields.map((field) => field.id)).toEqual(['user_id', 'server']);
			expect(created.fields[1]).toMatchObject({ type: 'select', options: ['Asia'] });
		});

		test('rejects a template with no valid field', async () => {
			const result = await formTemplates.create(
				{ name: 'Empty', fields: [{ label: '   ' }] },
				superAdmin
			);

			expect(result.ok).toBe(false);
			if (!result.ok) expect(result.error.code).toBe('VALIDATION_ERROR');
		});

		test('only superadmins write, and admins can read the list', async () => {
			const denied = await formTemplates.create({ name: 'Blocked', fields: MOBILE_FIELDS }, admin);
			expect(denied.ok).toBe(false);
			if (!denied.ok) expect(denied.error.code).toBe('FORBIDDEN');

			valueOf(await formTemplates.create({ name: 'Visible', fields: MOBILE_FIELDS }, superAdmin));
			expect(valueOf(await formTemplates.list(admin))).toHaveLength(1);

			const anonymous = await formTemplates.list(forbidden);
			expect(anonymous.ok).toBe(false);
		});

		test('rejects a duplicate name with a conflict', async () => {
			valueOf(await formTemplates.create({ name: 'Login', fields: MOBILE_FIELDS }, superAdmin));

			const duplicate = await formTemplates.create(
				{ name: 'Login', fields: MOBILE_FIELDS },
				superAdmin
			);
			expectError(duplicate, 'CONFLICT', 'form_template_name_in_use');
		});

		test('updates fields and keeps the id', async () => {
			const created = valueOf(
				await formTemplates.create({ name: 'Zone', fields: MOBILE_FIELDS }, superAdmin)
			);

			clock.set(LATER);
			const updated = valueOf(
				await formTemplates.update(
					created.id,
					{ name: 'Zone', fields: [{ label: 'Zone ID', type: 'text', required: true }] },
					superAdmin
				)
			);

			expect(updated.id).toBe(created.id);
			expect(updated.fields.map((field) => field.id)).toEqual(['zone_id']);
			expect(updated.updatedAt.toISOString()).toBe(LATER.toISOString());
		});

		test('reports a missing template on update and get', async () => {
			const update = await formTemplates.update(
				'missing',
				{ name: 'Gone', fields: MOBILE_FIELDS },
				superAdmin
			);
			expectError(update, 'NOT_FOUND', 'form_template_not_found');

			const get = await formTemplates.get('missing', admin);
			expectError(get, 'NOT_FOUND', 'form_template_not_found');
		});

		test('deletes an unlinked template', async () => {
			const created = valueOf(
				await formTemplates.create({ name: 'Spare', fields: MOBILE_FIELDS }, superAdmin)
			);

			valueOf(await formTemplates.delete(created.id, superAdmin));
			expectError(
				await formTemplates.get(created.id, admin),
				'NOT_FOUND',
				'form_template_not_found'
			);
		});

		test('refuses to delete a template that a product still uses', async () => {
			const template = valueOf(
				await formTemplates.create({ name: 'In use', fields: MOBILE_FIELDS }, superAdmin)
			);
			const product = valueOf(
				await products.create(
					{
						...baseProduct('TPL-1'),
						forms: [{ templateId: template.id, name: 'Login', isDefault: true, position: 0 }]
					},
					admin
				)
			);

			const result = await formTemplates.delete(template.id, superAdmin);
			expectError(result, 'CONFLICT', 'form_template_in_use');
			if (!result.ok) {
				expect(result.error.details).toEqual({
					products: [{ id: product.id, name: product.name }]
				});
			}

			const [row] = valueOf(await formTemplates.list(admin));
			expect(row).toMatchObject({ id: template.id, linkedProductCount: 1, fieldCount: 2 });
		});
	});

	describe('product forms contract', () => {
		test('resolves linked fields from the template and keeps custom fields', async () => {
			const template = valueOf(
				await formTemplates.create({ name: 'Moonton', fields: MOBILE_FIELDS }, superAdmin)
			);

			const created = valueOf(
				await products.create(
					{
						...baseProduct('FRM-1'),
						forms: [
							{ templateId: template.id, name: 'Login Moonton', isDefault: true, position: 0 },
							{
								name: 'Google',
								position: 1,
								fields: [{ label: 'Email', type: 'email', required: true }]
							}
						]
					},
					admin
				)
			);

			expect(created.forms).toHaveLength(2);
			expect(created.forms[0]).toMatchObject({
				templateId: template.id,
				templateName: 'Moonton',
				name: 'Login Moonton',
				isDefault: true,
				position: 0
			});
			expect(created.forms[0]?.fields).toEqual(template.fields);
			expect(created.forms[1]).toMatchObject({
				templateId: null,
				templateName: null,
				name: 'Google',
				isDefault: false
			});
			expect(created.forms[1]?.fields.map((field) => field.id)).toEqual(['email']);
		});

		test('linked forms follow template edits', async () => {
			const template = valueOf(
				await formTemplates.create({ name: 'Live', fields: MOBILE_FIELDS }, superAdmin)
			);
			const product = valueOf(
				await products.create(
					{
						...baseProduct('FRM-2'),
						forms: [{ templateId: template.id, name: 'Live', position: 0 }]
					},
					admin
				)
			);

			valueOf(
				await formTemplates.update(
					template.id,
					{ name: 'Live', fields: [{ label: 'Phone', type: 'tel', required: true }] },
					superAdmin
				)
			);

			const detail = valueOf(await products.get(product.id, admin));
			expect(detail.forms[0]?.fields.map((field) => field.id)).toEqual(['phone']);
		});

		test('leaves forms alone when omitted and clears them for an empty list', async () => {
			const template = valueOf(
				await formTemplates.create({ name: 'Keep', fields: MOBILE_FIELDS }, superAdmin)
			);
			const product = valueOf(
				await products.create(
					{
						...baseProduct('FRM-3'),
						forms: [{ templateId: template.id, name: 'Keep', position: 0 }]
					},
					admin
				)
			);

			const untouched = valueOf(
				await products.update(product.id, { ...baseProduct('FRM-3'), name: 'Renamed' }, admin)
			);
			expect(untouched.forms).toHaveLength(1);

			const cleared = valueOf(
				await products.update(product.id, { ...baseProduct('FRM-3'), forms: [] }, admin)
			);
			expect(cleared.forms).toEqual([]);
		});

		test('rejects a linked form whose template does not exist', async () => {
			const result = await products.create(
				{
					...baseProduct('FRM-4'),
					forms: [{ templateId: 'no-such-template', name: 'Ghost', position: 0 }]
				},
				admin
			);
			expectError(result, 'UNPROCESSABLE', 'product_form_template_not_found');
		});

		test('resolves forms for checkout by product id', async () => {
			const template = valueOf(
				await formTemplates.create({ name: 'Checkout', fields: MOBILE_FIELDS }, superAdmin)
			);
			const product = valueOf(
				await products.create(
					{
						...baseProduct('FRM-5'),
						forms: [{ templateId: template.id, name: 'Checkout form', position: 0 }]
					},
					admin
				)
			);

			const byProduct = valueOf(await products.getProductForms([product.id, 'unknown']));
			expect(byProduct.has('unknown')).toBe(false);
			expect(byProduct.get(product.id)?.[0]).toMatchObject({
				productId: product.id,
				name: 'Checkout form',
				fields: template.fields
			});
		});

		test('validates the forms payload', () => {
			const base = baseProduct('FRM-6');

			expect(
				productWriteSchema.safeParse({
					...base,
					forms: [
						{ name: 'A', isDefault: true, fields: [{ label: 'X' }] },
						{ name: 'B', isDefault: true, fields: [{ label: 'Y' }] }
					]
				}).success
			).toBe(false);

			expect(
				productWriteSchema.safeParse({ ...base, forms: [{ name: 'Custom', fields: [] }] }).success
			).toBe(false);

			expect(
				productWriteSchema.safeParse({
					...base,
					forms: [{ templateId: 'tpl', name: 'Linked', fields: [{ label: 'X' }] }]
				}).success
			).toBe(false);

			const parsed = productWriteSchema.safeParse({
				...base,
				forms: [{ name: 'Custom', fields: [{ label: 'User ID', type: 'text' }] }]
			});
			expect(parsed.success).toBe(true);
			if (parsed.success) {
				expect(parsed.data.forms?.[0]?.fields?.[0]).toMatchObject({
					id: 'user_id',
					required: false
				});
			}
		});
	});
}

function baseProduct(sku: string) {
	return { sku, name: `Product ${sku}`, price: 10000, status: 'active' as const };
}

function valueOf<T>(result: Result<T, AppError>): T {
	if (!result.ok) throw new Error(result.error.message);
	return result.value;
}

function expectError(
	result: Result<unknown, AppError>,
	code: AppError['code'],
	messageKey: string
): void {
	expect(result.ok).toBe(false);
	if (result.ok) return;
	expect(result.error.code).toBe(code);
	expect(result.error.messageKey).toBe(messageKey);
}
