CREATE TABLE `accounting_accounts` (
	`id` text PRIMARY KEY NOT NULL,
	`code` text NOT NULL,
	`name` text NOT NULL,
	`type` text NOT NULL,
	`subtype` text NOT NULL,
	`normal_balance` text NOT NULL,
	`is_cash` integer DEFAULT false NOT NULL,
	`is_system` integer DEFAULT false NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);--> statement-breakpoint
CREATE UNIQUE INDEX `accounting_accounts_code_unique` ON `accounting_accounts` (`code`);--> statement-breakpoint
CREATE INDEX `accounting_accounts_type_idx` ON `accounting_accounts` (`type`);--> statement-breakpoint
CREATE TABLE `accounting_journal_lines` (
	`id` text PRIMARY KEY NOT NULL,
	`journal_id` text NOT NULL,
	`account_id` text NOT NULL,
	`debit` integer DEFAULT 0 NOT NULL,
	`credit` integer DEFAULT 0 NOT NULL,
	`memo` text,
	`line_no` integer NOT NULL,
	FOREIGN KEY (`journal_id`) REFERENCES `accounting_journals`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`account_id`) REFERENCES `accounting_accounts`(`id`) ON UPDATE no action ON DELETE no action
);--> statement-breakpoint
CREATE INDEX `accounting_journal_lines_account_idx` ON `accounting_journal_lines` (`account_id`);--> statement-breakpoint
CREATE INDEX `accounting_journal_lines_journal_idx` ON `accounting_journal_lines` (`journal_id`);--> statement-breakpoint
CREATE TABLE `accounting_journals` (
	`id` text PRIMARY KEY NOT NULL,
	`number` text NOT NULL,
	`entry_date` text NOT NULL,
	`description` text NOT NULL,
	`category` text DEFAULT 'operating' NOT NULL,
	`kind` text NOT NULL,
	`source_type` text,
	`source_id` text,
	`source_event` text,
	`reverses_journal_id` text,
	`voided_by_journal_id` text,
	`counterparty` text,
	`memo_json` text,
	`created_by` text,
	`created_at` integer NOT NULL
);--> statement-breakpoint
CREATE UNIQUE INDEX `accounting_journals_number_unique` ON `accounting_journals` (`number`);--> statement-breakpoint
CREATE UNIQUE INDEX `accounting_journals_source_uidx` ON `accounting_journals` (`source_type`,`source_id`,`source_event`);--> statement-breakpoint
CREATE INDEX `accounting_journals_entry_date_idx` ON `accounting_journals` (`entry_date`);--> statement-breakpoint
CREATE INDEX `accounting_journals_kind_idx` ON `accounting_journals` (`kind`);--> statement-breakpoint
CREATE TABLE `accounting_sequences` (
	`period` text PRIMARY KEY NOT NULL,
	`last_number` integer DEFAULT 0 NOT NULL
);--> statement-breakpoint
CREATE TABLE `accounting_settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL
);--> statement-breakpoint
CREATE TABLE `accounting_variant_costs` (
	`variant_id` text PRIMARY KEY NOT NULL,
	`cost` integer NOT NULL,
	`updated_at` integer NOT NULL
);
