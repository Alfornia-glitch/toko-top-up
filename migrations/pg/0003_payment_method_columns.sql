ALTER TABLE "shop"."orders_payments" ADD COLUMN "method" text;--> statement-breakpoint
ALTER TABLE "shop"."orders_payments" ADD COLUMN "provider_session_id" text;--> statement-breakpoint
ALTER TABLE "shop"."orders_payments" ADD COLUMN "checkout_url" text;--> statement-breakpoint
ALTER TABLE "shop"."orders_payments" ADD COLUMN "note" text
