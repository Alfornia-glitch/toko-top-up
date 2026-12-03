CREATE TABLE "shop"."accounting_accounts" (
	"id" text PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"type" text NOT NULL,
	"subtype" text NOT NULL,
	"normal_balance" text NOT NULL,
	"is_cash" boolean DEFAULT false NOT NULL,
	"is_system" boolean DEFAULT false NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "accounting_accounts_code_unique" UNIQUE("code")
);--> statement-breakpoint
CREATE TABLE "shop"."accounting_journal_lines" (
	"id" text PRIMARY KEY NOT NULL,
	"journal_id" text NOT NULL,
	"account_id" text NOT NULL,
	"debit" integer DEFAULT 0 NOT NULL,
	"credit" integer DEFAULT 0 NOT NULL,
	"memo" text,
	"line_no" integer NOT NULL
);--> statement-breakpoint
CREATE TABLE "shop"."accounting_journals" (
	"id" text PRIMARY KEY NOT NULL,
	"number" text NOT NULL,
	"entry_date" text NOT NULL,
	"description" text NOT NULL,
	"category" text DEFAULT 'operating' NOT NULL,
	"kind" text NOT NULL,
	"source_type" text,
	"source_id" text,
	"source_event" text,
	"reverses_journal_id" text,
	"voided_by_journal_id" text,
	"counterparty" text,
	"memo_json" text,
	"created_by" text,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "accounting_journals_number_unique" UNIQUE("number")
);--> statement-breakpoint
CREATE TABLE "shop"."accounting_sequences" (
	"period" text PRIMARY KEY NOT NULL,
	"last_number" integer DEFAULT 0 NOT NULL
);--> statement-breakpoint
CREATE TABLE "shop"."accounting_settings" (
	"key" text PRIMARY KEY NOT NULL,
	"value" text NOT NULL
);--> statement-breakpoint
CREATE TABLE "shop"."accounting_variant_costs" (
	"variant_id" text PRIMARY KEY NOT NULL,
	"cost" integer NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);--> statement-breakpoint
ALTER TABLE "shop"."accounting_journal_lines" ADD CONSTRAINT "accounting_journal_lines_journal_id_accounting_journals_id_fk" FOREIGN KEY ("journal_id") REFERENCES "shop"."accounting_journals"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shop"."accounting_journal_lines" ADD CONSTRAINT "accounting_journal_lines_account_id_accounting_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "shop"."accounting_accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "accounting_accounts_type_idx" ON "shop"."accounting_accounts" USING btree ("type");--> statement-breakpoint
CREATE INDEX "accounting_journal_lines_account_idx" ON "shop"."accounting_journal_lines" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "accounting_journal_lines_journal_idx" ON "shop"."accounting_journal_lines" USING btree ("journal_id");--> statement-breakpoint
CREATE UNIQUE INDEX "accounting_journals_source_uidx" ON "shop"."accounting_journals" USING btree ("source_type","source_id","source_event");--> statement-breakpoint
CREATE INDEX "accounting_journals_entry_date_idx" ON "shop"."accounting_journals" USING btree ("entry_date");--> statement-breakpoint
CREATE INDEX "accounting_journals_kind_idx" ON "shop"."accounting_journals" USING btree ("kind");
