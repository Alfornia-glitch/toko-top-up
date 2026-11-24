ALTER TABLE "shop"."marketing_gift_card_transactions" DROP CONSTRAINT "marketing_gift_card_transactions_gift_card_id_marketing_gift_cards_id_fk";
--> statement-breakpoint
ALTER TABLE "shop"."catalog_inventory_movements" DROP CONSTRAINT "catalog_inventory_movements_variant_id_catalog_product_variants_id_fk";
--> statement-breakpoint
ALTER TABLE "shop"."catalog_product_option_values" DROP CONSTRAINT "catalog_product_option_values_option_id_catalog_product_options_id_fk";
--> statement-breakpoint
ALTER TABLE "shop"."orders_payments" ADD COLUMN "method" text;--> statement-breakpoint
ALTER TABLE "shop"."orders_payments" ADD COLUMN "provider_session_id" text;--> statement-breakpoint
ALTER TABLE "shop"."orders_payments" ADD COLUMN "checkout_url" text;--> statement-breakpoint
ALTER TABLE "shop"."orders_payments" ADD COLUMN "note" text;--> statement-breakpoint
ALTER TABLE "shop"."marketing_gift_card_transactions" ADD CONSTRAINT "marketing_gift_card_tx_gift_card_id_fk" FOREIGN KEY ("gift_card_id") REFERENCES "shop"."marketing_gift_cards"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shop"."catalog_inventory_movements" ADD CONSTRAINT "catalog_inventory_movements_variant_id_fk" FOREIGN KEY ("variant_id") REFERENCES "shop"."catalog_product_variants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shop"."catalog_product_option_values" ADD CONSTRAINT "catalog_option_values_option_id_fk" FOREIGN KEY ("option_id") REFERENCES "shop"."catalog_product_options"("id") ON DELETE cascade ON UPDATE no action;