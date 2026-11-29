CREATE TABLE "shop"."catalog_form_templates" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"fields_json" jsonb NOT NULL,
	"created_by" text,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "catalog_form_templates_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "shop"."catalog_product_forms" (
	"id" text PRIMARY KEY NOT NULL,
	"product_id" text NOT NULL,
	"template_id" text,
	"name" text NOT NULL,
	"description" text,
	"is_default" boolean DEFAULT false NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"fields_json" jsonb,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "shop"."catalog_product_forms" ADD CONSTRAINT "catalog_product_forms_product_id_catalog_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "shop"."catalog_products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shop"."catalog_product_forms" ADD CONSTRAINT "catalog_product_forms_template_id_catalog_form_templates_id_fk" FOREIGN KEY ("template_id") REFERENCES "shop"."catalog_form_templates"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "catalog_product_forms_product_position_idx" ON "shop"."catalog_product_forms" USING btree ("product_id","position");