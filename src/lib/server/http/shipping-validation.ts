import { z } from 'zod';

export const shippingRatesQuerySchema = z.object({
	addressId: z.string().trim().min(1).max(64)
});

export const shippingAddressQuerySchema = z.object({
	search: z.string().trim().min(3).max(100)
});

export const kiriminajaBookSchema = z.object({
	schedule: z.string().trim().min(1).max(40).optional().nullable()
});

/** KiriminAja requires a reason of 5 to 200 characters. */
export const kiriminajaCancelSchema = z.object({
	reason: z.string().trim().min(5).max(200)
});

export type KiriminAjaBookInput = z.infer<typeof kiriminajaBookSchema>;
export type KiriminAjaCancelInput = z.infer<typeof kiriminajaCancelSchema>;
