import { newId, type Clock } from '#shared';
import { DEFAULT_SETTINGS, type AccountingRepository } from '../domain/accounting.ts';
import { DEFAULT_ACCOUNTS } from './chart.ts';

/**
 * Creates the default chart of accounts and settings that are missing. Safe to run on every
 * request: it reads what exists first, so a steady state costs two reads and no writes.
 */
export function createSeeder(repository: AccountingRepository, clock: Clock): () => Promise<void> {
	return async () => {
		const [accounts, settings] = await Promise.all([
			repository.listAccounts(),
			repository.listSettings()
		]);

		const codes = new Set(accounts.map((account) => account.code));
		const now = clock.now();
		for (const account of DEFAULT_ACCOUNTS) {
			if (codes.has(account.accountCode)) continue;
			await repository.insertAccountIfAbsent({
				id: newId(),
				code: account.accountCode,
				name: account.name,
				type: account.type,
				subtype: account.subtype,
				normalBalance: account.normalBalance,
				isCash: account.isCash,
				isSystem: true,
				active: true,
				createdAt: now,
				updatedAt: now
			});
		}

		for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
			if (key in settings) continue;
			await repository.insertSettingIfAbsent(key, value);
		}
	};
}
