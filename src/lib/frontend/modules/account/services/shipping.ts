import { api } from '#lib/frontend/modules/shared/http.ts';
import type {
	DataEnvelope,
	ShippingArea,
	ShippingRatesPayload
} from '#lib/frontend/modules/account/models/index.ts';

/** Kecamatan / kelurahan matches for the address form. Callers search with at least 3 characters. */
export async function searchShippingAreas(search: string): Promise<ShippingArea[]> {
	const payload = await api.get<DataEnvelope<ShippingArea[]>>(
		`/api/shipping/addresses?search=${encodeURIComponent(search)}`
	);
	return payload.data;
}

/** Live courier rates for the signed-in buyer's cart and one of their addresses. */
export async function listShippingRates(addressId: string): Promise<ShippingRatesPayload> {
	const payload = await api.get<DataEnvelope<ShippingRatesPayload>>(
		`/api/shipping/rates?addressId=${encodeURIComponent(addressId)}`
	);
	return payload.data;
}

/**
 * Best-effort city and region from a KiriminAja label such as "Kel. X, Kec. Y, Kota Z, DKI Jakarta".
 * Only the parts with a recognisable prefix are returned; the rest stays empty for the buyer to type.
 */
export function areaAddressHints(label: string): { city: string | null; region: string | null } {
	const parts = label
		.split(',')
		.map((part) => part.trim())
		.filter(Boolean);

	return {
		city: parts.find((part) => /^(kota|kabupaten|kab\.)\s/i.test(part)) ?? null,
		region: parts.find((part) => /^(provinsi|daerah istimewa|dki)\s/i.test(part)) ?? null
	};
}
