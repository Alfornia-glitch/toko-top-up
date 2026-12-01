import {
	DB_PROVIDER,
	GOOGLE_CLIENT_ID,
	GOOGLE_CLIENT_SECRET,
	IPAYMU_API_KEY,
	IPAYMU_SANDBOX,
	IPAYMU_VA,
	QRIS_IMAGE_URL,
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
		},
		// QRIS is offered whenever the superadmin enables it; this only tells the admin whether the QR image is set.
		qris: {
			configured: Boolean(QRIS_IMAGE_URL),
			note: QRIS_IMAGE_URL
				? 'QRIS image is set.'
				: 'Set QRIS_IMAGE_URL, otherwise buyers see a missing-QR message.'
		}
	};
}
