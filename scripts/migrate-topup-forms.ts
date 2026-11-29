/**
 * One-off, idempotent data migration: turns the legacy `topupAccountForm` site setting into the
 * "Default top-up account" form template, and, when the store layout is `topup`, links it as the
 * default form of every non-archived product that has no forms yet. The legacy setting is then
 * deleted. Run after `pnpm run db:migrate`:
 *
 *   tsx --env-file-if-exists=.env scripts/migrate-topup-forms.ts
 */
import Database from 'better-sqlite3';
import postgres from 'postgres';
import { sanitizeAccountForm, type AccountFormField } from '../src/lib/shared/account-form.ts';

const TEMPLATE_NAME = 'Default top-up account';
const LEGACY_KEY = 'topupAccountForm';
const DEFAULT_FIELDS: AccountFormField[] = [
	{
		id: 'user_id',
		label: 'User ID',
		type: 'text',
		required: true,
		placeholder: '',
		helpText: '',
		options: []
	},
	{
		id: 'zone_id',
		label: 'Zone ID',
		type: 'text',
		required: false,
		placeholder: '',
		helpText: '',
		options: []
	}
];

function fieldsFrom(legacy: unknown): AccountFormField[] {
	const fields = Array.isArray(legacy) ? sanitizeAccountForm(legacy) : [];
	return fields.length ? fields : DEFAULT_FIELDS;
}

function parse(value: unknown): unknown {
	if (typeof value !== 'string') return value;
	try {
		return JSON.parse(value);
	} catch {
		return value;
	}
}

interface Summary {
	templateCreated: boolean;
	attached: number;
	layout: unknown;
}

function migrateSqlite(path: string): Summary {
	const db = new Database(path);
	db.pragma('foreign_keys = ON');
	const setting = (key: string) =>
		parse(
			(
				db.prepare('SELECT value_json FROM content_site_settings WHERE key = ?').get(key) as
					{ value_json: string } | undefined
			)?.value_json
		);

	const run = db.transaction((): Summary => {
		const now = Date.now();
		const layout = setting('storefrontLayout') ?? 'regular';
		let template = db
			.prepare('SELECT id FROM catalog_form_templates WHERE name = ?')
			.get(TEMPLATE_NAME) as { id: string } | undefined;
		const templateCreated = !template;
		if (!template) {
			template = { id: crypto.randomUUID() };
			db.prepare(
				`INSERT INTO catalog_form_templates (id, name, description, fields_json, created_by, created_at, updated_at)
				 VALUES (?, ?, NULL, ?, NULL, ?, ?)`
			).run(template.id, TEMPLATE_NAME, JSON.stringify(fieldsFrom(setting(LEGACY_KEY))), now, now);
		}

		let attached = 0;
		if (layout === 'topup') {
			const products = db
				.prepare(
					`SELECT p.id FROM catalog_products p
					 WHERE p.status <> 'archived'
					   AND NOT EXISTS (SELECT 1 FROM catalog_product_forms f WHERE f.product_id = p.id)`
				)
				.all() as Array<{ id: string }>;
			const insert = db.prepare(
				`INSERT INTO catalog_product_forms (id, product_id, template_id, name, description, is_default, position, fields_json, created_at, updated_at)
				 VALUES (?, ?, ?, ?, NULL, 1, 0, NULL, ?, ?)`
			);
			for (const product of products) {
				insert.run(crypto.randomUUID(), product.id, template.id, TEMPLATE_NAME, now, now);
				attached++;
			}
		}

		db.prepare('DELETE FROM content_site_settings WHERE key = ?').run(LEGACY_KEY);
		return { templateCreated, attached, layout };
	});

	try {
		return run();
	} finally {
		db.close();
	}
}

async function migratePostgres(url: string): Promise<Summary> {
	const sql = postgres(url, { max: 1 });
	try {
		return await sql.begin(async (tx) => {
			const setting = async (key: string) => {
				const [row] = await tx<Array<{ value_json: unknown }>>`
					SELECT value_json FROM shop.content_site_settings WHERE key = ${key}`;
				return parse(row?.value_json);
			};
			const now = new Date();
			const layout = (await setting('storefrontLayout')) ?? 'regular';
			let [template] = await tx<Array<{ id: string }>>`
				SELECT id FROM shop.catalog_form_templates WHERE name = ${TEMPLATE_NAME}`;
			const templateCreated = !template;
			if (!template) {
				template = { id: crypto.randomUUID() };
				const fields = fieldsFrom(await setting(LEGACY_KEY));
				await tx`
					INSERT INTO shop.catalog_form_templates (id, name, description, fields_json, created_by, created_at, updated_at)
					VALUES (${template.id}, ${TEMPLATE_NAME}, NULL, ${tx.json(fields as never)}, NULL, ${now}, ${now})`;
			}

			let attached = 0;
			if (layout === 'topup') {
				const products = await tx<Array<{ id: string }>>`
					SELECT p.id FROM shop.catalog_products p
					WHERE p.status <> 'archived'
					  AND NOT EXISTS (SELECT 1 FROM shop.catalog_product_forms f WHERE f.product_id = p.id)`;
				for (const product of products) {
					await tx`
						INSERT INTO shop.catalog_product_forms (id, product_id, template_id, name, description, is_default, position, fields_json, created_at, updated_at)
						VALUES (${crypto.randomUUID()}, ${product.id}, ${template.id}, ${TEMPLATE_NAME}, NULL, true, 0, NULL, ${now}, ${now})`;
					attached++;
				}
			}

			await tx`DELETE FROM shop.content_site_settings WHERE key = ${LEGACY_KEY}`;
			return { templateCreated, attached, layout };
		});
	} finally {
		await sql.end();
	}
}

const provider = process.env.DB_PROVIDER;
let summary: Summary;
if (provider === 'sqlite') {
	summary = migrateSqlite(process.env.SQLITE_PATH || './data/ecommerce.sqlite');
} else if (provider === 'postgres') {
	const url = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
	if (!url) throw new Error('DIRECT_URL or DATABASE_URL is required when DB_PROVIDER=postgres');
	summary = await migratePostgres(url);
} else {
	throw new Error('DB_PROVIDER must be "sqlite" or "postgres"');
}

console.log(
	`layout=${String(summary.layout)} template ${summary.templateCreated ? 'created' : 'already present'}, linked to ${summary.attached} product(s)`
);
