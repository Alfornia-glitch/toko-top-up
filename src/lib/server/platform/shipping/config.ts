import {
	KIRIMINAJA_API_KEY,
	KIRIMINAJA_COURIERS,
	KIRIMINAJA_MODE,
	KIRIMINAJA_ORIGIN_ADDRESS,
	KIRIMINAJA_ORIGIN_DISTRICT_ID,
	KIRIMINAJA_ORIGIN_LAT,
	KIRIMINAJA_ORIGIN_LNG,
	KIRIMINAJA_ORIGIN_NAME,
	KIRIMINAJA_ORIGIN_PHONE,
	KIRIMINAJA_ORIGIN_SUBDISTRICT_ID,
	KIRIMINAJA_ORIGIN_ZIPCODE
} from '$app/env/private';
import { createKiriminAjaClient, type KiriminAjaClient } from './kiriminaja.ts';
import type { KiriminAjaConfig } from './types.ts';

export const SANDBOX_BASE_URL = 'https://tdev.kiriminaja.com';
export const PRODUCTION_BASE_URL = 'https://client.kiriminaja.com';

function optionalInt(value: string | undefined): number | null {
	if (!value || value.trim() === '') return null;
	const parsed = Number(value);
	return Number.isInteger(parsed) ? parsed : null;
}

function optionalNumber(value: string | undefined): number | null {
	if (!value || value.trim() === '') return null;
	const parsed = Number(value);
	return Number.isFinite(parsed) ? parsed : null;
}

function optionalText(value: string | undefined): string | null {
	return value && value.trim() !== '' ? value.trim() : null;
}

/** The API key also authenticates webhooks, so it is read even when the origin is not configured. */
export function kiriminAjaApiKey(): string | null {
	return optionalText(KIRIMINAJA_API_KEY);
}

/**
 * Reads the KiriminAja settings. Returns `null` (integration off, flat shipping only) unless the
 * API key and the origin district id are both set.
 */
export function loadKiriminAjaConfig(): KiriminAjaConfig | null {
	const apiKey = kiriminAjaApiKey();
	const districtId = optionalInt(KIRIMINAJA_ORIGIN_DISTRICT_ID);
	if (!apiKey || districtId === null) return null;

	const mode = optionalText(KIRIMINAJA_MODE) ?? 'sandbox';
	if (mode !== 'sandbox' && mode !== 'production') {
		throw new Error('KIRIMINAJA_MODE must be "sandbox" or "production"');
	}

	const couriers = (KIRIMINAJA_COURIERS ?? '')
		.split(',')
		.map((code) => code.trim().toLowerCase())
		.filter(Boolean);

	return {
		apiKey,
		baseUrl: mode === 'production' ? PRODUCTION_BASE_URL : SANDBOX_BASE_URL,
		couriers,
		origin: {
			districtId,
			subdistrictId: optionalInt(KIRIMINAJA_ORIGIN_SUBDISTRICT_ID),
			name: optionalText(KIRIMINAJA_ORIGIN_NAME),
			phone: optionalText(KIRIMINAJA_ORIGIN_PHONE),
			address: optionalText(KIRIMINAJA_ORIGIN_ADDRESS),
			zipcode: optionalText(KIRIMINAJA_ORIGIN_ZIPCODE),
			latitude: optionalNumber(KIRIMINAJA_ORIGIN_LAT),
			longitude: optionalNumber(KIRIMINAJA_ORIGIN_LNG)
		}
	};
}

let client: KiriminAjaClient | null | undefined;

/** Lazy singleton; `null` when KiriminAja is not configured. */
export function getKiriminAja(): KiriminAjaClient | null {
	if (client === undefined) {
		const config = loadKiriminAjaConfig();
		client = config ? createKiriminAjaClient(config) : null;
	}
	return client;
}
