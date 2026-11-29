import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	const options = await locals.services.checkout.checkout.getPaymentOptions();
	return { ipaymuAvailable: options.ok && options.value.ipaymuAvailable };
};
