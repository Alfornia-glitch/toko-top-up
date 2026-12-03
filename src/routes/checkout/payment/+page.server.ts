import type { PageServerLoad } from './$types';

// Same offers as the top-up product page: enabled by the superadmin and available.
export const load: PageServerLoad = async ({ locals }) => {
	const options = await locals.services.checkout.checkout.getPaymentOptions();
	return {
		paymentOptions: options.ok
			? { methods: options.value.methods, manualOptions: options.value.manualOptions }
			: { methods: [], manualOptions: [] }
	};
};
