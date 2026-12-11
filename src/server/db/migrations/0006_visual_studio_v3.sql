ALTER TABLE `site_settings` ADD `background_style` text DEFAULT 'minimal' NOT NULL;--> statement-breakpoint
ALTER TABLE `site_settings` ADD `background_image_url` text;--> statement-breakpoint
ALTER TABLE `site_settings` ADD `background_scrim_opacity` integer DEFAULT 62 NOT NULL;--> statement-breakpoint
ALTER TABLE `site_settings` ADD `background_blur` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `site_settings` ADD `font_pair` text DEFAULT 'geist-jetbrains' NOT NULL;
