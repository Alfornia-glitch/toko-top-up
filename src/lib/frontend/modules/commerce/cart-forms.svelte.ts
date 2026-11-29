import { api, unwrap } from '../shared/http.ts';
import type { CartProductForms } from './models.ts';

type CartFormsPayload = { data: CartProductForms[] };

/** Account forms of the products in the cart (`GET /api/cart/forms`). Empty when none need a form. */
class CartFormsStore {
	groups = $state<CartProductForms[]>([]);
	loaded = $state(false);

	/** Whether any cart product needs the account step. */
	readonly needed = $derived(this.groups.length > 0);

	/** Keeps the previous groups when the request fails, so a flaky call does not skip the account step. */
	async load(): Promise<void> {
		try {
			this.groups = unwrap(await api.get<CartFormsPayload>('/api/cart/forms'));
		} catch {
			// Keep the last known groups; the server re-validates at placement anyway.
		} finally {
			this.loaded = true;
		}
	}
}

export const cartForms = new CartFormsStore();
