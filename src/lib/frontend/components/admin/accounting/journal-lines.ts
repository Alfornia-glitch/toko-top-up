export type EditorLine = {
	key: number;
	accountId: string;
	debit: string;
	credit: string;
	memo: string;
};

let counter = 0;

export function newLine(): EditorLine {
	counter += 1;
	return { key: counter, accountId: '', debit: '', credit: '', memo: '' };
}

export function parseAmount(value: string): number {
	const parsed = Number.parseInt(value, 10);
	return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

export function lineTotals(lines: readonly EditorLine[]) {
	let debit = 0;
	let credit = 0;
	for (const line of lines) {
		debit += parseAmount(line.debit);
		credit += parseAmount(line.credit);
	}
	return { debit, credit, difference: debit - credit, balanced: debit > 0 && debit === credit };
}
