ALTER TABLE "shop"."customers_addresses" ADD COLUMN "district_id" integer;--> statement-breakpoint
ALTER TABLE "shop"."customers_addresses" ADD COLUMN "subdistrict_id" integer;--> statement-breakpoint
ALTER TABLE "shop"."orders_shipments" ADD COLUMN "provider" text DEFAULT 'manual' NOT NULL;--> statement-breakpoint
ALTER TABLE "shop"."orders_shipments" ADD COLUMN "external_id" text;--> statement-breakpoint
CREATE INDEX "orders_shipments_external_idx" ON "shop"."orders_shipments" USING btree ("external_id");
