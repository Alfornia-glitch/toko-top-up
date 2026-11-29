ALTER TABLE `customers_addresses` ADD `district_id` integer;--> statement-breakpoint
ALTER TABLE `customers_addresses` ADD `subdistrict_id` integer;--> statement-breakpoint
ALTER TABLE `orders_shipments` ADD `provider` text DEFAULT 'manual' NOT NULL;--> statement-breakpoint
ALTER TABLE `orders_shipments` ADD `external_id` text;--> statement-breakpoint
CREATE INDEX `orders_shipments_external_idx` ON `orders_shipments` (`external_id`);
