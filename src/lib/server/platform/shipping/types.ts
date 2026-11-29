/** Warehouse the parcels are picked up from (the sender on every pickup). */
export interface KiriminAjaOrigin {
	districtId: number;
	subdistrictId: number | null;
	name: string | null;
	phone: string | null;
	address: string | null;
	zipcode: string | null;
	latitude: number | null;
	longitude: number | null;
}

export interface KiriminAjaConfig {
	apiKey: string;
	baseUrl: string;
	couriers: string[];
	origin: KiriminAjaOrigin;
}

/** Raised for every failed KiriminAja call (transport, HTTP error or `status: false`). */
export class ShippingProviderError extends Error {
	readonly status: number;

	constructor(status: number, message: string) {
		super(message);
		this.name = 'ShippingProviderError';
		this.status = status;
	}
}

export interface ShippingAddressMatch {
	provinceId: number | null;
	cityId: number | null;
	districtId: number;
	subdistrictId: number | null;
	label: string;
	postalCode: string | null;
}

export interface RateQuery {
	districtId: number;
	subdistrictId: number | null;
	weightGrams: number;
	itemValue: number;
}

/** One courier service quoted for a destination. `id` is the storefront shipping id. */
export interface KiriminAjaRate {
	id: string;
	service: string;
	serviceType: string;
	serviceName: string;
	carrier: string;
	price: number;
	etd: string | null;
	cod: boolean;
	group: string | null;
}

export interface PickupSchedule {
	clock: string;
	until: string | null;
	expired: boolean;
	libur: boolean;
}

export interface PickupDestination {
	name: string;
	phone: string;
	address: string;
	districtId: number;
	subdistrictId: number | null;
	zipcode: string | null;
	latitude: number | null;
	longitude: number | null;
}

export interface PickupItem {
	name: string;
	price: number;
	weightGrams: number;
	quantity: number;
}

/** Everything needed to book one parcel for pickup. `orderNumber` is sent as KiriminAja's order_id. */
export interface PickupInput {
	orderNumber: string;
	schedule: string;
	service: string;
	serviceType: string;
	cost: number;
	weightGrams: number;
	itemValue: number;
	destination: PickupDestination;
	items: PickupItem[];
	note?: string | null;
}

export interface PickupResult {
	pickupNumber: string | null;
}

export interface TrackingHistory {
	at: string | null;
	status: string;
	code: string | null;
}

export interface TrackingResult {
	awb: string | null;
	courier: string | null;
	status: string;
	statusCode: string | null;
	histories: TrackingHistory[];
}
