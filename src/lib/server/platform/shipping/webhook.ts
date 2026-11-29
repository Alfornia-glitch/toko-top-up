import { timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { mapWebhookMethodToStatus, type WebhookShipmentStatus } from './mapping.ts';

const timestamp = z.union([z.string(), z.number()]).nullish();

const packageSchema = z.looseObject({
	order_id: z.union([z.string(), z.number()]).nullish(),
	awb: z.string().nullish(),
	date: timestamp,
	shipped_at: timestamp,
	finished_at: timestamp,
	returned_at: timestamp,
	rejected_at: timestamp,
	reason: z.string().nullish()
});

const webhookSchema = z.looseObject({
	method: z.string().min(1),
	data: z.array(packageSchema).default([])
});

export interface ShipmentWebhookUpdate {
	orderNumber: string;
	awb: string | null;
	status: WebhookShipmentStatus;
	at: Date | null;
	reason: string | null;
}

export interface ParsedWebhook {
	method: string;
	/** Empty when the method is not one we act on, or the rows carry no order id. */
	updates: ShipmentWebhookUpdate[];
}

function toDate(value: string | number | null | undefined): Date | null {
	if (value === null || value === undefined || value === '') return null;
	const parsed = new Date(value);
	return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/** The first timestamp KiriminAja sent for the row. */
function eventTime(row: z.infer<typeof packageSchema>): Date | null {
	for (const value of [
		row.date,
		row.finished_at,
		row.shipped_at,
		row.returned_at,
		row.rejected_at
	]) {
		const parsed = toDate(value);
		if (parsed) return parsed;
	}
	return null;
}

/**
 * Lenient parse of a KiriminAja webhook body. Returns `null` when the body is not a webhook at
 * all; unknown methods parse fine but yield no updates.
 */
export function parseKiriminAjaWebhook(body: unknown): ParsedWebhook | null {
	const parsed = webhookSchema.safeParse(body);
	if (!parsed.success) return null;

	const status = mapWebhookMethodToStatus(parsed.data.method);
	if (!status) return { method: parsed.data.method, updates: [] };

	const updates: ShipmentWebhookUpdate[] = [];
	for (const row of parsed.data.data) {
		if (row.order_id === null || row.order_id === undefined || String(row.order_id) === '')
			continue;
		updates.push({
			orderNumber: String(row.order_id),
			awb: row.awb?.trim() || null,
			status,
			at: eventTime(row),
			reason: row.reason?.trim() || null
		});
	}

	return { method: parsed.data.method, updates };
}

/** Compares an `Authorization: Bearer <key>` header with the expected key in constant time. */
export function isBearerAuthorized(header: string | null, key: string | null): boolean {
	if (!key || !header) return false;

	const given = Buffer.from(header);
	const expected = Buffer.from(`Bearer ${key}`);
	return given.length === expected.length && timingSafeEqual(given, expected);
}
