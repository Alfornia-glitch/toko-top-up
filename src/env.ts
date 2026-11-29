import { defineEnvVars } from '@sveltejs/kit/env';

function provider<const T extends readonly string[]>(name: string, allowed: T) {
	return (value: string | undefined): T[number] => {
		if (!value) {
			throw new Error(`${name} is required (expected one of: ${allowed.join(', ')})`);
		}

		if (!(allowed as readonly string[]).includes(value)) {
			throw new Error(`${name} must be one of: ${allowed.join(', ')} (received "${value}")`);
		}

		return value as T[number];
	};
}

export const variables = defineEnvVars({
	DB_PROVIDER: {
		description: 'Database backend: "sqlite" (local better-sqlite3 file) or "postgres" (Supabase)',
		schema: provider('DB_PROVIDER', ['sqlite', 'postgres'] as const)
	},
	STORAGE_PROVIDER: {
		description: 'Media backend: "supabase" (Storage) or "rustfs" (S3-compatible)',
		schema: provider('STORAGE_PROVIDER', ['supabase', 'rustfs'] as const)
	},
	SQLITE_PATH: {
		description: 'File path of the local SQLite database, used when DB_PROVIDER=sqlite',
		schema: (value) => value || './data/ecommerce.sqlite'
	},
	DATABASE_URL: {
		description:
			'Supabase Postgres connection string (session pooler recommended), required when DB_PROVIDER=postgres',
		schema: (value) => value
	},
	BETTER_AUTH_SECRET: {},
	BETTER_AUTH_URL: {},
	GOOGLE_CLIENT_ID: { schema: (value) => value },
	GOOGLE_CLIENT_SECRET: { schema: (value) => value },
	SUPABASE_URL: {
		description: 'Project URL of the Supabase instance, e.g. https://<project-ref>.supabase.co',
		schema: (value) => value
	},
	SUPABASE_SECRET_KEY: {
		description:
			'Server-only secret key (sb_secret_…) used to write to Storage; bypasses Storage RLS',
		schema: (value) => value
	},
	SUPABASE_STORAGE_BUCKET: {
		description: 'Name of the public Storage bucket that receives uploaded media',
		schema: (value) => value
	},
	RUSTFS_ENDPOINT: {
		description: 'Base URL of the RustFS/S3-compatible endpoint, e.g. http://127.0.0.1:9000',
		schema: (value) => value
	},
	RUSTFS_REGION: {
		description: 'S3 region string reported to RustFS',
		schema: (value) => value || 'us-east-1'
	},
	RUSTFS_BUCKET: {
		description: 'Bucket that receives uploaded media',
		schema: (value) => value
	},
	RUSTFS_ACCESS_KEY: {
		description: 'Access key id for the RustFS/S3-compatible endpoint',
		schema: (value) => value
	},
	RUSTFS_SECRET_KEY: {
		description: 'Secret access key for the RustFS/S3-compatible endpoint',
		schema: (value) => value
	},
	RUSTFS_PUBLIC_URL: {
		description: 'Public base URL used to build permanent media URLs (no trailing slash)',
		schema: (value) => value
	},
	QRIS_IMAGE_URL: {
		description:
			'Merchant QRIS image shown at payment time (URL or /static path); required for QRIS',
		schema: (value) => value
	},
	PAYMENT_PROOF_DIR: {
		description: 'Private directory for payment proof images (must not be publicly served)',
		schema: (value) => value || './data/payment-proofs'
	},
	PAYMENT_WINDOW_MINUTES: {
		description: 'Minutes a customer has to pay and upload proof before the order expires',
		schema: (value) => value
	},
	NETLIFY_PURGE_API_TOKEN: {
		description:
			'Injected by Netlify into functions; lets admin writes purge the CDN-cached storefront',
		schema: (value) => value
	},
	SITE_ID: {
		description: 'Netlify site id, injected by Netlify; used with NETLIFY_PURGE_API_TOKEN',
		schema: (value) => value
	},
	PAYMENT_EXPIRE_SECRET: {
		description: 'Shared secret for the scheduled POST /api/internal/payments/expire endpoint',
		schema: (value) => value
	},
	KIRIMINAJA_API_KEY: {
		description:
			'KiriminAja API key (Bearer token). Also authenticates webhooks from KiriminAja. Live shipping is enabled only when this and KIRIMINAJA_ORIGIN_DISTRICT_ID are set',
		schema: (value) => value
	},
	KIRIMINAJA_MODE: {
		description: 'KiriminAja environment: "sandbox" (default) or "production"',
		schema: (value) => value
	},
	KIRIMINAJA_COURIERS: {
		description: 'Optional comma-separated courier codes that limit the rates shown at checkout',
		schema: (value) => value
	},
	KIRIMINAJA_ORIGIN_DISTRICT_ID: {
		description: 'KiriminAja kecamatan (district) id of the warehouse the parcels leave from',
		schema: (value) => value
	},
	KIRIMINAJA_ORIGIN_SUBDISTRICT_ID: {
		description: 'KiriminAja kelurahan (subdistrict) id of the warehouse',
		schema: (value) => value
	},
	KIRIMINAJA_ORIGIN_NAME: {
		description: 'Sender name printed on pickups',
		schema: (value) => value
	},
	KIRIMINAJA_ORIGIN_PHONE: {
		description: 'Sender phone number for pickups',
		schema: (value) => value
	},
	KIRIMINAJA_ORIGIN_ADDRESS: {
		description: 'Full street address of the warehouse',
		schema: (value) => value
	},
	KIRIMINAJA_ORIGIN_ZIPCODE: {
		description: 'Postal code of the warehouse',
		schema: (value) => value
	},
	KIRIMINAJA_ORIGIN_LAT: {
		description: 'Latitude of the warehouse',
		schema: (value) => value
	},
	KIRIMINAJA_ORIGIN_LNG: {
		description: 'Longitude of the warehouse',
		schema: (value) => value
	},
	IPAYMU_VA: {
		description: 'iPaymu virtual account number; also the key that signs callbacks',
		schema: (value) => value
	},
	IPAYMU_API_KEY: {
		description: 'iPaymu API key used to sign requests. Server-only.',
		schema: (value) => value
	},
	IPAYMU_SANDBOX: {
		description: 'Use the iPaymu sandbox (default true). Set to "false" for production.',
		schema: (value) => (value ?? 'true').trim().toLowerCase() !== 'false'
	},
	PUBLIC_BASE_URL: {
		description:
			'Public origin used to build iPaymu return, cancel and notify URLs (no trailing slash). Falls back to ORIGIN, then BETTER_AUTH_URL.',
		schema: (value) => value
	},
	ORIGIN: {
		description: 'Public origin read by adapter-node for the built server over plain HTTP',
		schema: (value) => value
	}
});
