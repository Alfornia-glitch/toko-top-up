import { m } from '#lib/paraglide/messages.js';
import { enumLabel } from '#lib/frontend/i18n/labels.ts';
import type { OrderTrackingEntry } from './models/account.ts';

/**
 * Title of a tracking history row. Manual shipments store a status code, which is translated;
 * courier text that is not a known code is shown as it is.
 */
export function trackingEntryTitle(entry: OrderTrackingEntry): string {
	return enumLabel('fulfillment', entry.status);
}

/** Location and note of a history row joined for display, or an empty string when neither is set. */
export function trackingEntryDetail(entry: OrderTrackingEntry): string {
	return [
		entry.location ? m.account_order_tracking_location({ location: entry.location }) : null,
		entry.note
	]
		.filter((part): part is string => Boolean(part))
		.join(' · ');
}
