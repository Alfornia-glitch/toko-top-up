import { formatDate, formatMoney, formatNumber } from '#lib/frontend/modules/commerce/format.ts';
import { errorMessage } from '#lib/frontend/i18n/index.ts';

export const ACCOUNTING_BASE = '/admin/accounting';
export const ACCOUNTING_API = '/api/admin/accounting';

/** Currency amount; negatives in parentheses (`(Rp 1.000)`). */
export function money(value: number): string {
	return value < 0 ? `(${formatMoney(Math.abs(value))})` : formatMoney(value);
}

/** Plain number for statement columns; negatives in parentheses, no currency symbol. */
export function amount(value: number): string {
	return value < 0 ? `(${formatNumber(Math.abs(value))})` : formatNumber(value);
}

/** `YYYY-MM-DD` entry date rendered in the current locale (no timezone shifts). */
export function dateOnly(value: string | null | undefined): string {
	return value ? formatDate(`${value}T12:00:00`) : '';
}

function pad(value: number): string {
	return String(value).padStart(2, '0');
}

export function isoDate(date: Date): string {
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Today as `YYYY-MM-DD` in Asia/Jakarta, matching how journals are dated. */
export function todayIso(): string {
	return new Intl.DateTimeFormat('en-CA', {
		timeZone: 'Asia/Jakarta',
		year: 'numeric',
		month: '2-digit',
		day: '2-digit'
	}).format(new Date());
}

export type IsoRange = { from: string; to: string };

/** Month range; `offset` 0 = current month, -1 = previous month. */
export function monthRange(offset = 0): IsoRange {
	const [year = 1970, month = 1] = todayIso().split('-').map(Number);
	const first = new Date(year, month - 1 + offset, 1);
	const last = new Date(year, month + offset, 0);
	return { from: isoDate(first), to: isoDate(last) };
}

export function yearRange(): IsoRange {
	const today = todayIso();
	return { from: `${today.slice(0, 4)}-01-01`, to: today };
}

export function buildQuery(params: Record<string, string | number | null | undefined>): string {
	const query = new URLSearchParams();
	for (const [key, value] of Object.entries(params)) {
		if (value === null || value === undefined || value === '') continue;
		query.set(key, String(value));
	}
	const text = query.toString();
	return text ? `?${text}` : '';
}

/** Single DTO or `{ data }` wrapper. */
export function unwrap<T>(payload: unknown): T {
	if (payload && typeof payload === 'object' && !Array.isArray(payload) && 'data' in payload) {
		return (payload as { data: T }).data;
	}
	return payload as T;
}

/** Array response or `AccountingPage` wrapper. */
export function unwrapList<T>(payload: unknown): T[] {
	if (Array.isArray(payload)) return payload as T[];
	const data = (payload as { data?: unknown } | null)?.data;
	return Array.isArray(data) ? (data as T[]) : [];
}

/** Calls the accounting JSON API; throws the parsed error body on a non-2xx response. */
export async function accountingFetch<T = unknown>(
	path: string,
	init?: { method?: string; body?: unknown }
): Promise<T> {
	const response = await fetch(`${ACCOUNTING_API}/${path}`, {
		method: init?.method ?? 'GET',
		headers: init?.body === undefined ? undefined : { 'content-type': 'application/json' },
		body: init?.body === undefined ? undefined : JSON.stringify(init.body)
	});
	const payload = await response.json().catch(() => ({}));
	if (!response.ok) throw payload && typeof payload === 'object' ? payload : { error: '' };
	return payload as T;
}

export function failure(error: unknown, fallbackKey: string): string {
	return errorMessage(error, fallbackKey);
}
