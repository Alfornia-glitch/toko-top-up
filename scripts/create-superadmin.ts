/**
 * Creates a superadmin account, or promotes an existing user to superadmin.
 *
 * Usage:
 *   pnpm run create-superadmin -- --email a@b.c --name "Admin" --password 'secret'
 *
 * Also reads SUPERADMIN_EMAIL, SUPERADMIN_NAME and SUPERADMIN_PASSWORD. Flags win
 * over env vars. If no password is given and stdin is a TTY, it is prompted for
 * (input hidden). The password is never printed.
 */
import { createInterface } from 'node:readline';
import { parseArgs } from 'node:util';
import { and, eq } from 'drizzle-orm';
import { hashPassword } from 'better-auth/crypto';
import { createPostgresDb } from '#lib/server/db/core.ts';
import { createSqliteDb } from '#lib/server/db/sqlite.ts';
import * as postgres from '#lib/server/db/schema.pg.ts';
import * as sqlite from '#lib/server/db/schema.sqlite.ts';

const provider = process.env.DB_PROVIDER;

if (provider !== 'postgres' && provider !== 'sqlite') {
	throw new Error('DB_PROVIDER must be "sqlite" or "postgres"');
}

const schema = provider === 'postgres' ? postgres : sqlite;

const db =
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	(
		provider === 'postgres'
			? createPostgresDb(process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? '').db
			: createSqliteDb(process.env.SQLITE_PATH || './data/ecommerce.sqlite').db
	) as any;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const s = schema as any;
const now = new Date();
const id = () => crypto.randomUUID();

const MIN_PASSWORD_LENGTH = 8; // better-auth default
const MAX_PASSWORD_LENGTH = 128; // better-auth default
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Input = { email: string; name: string | undefined; password: string | undefined };

function readInput(): Input {
	// Tolerate a literal `--` forwarded by the package manager.
	const argv = process.argv.slice(2).filter((arg) => arg !== '--');
	const { values } = parseArgs({
		args: argv,
		options: {
			email: { type: 'string' },
			name: { type: 'string' },
			password: { type: 'string' }
		},
		strict: true,
		allowPositionals: false
	});

	const email = values.email || process.env.SUPERADMIN_EMAIL || '';
	const name = values.name || process.env.SUPERADMIN_NAME || undefined;
	const password = values.password || process.env.SUPERADMIN_PASSWORD || undefined;
	return { email, name, password };
}

/** Reads a line from the TTY without echoing it. */
function promptHidden(question: string): Promise<string> {
	return new Promise((resolve) => {
		const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
		const internal = rl as unknown as { _writeToOutput: (chunk: string) => void };
		const write = internal._writeToOutput.bind(rl);
		let muted = false;
		internal._writeToOutput = (chunk: string) => {
			if (!muted) write(chunk);
		};
		process.stdout.write(question);
		muted = true;
		rl.question('', (answer) => {
			muted = false;
			rl.close();
			process.stdout.write('\n');
			resolve(answer);
		});
	});
}

async function ensureCredentialPassword(
	userId: string,
	password: string
): Promise<'set' | 'updated'> {
	const hash = await hashPassword(password);
	const [existing] = await db
		.select({ id: s.account.id })
		.from(s.account)
		.where(and(eq(s.account.userId, userId), eq(s.account.providerId, 'credential')))
		.limit(1);

	if (existing) {
		await db
			.update(s.account)
			.set({ password: hash, updatedAt: now })
			.where(eq(s.account.id, existing.id));
		return 'updated';
	}

	await db.insert(s.account).values({
		id: id(),
		accountId: userId,
		providerId: 'credential',
		userId,
		password: hash,
		createdAt: now,
		updatedAt: now
	});
	return 'set';
}

async function main() {
	const input = readInput();

	const email = input.email.trim().toLowerCase();
	if (!EMAIL_PATTERN.test(email)) {
		throw new Error('A valid --email (or SUPERADMIN_EMAIL) is required');
	}

	let password = input.password;
	if (password === undefined && process.stdin.isTTY) {
		password = await promptHidden('Password (min 8 characters): ');
	}
	if (password !== undefined) {
		if (password.length < MIN_PASSWORD_LENGTH || password.length > MAX_PASSWORD_LENGTH) {
			throw new Error(`Password must be ${MIN_PASSWORD_LENGTH}-${MAX_PASSWORD_LENGTH} characters`);
		}
	}

	const [existing] = await db
		.select({ id: s.user.id, role: s.user.role, banned: s.user.banned })
		.from(s.user)
		.where(eq(s.user.email, email))
		.limit(1);

	if (existing) {
		await db
			.update(s.user)
			.set({
				role: 'superadmin',
				banned: false,
				banReason: null,
				banExpires: null,
				updatedAt: now
			})
			.where(eq(s.user.id, existing.id));

		const notes = [`role ${existing.role} -> superadmin`];
		if (existing.banned) notes.push('unbanned');
		if (password !== undefined) {
			const result = await ensureCredentialPassword(existing.id as string, password);
			notes.push(result === 'set' ? 'password set' : 'password updated');
		}

		console.log(`Promoted existing user ${email} (${notes.join(', ')}).`);
		return;
	}

	if (password === undefined) {
		throw new Error(
			'No password for a new account: pass --password, set SUPERADMIN_PASSWORD, or run in a terminal'
		);
	}

	const name = input.name?.trim() || email.split('@')[0] || 'Superadmin';
	const userId = id();

	await db.insert(s.user).values({
		id: userId,
		name,
		email,
		emailVerified: true,
		role: 'superadmin',
		banned: false,
		createdAt: now,
		updatedAt: now
	});
	await ensureCredentialPassword(userId, password);

	console.log(`Created superadmin ${email} (name "${name}").`);
}

async function closeDb() {
	const client = db.$client;
	if (provider === 'postgres') {
		await client.end();
	} else {
		client.close();
	}
}

try {
	await main();
} catch (error) {
	console.error(error instanceof Error ? error.message : error);
	process.exitCode = 1;
} finally {
	await closeDb();
}
