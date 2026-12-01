import { goto } from '$app/navigation';
import { api, unwrap } from '../shared/http.ts';
import type { CheckoutFormEntry } from './account-form.ts';
import { cart } from './cart.svelte.ts';
import { checkout } from './checkout.svelte.ts';

/** `manual` is settled by an admin, `ipaymu` redirects to the gateway, `qris` shows the merchant QR. */
export type PaymentMode = 'manual' | 'ipaymu' | 'qris';
export type ManualMethod = 'cash' | 'bank_transfer' | 'other';

/** The `payment` part of POST /api/checkout. */
export type PaymentPayload =
	{ method: 'ipaymu' } | { method: 'qris' } | { method: 'manual'; manualMethod: ManualMethod };

/** The body of POST /api/checkout, without the note (added from the checkout store). */
export interface CheckoutBody {
	addressId?: string | null;
	shippingId?: string | null;
	forms: CheckoutFormEntry[];
	couponCode: string | null;
	payment: PaymentPayload;
}

interface PlacedOrder {
	orderId: string;
	orderNumber: string;
	redirectUrl?: string;
	payment?: { id: string };
}

export function paymentPayload(mode: PaymentMode, manualMethod: ManualMethod): PaymentPayload {
	if (mode === 'ipaymu') return { method: 'ipaymu' };
	if (mode === 'qris') return { method: 'qris' };
	return { method: 'manual', manualMethod };
}

/**
 * POST /api/checkout, then clears the checkout state and the cart and sends the buyer on: iPaymu to
 * its gateway, QRIS to the payment page, manual payments to the order page. Throws the ApiError on
 * failure and leaves the checkout state and the cart as they were.
 */
export async function submitCheckout(body: CheckoutBody): Promise<void> {
	const result = unwrap(
		await api.post<{ data: PlacedOrder }>('/api/checkout', {
			...body,
			note: checkout.note || null
		})
	);

	checkout.clear();
	await cart.refresh();

	// iPaymu: the buyer pays on the gateway page; the order is settled by its callback.
	if (result.redirectUrl) {
		window.location.href = result.redirectUrl;
		return;
	}
	if (body.payment.method === 'qris') {
		await goto('/account/payments/' + encodeURIComponent(result.payment?.id ?? result.orderId));
		return;
	}
	await goto('/account/order-tracking?order=' + encodeURIComponent(result.orderNumber));
}

/** The cart store keeps API failures in `error` instead of throwing; this turns them into a throw. */
async function cartCall(call: () => Promise<void>): Promise<void> {
	await call();
	if (cart.error) throw new Error(cart.error);
}

/**
 * Buy-now: leaves only `quantity` of `variantId` in the cart. Other lines are removed, then this
 * line is added or set to `quantity`.
 */
export async function setOnlyCartItem(variantId: string, quantity: number): Promise<void> {
	for (const item of [...cart.items]) {
		if (item.variantId === variantId) continue;
		await cartCall(() => cart.remove(item.id));
	}

	const line = cart.items.find((item) => item.variantId === variantId);
	if (!line) {
		await cartCall(() => cart.add(variantId, quantity));
	} else if (line.quantity !== quantity) {
		await cartCall(() => cart.update(line.id, quantity));
	}
}

/** Applies a coupon to the cart; the API's error (already translated) is thrown. */
export async function applyCouponCode(code: string): Promise<void> {
	await cartCall(() => cart.applyCoupon(code));
}
