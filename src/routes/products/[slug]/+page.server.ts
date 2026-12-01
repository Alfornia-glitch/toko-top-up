import type { PageServerLoad } from './$types';

// Same payment options as /checkout/payment: the top-up layout offers iPaymu only when it is available.
export const load: PageServerLoad = async ({ locals }) => {
	const options = await locals.services.checkout.checkout.getPaymentOptions();
	return { ipaymuAvailable: options.ok && options.value.ipaymuAvailable };
};
