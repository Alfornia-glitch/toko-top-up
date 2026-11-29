/** Pure helpers for the KiriminAja integration. No env access, so they can be tested directly. */

const RATE_PREFIX = 'kiriminaja:';

export type WebhookShipmentStatus =
	'processing' | 'shipped' | 'delivered' | 'returned' | 'problem' | 'cancelled';

const WEBHOOK_STATUS: Record<string, WebhookShipmentStatus> = {
	processed_packages: 'processing',
	shipped_packages: 'shipped',
	finished_packages: 'delivered',
	returned_packages: 'returned',
	return_finished_packages: 'returned',
	problem_packages: 'problem',
	canceled_packages: 'cancelled',
	cancelled_packages: 'cancelled'
};

/** Maps a KiriminAja webhook `method` to a shipment status, or `null` for methods we do not act on. */
export function mapWebhookMethodToStatus(method: string): WebhookShipmentStatus | null {
	return Object.prototype.hasOwnProperty.call(WEBHOOK_STATUS, method)
		? WEBHOOK_STATUS[method]!
		: null;
}

/** KiriminAja returns costs as strings ("12000"); anything unparseable is treated as 0. */
export function parseCost(value: unknown): number {
	const raw =
		typeof value === 'number' ? value : Number(String(value ?? '').replace(/[^\d.-]/g, ''));
	return Number.isFinite(raw) ? Math.max(0, Math.round(raw)) : 0;
}

/** Storefront id for a courier service: `kiriminaja:<service>:<service_type>`. */
export function rateId(service: string, serviceType: string): string {
	return `${RATE_PREFIX}${service}:${serviceType}`;
}

/** Splits a rate id back into its service code and type; `null` for ids this integration did not issue. */
export function parseRateId(id: string): { service: string; serviceType: string } | null {
	if (!id.startsWith(RATE_PREFIX)) return null;
	const rest = id.slice(RATE_PREFIX.length);
	const separator = rest.indexOf(':');
	if (separator <= 0) return null;
	return { service: rest.slice(0, separator), serviceType: rest.slice(separator + 1) };
}

export function isRateId(id: string): boolean {
	return parseRateId(id) !== null;
}
