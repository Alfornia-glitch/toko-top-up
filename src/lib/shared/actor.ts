export type Role = 'customer' | 'admin' | 'superadmin' | 'system';

export type Permission =
	| 'admin:access'
	| 'super:access'
	| 'catalog:read'
	| 'catalog:write'
	| 'catalog:inventory:read'
	| 'catalog:inventory:write'
	| 'payments:settle'
	| 'accounting:read'
	| 'accounting:write';

export interface Actor {
	readonly id: string;
	readonly role: Role;
	readonly permissions: ReadonlySet<Permission>;
}

/**
 * Acts for the iPaymu payment callback. Its only permission is `payments:settle`, which no
 * user role grants, so it can settle and fail payments without any admin access.
 */
export const PAYMENT_WEBHOOK_ACTOR: Actor = {
	id: 'system:ipaymu-webhook',
	role: 'system',
	permissions: new Set<Permission>(['payments:settle'])
};
