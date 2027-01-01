CREATE TABLE `festival_events` (
	`id` text PRIMARY KEY NOT NULL,
	`key` text NOT NULL,
	`label` text NOT NULL,
	`date` text NOT NULL,
	`region` text
);
--> statement-breakpoint
CREATE TABLE `gap_suggestions` (
	`id` text PRIMARY KEY NOT NULL,
	`archetype` text NOT NULL,
	`label` text NOT NULL,
	`unlock_count` integer NOT NULL,
	`sample_outfits` text,
	`wardrobe_version` integer NOT NULL,
	`dismissed_at` text,
	`computed_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `garment_units` (
	`id` text PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`name` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	CONSTRAINT "garment_units_kind" CHECK("garment_units"."kind" IN ('saree_set','kurta_set','lehenga_set','sherwani_set','other')),
	CONSTRAINT "garment_units_name_len" CHECK(length("garment_units"."name") <= 80)
);
--> statement-breakpoint
CREATE TABLE `items` (
	`id` text PRIMARY KEY NOT NULL,
	`unit_id` text,
	`unit_role` text,
	`name` text NOT NULL,
	`category` text NOT NULL,
	`subcategory` text,
	`is_indian_wear` integer DEFAULT false NOT NULL,
	`cutout_path` text NOT NULL,
	`thumb_path` text NOT NULL,
	`primary_hex` text NOT NULL,
	`primary_l` real NOT NULL,
	`primary_a` real NOT NULL,
	`primary_b` real NOT NULL,
	`secondary_hex` text,
	`color_name` text NOT NULL,
	`pattern` text DEFAULT 'solid' NOT NULL,
	`formality` integer NOT NULL,
	`warmth` integer DEFAULT 2 NOT NULL,
	`season_mask` integer DEFAULT 15 NOT NULL,
	`fabric_feel` text,
	`is_statement` integer DEFAULT false NOT NULL,
	`metal` text,
	`embedding` blob,
	`photo_count` integer DEFAULT 1 NOT NULL,
	`source` text NOT NULL,
	`confirmed_at` text NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`wear_count` integer DEFAULT 0 NOT NULL,
	`last_worn_at` text,
	`price_inr` integer,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`unit_id`) REFERENCES `garment_units`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "items_unit_role" CHECK("items"."unit_role" IS NULL OR "items"."unit_role" IN ('saree','blouse','petticoat','kurta','bottom','dupatta','lehenga','choli','sherwani','jacket')),
	CONSTRAINT "items_name_len" CHECK(length("items"."name") <= 80),
	CONSTRAINT "items_is_indian_wear" CHECK("items"."is_indian_wear" IN (0,1)),
	CONSTRAINT "items_primary_hex" CHECK("items"."primary_hex" GLOB '#[0-9A-Fa-f][0-9A-Fa-f][0-9A-Fa-f][0-9A-Fa-f][0-9A-Fa-f][0-9A-Fa-f]'),
	CONSTRAINT "items_pattern" CHECK("items"."pattern" IN ('solid','stripe','check','print','embroidery','floral','geometric','other')),
	CONSTRAINT "items_formality" CHECK("items"."formality" BETWEEN 1 AND 5),
	CONSTRAINT "items_warmth" CHECK("items"."warmth" BETWEEN 1 AND 5),
	CONSTRAINT "items_metal" CHECK("items"."metal" IS NULL OR "items"."metal" IN ('gold','silver','rose','none')),
	CONSTRAINT "items_source" CHECK("items"."source" IN ('scan','manual')),
	CONSTRAINT "items_status" CHECK("items"."status" IN ('active','archived','donated')),
	CONSTRAINT "items_price_inr" CHECK("items"."price_inr" IS NULL OR "items"."price_inr" >= 0)
);
--> statement-breakpoint
CREATE INDEX `idx_items_category` ON `items` (`category`) WHERE "items"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX `idx_items_status` ON `items` (`status`) WHERE "items"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX `idx_items_last_worn` ON `items` (`last_worn_at`);--> statement-breakpoint
CREATE INDEX `idx_items_unit` ON `items` (`unit_id`);--> statement-breakpoint
CREATE TABLE `occasions` (
	`id` text PRIMARY KEY NOT NULL,
	`key` text NOT NULL,
	`label` text NOT NULL,
	`formality_min` integer NOT NULL,
	`formality_max` integer NOT NULL,
	`prefers_indian` integer DEFAULT false NOT NULL,
	CONSTRAINT "occasions_formality_min" CHECK("occasions"."formality_min" BETWEEN 1 AND 5),
	CONSTRAINT "occasions_formality_max" CHECK("occasions"."formality_max" BETWEEN 1 AND 5)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `occasions_key_unique` ON `occasions` (`key`);--> statement-breakpoint
CREATE TABLE `outfit_feedback` (
	`id` text PRIMARY KEY NOT NULL,
	`outfit_id` text NOT NULL,
	`signal` text NOT NULL,
	`reason_code` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`outfit_id`) REFERENCES `outfits`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "outfit_feedback_signal" CHECK("outfit_feedback"."signal" IN ('up','down','skip')),
	CONSTRAINT "outfit_feedback_reason_code" CHECK("outfit_feedback"."reason_code" IS NULL OR "outfit_feedback"."reason_code" IN ('too_formal','too_casual','colours','uncomfortable','repeat','other'))
);
--> statement-breakpoint
CREATE TABLE `outfit_items` (
	`outfit_id` text NOT NULL,
	`item_id` text NOT NULL,
	`slot` text NOT NULL,
	PRIMARY KEY(`outfit_id`, `item_id`),
	FOREIGN KEY (`outfit_id`) REFERENCES `outfits`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`item_id`) REFERENCES `items`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `outfits` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text,
	`occasion_id` text,
	`source` text NOT NULL,
	`anchor_item_id` text,
	`score` real,
	`reason_text` text,
	`reason_tags` text,
	`rules_version` integer NOT NULL,
	`is_saved` integer DEFAULT false NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`occasion_id`) REFERENCES `occasions`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`anchor_item_id`) REFERENCES `items`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "outfits_source" CHECK("outfits"."source" IN ('engine','user','fix_my_outfit'))
);
--> statement-breakpoint
CREATE TABLE `rejected_signatures` (
	`id` text PRIMARY KEY NOT NULL,
	`embedding` blob NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `rules_config` (
	`key` text PRIMARY KEY NOT NULL,
	`version` integer NOT NULL,
	`value_json` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `scan_assets` (
	`asset_hash` text PRIMARY KEY NOT NULL,
	`scan_run_id` text NOT NULL,
	`had_person` integer NOT NULL,
	`result` text NOT NULL,
	`processed_at` text NOT NULL,
	FOREIGN KEY (`scan_run_id`) REFERENCES `scan_runs`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "scan_assets_result" CHECK("scan_assets"."result" IN ('skipped','candidates','failed'))
);
--> statement-breakpoint
CREATE TABLE `scan_candidates` (
	`id` text PRIMARY KEY NOT NULL,
	`scan_run_id` text NOT NULL,
	`crop_path` text NOT NULL,
	`predicted_category` text NOT NULL,
	`confidence` real NOT NULL,
	`primary_hex` text NOT NULL,
	`embedding` blob,
	`photo_count` integer DEFAULT 1 NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`item_id` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`scan_run_id`) REFERENCES `scan_runs`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`item_id`) REFERENCES `items`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "scan_candidates_confidence" CHECK("scan_candidates"."confidence" BETWEEN 0 AND 1),
	CONSTRAINT "scan_candidates_status" CHECK("scan_candidates"."status" IN ('pending','accepted','rejected','merged'))
);
--> statement-breakpoint
CREATE INDEX `idx_candidates_status` ON `scan_candidates` (`status`);--> statement-breakpoint
CREATE TABLE `scan_runs` (
	`id` text PRIMARY KEY NOT NULL,
	`started_at` text NOT NULL,
	`finished_at` text,
	`cursor` text,
	`assets_seen` integer DEFAULT 0 NOT NULL,
	`assets_with_person` integer DEFAULT 0 NOT NULL,
	`items_found` integer DEFAULT 0 NOT NULL,
	`status` text NOT NULL,
	CONSTRAINT "scan_runs_status" CHECK("scan_runs"."status" IN ('running','paused','done','cancelled','failed'))
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `sync_queue` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`table_name` text NOT NULL,
	`row_id` text NOT NULL,
	`op` text NOT NULL,
	`created_at` text NOT NULL,
	CONSTRAINT "sync_queue_op" CHECK("sync_queue"."op" IN ('upsert','delete'))
);
--> statement-breakpoint
CREATE TABLE `taste_profile` (
	`key` text PRIMARY KEY NOT NULL,
	`value` real NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `wear_log` (
	`id` text PRIMARY KEY NOT NULL,
	`outfit_id` text,
	`worn_on` text NOT NULL,
	`occasion_id` text,
	`weather_json` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`outfit_id`) REFERENCES `outfits`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`occasion_id`) REFERENCES `occasions`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `idx_wear_log_date` ON `wear_log` (`worn_on`);--> statement-breakpoint
CREATE TABLE `wear_log_items` (
	`wear_log_id` text NOT NULL,
	`item_id` text NOT NULL,
	PRIMARY KEY(`wear_log_id`, `item_id`),
	FOREIGN KEY (`wear_log_id`) REFERENCES `wear_log`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`item_id`) REFERENCES `items`(`id`) ON UPDATE no action ON DELETE cascade
);
