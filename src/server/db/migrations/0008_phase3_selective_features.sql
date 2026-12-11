ALTER TABLE `links` ADD `is_age_restricted` integer DEFAULT 0 NOT NULL;
--> statement-breakpoint
ALTER TABLE `site_settings` ADD `vcard_enabled` integer DEFAULT 1 NOT NULL;
