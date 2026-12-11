ALTER TABLE `site_settings` ADD `ambient_particles` text DEFAULT 'none' NOT NULL;--> statement-breakpoint
ALTER TABLE `site_settings` ADD `title_effect` text DEFAULT 'static' NOT NULL;--> statement-breakpoint
ALTER TABLE `site_settings` ADD `hero_style` text DEFAULT 'compact' NOT NULL;--> statement-breakpoint
ALTER TABLE `site_settings` ADD `hero_banner_url` text;--> statement-breakpoint
ALTER TABLE `site_settings` ADD `social_chips_style` text DEFAULT 'default' NOT NULL;--> statement-breakpoint
ALTER TABLE `site_settings` ADD `scroll_auto_activate` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `site_settings` ADD `sticky_mobile_bar` integer DEFAULT 0 NOT NULL;