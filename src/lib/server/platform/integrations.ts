import {
	DB_PROVIDER,
	GOOGLE_CLIENT_ID,
	GOOGLE_CLIENT_SECRET,
	IPAYMU_API_KEY,
	IPAYMU_SANDBOX,
	IPAYMU_VA,
	RUSTFS_ENDPOINT,
	STORAGE_PROVIDER,
	SUPABASE_URL
} from '$app/env/private';

export function integrationsStatus() {
	return {
		db: { provider: DB_PROVIDER, configured: true },
		storage: {
			provider: STORAGE_PROVIDER,
			configured: STORAGE_PROVIDER === 'supabase' ? Boolean(SUPABASE_URL) : Boolean(RUSTFS_ENDPOINT)
		},
		google: { configured: Boolean(GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET) },
		paymentGateway: {
			provider: 'ipaymu',
			configured: Boolean(IPAYMU_VA && IPAYMU_API_KEY),
			note:
				IPAYMU_VA && IPAYMU_API_KEY
					? `iPaymu ${IPAYMU_SANDBOX ? 'sandbox' : 'production'}`
					: 'Set IPAYMU_VA and IPAYMU_API_KEY to offer iPaymu checkout.'
		}
	};
}
