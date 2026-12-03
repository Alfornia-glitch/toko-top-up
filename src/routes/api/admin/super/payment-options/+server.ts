import type { RequestHandler } from './$types';
import { requireSuperadmin } from '#lib/server/http/access.ts';
import { auditRequest } from '#lib/server/http/audit.ts';
import { paymentMethodsWriteSchema } from '#lib/server/http/admin-validation.ts';
import { integrationsStatus } from '#lib/server/platform/integrations.ts';
import { unwrap } from '#shared';
import {
	mergePaymentMethods,
	PAYMENT_METHODS_SETTING_KEY,
	resolvePaymentOffers
} from '#shared/payment-methods.ts';

/** Superadmin: the stored payment toggles, what buyers are offered now, and provider status. */
export const GET: RequestHandler = async ({ locals }) => {
	const denied = requireSuperadmin(locals.user);
	if (denied) return denied;

	const settings = unwrap(await locals.services.storefront.storefront.getPaymentMethods());
	const options = unwrap(await locals.services.checkout.checkout.getPaymentOptions());
	const integrations = integrationsStatus();

	return Response.json({
		data: {
			settings,
			offers: { methods: options.methods, manualOptions: options.manualOptions },
			availability: options.availability,
			providers: { qris: integrations.qris, ipaymu: integrations.paymentGateway }
		}
	});
};

/**
 * Superadmin: merges the sent flags over the stored toggles. Refuses a save that would offer no
 * method at all, so a store cannot end up with an empty checkout by its own hand.
 */
export const PUT: RequestHandler = async (event) => {
	const denied = requireSuperadmin(event.locals.user);
	if (denied) return denied;

	let body: unknown;
	try {
		body = await event.request.json();
	} catch {
		return Response.json(
			{ error: 'Expected a JSON body', code: 'invalid_json_body' },
			{ status: 400 }
		);
	}

	const parsed = paymentMethodsWriteSchema.safeParse(body);
	if (!parsed.success) {
		return Response.json(
			{ error: 'Invalid payment methods payload', code: 'VALIDATION_ERROR' },
			{ status: 422 }
		);
	}

	const { services } = event.locals;
	const before = unwrap(await services.storefront.storefront.getPaymentMethods());
	const { availability } = unwrap(await services.checkout.checkout.getPaymentOptions());
	const after = mergePaymentMethods(before, parsed.data);
	const offers = resolvePaymentOffers(after, availability);

	if (offers.methods.length === 0) {
		return Response.json(
			{ error: 'Turn on at least one payment method', code: 'payment_methods_none_enabled' },
			{ status: 422 }
		);
	}

	unwrap(
		await services.content.content.putSettings(
			{ [PAYMENT_METHODS_SETTING_KEY]: after },
			event.locals.actor
		)
	);

	await auditRequest(event, event.locals.user!.id, {
		action: 'settings.payment_methods',
		entityType: 'site_settings',
		before,
		after
	});

	return Response.json({ data: { settings: after, offers } });
};
