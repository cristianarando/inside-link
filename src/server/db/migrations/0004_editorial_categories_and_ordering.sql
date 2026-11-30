CREATE TABLE IF NOT EXISTS `categories` (
	`slug` text PRIMARY KEY NOT NULL,
	`label` text NOT NULL,
	`description` text,
	`icon` text DEFAULT 'folder-git-2' NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`is_visible` integer DEFAULT true NOT NULL,
	`is_system` integer DEFAULT false NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `idx_categories_sort` ON `categories` (`sort_order`,`slug`);--> statement-breakpoint
ALTER TABLE `links` ADD `sort_order` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `links` ADD `is_noindex` integer DEFAULT false NOT NULL;--> statement-breakpoint
UPDATE `links`
SET `sort_order` = (
	SELECT COUNT(*) * 10
	FROM `links` AS `l2`
	WHERE `l2`.`is_pinned` > `links`.`is_pinned`
		OR (`l2`.`is_pinned` = `links`.`is_pinned` AND `l2`.`id` >= `links`.`id`)
);--> statement-breakpoint
INSERT OR IGNORE INTO `categories` (`slug`, `label`, `description`, `icon`, `sort_order`, `is_visible`, `is_system`, `created_at`, `updated_at`) VALUES
	('professional', 'Professional', 'Portfolio, curriculum vitae, and primary professional links.', 'briefcase', 10, 1, 0, CAST(strftime('%s', 'now') AS INTEGER) * 1000, CAST(strftime('%s', 'now') AS INTEGER) * 1000),
	('project', 'Projects', 'Selected software systems, live applications, and open-source repositories.', 'folder-git-2', 20, 1, 1, CAST(strftime('%s', 'now') AS INTEGER) * 1000, CAST(strftime('%s', 'now') AS INTEGER) * 1000),
	('knowledge', 'Knowledge', 'Reading paths, digital bookshelf, curated references, and mental models.', 'library', 30, 1, 0, CAST(strftime('%s', 'now') AS INTEGER) * 1000, CAST(strftime('%s', 'now') AS INTEGER) * 1000),
	('writing', 'Writing', 'Technical essays, architectural deep dives, and RSS feeds.', 'pen-tool', 40, 1, 0, CAST(strftime('%s', 'now') AS INTEGER) * 1000, CAST(strftime('%s', 'now') AS INTEGER) * 1000),
	('research', 'Research', 'Academic publications, applied investigations, and formal studies.', 'microscope', 50, 1, 0, CAST(strftime('%s', 'now') AS INTEGER) * 1000, CAST(strftime('%s', 'now') AS INTEGER) * 1000),
	('security', 'Security', 'Authorized OWASP security assessments and application security notes.', 'shield-check', 60, 1, 0, CAST(strftime('%s', 'now') AS INTEGER) * 1000, CAST(strftime('%s', 'now') AS INTEGER) * 1000),
	('credentials', 'Credentials', 'Academic degrees, engineering education, and verified certifications.', 'award', 70, 1, 0, CAST(strftime('%s', 'now') AS INTEGER) * 1000, CAST(strftime('%s', 'now') AS INTEGER) * 1000),
	('resource', 'Resources', 'Developer tools, reference documentation, and technical guides.', 'book-open', 80, 1, 1, CAST(strftime('%s', 'now') AS INTEGER) * 1000, CAST(strftime('%s', 'now') AS INTEGER) * 1000),
	('personal', 'Personal', 'Workspace hardware, engineering setup, and personal notes.', 'terminal', 90, 1, 1, CAST(strftime('%s', 'now') AS INTEGER) * 1000, CAST(strftime('%s', 'now') AS INTEGER) * 1000),
	('social', 'Social', 'Verified engineering profiles and direct social channels.', 'users', 100, 1, 1, CAST(strftime('%s', 'now') AS INTEGER) * 1000, CAST(strftime('%s', 'now') AS INTEGER) * 1000),
	('temporary', 'Temporary', 'Short-lived shares, scheduled drops, and expiring links.', 'clock', 110, 1, 1, CAST(strftime('%s', 'now') AS INTEGER) * 1000, CAST(strftime('%s', 'now') AS INTEGER) * 1000);--> statement-breakpoint
INSERT OR IGNORE INTO `categories` (`slug`, `label`, `description`, `icon`, `sort_order`, `is_visible`, `is_system`, `created_at`, `updated_at`)
SELECT DISTINCT
	LOWER(TRIM(`category`)),
	UPPER(SUBSTR(TRIM(`category`), 1, 1)) || SUBSTR(TRIM(`category`), 2),
	NULL,
	'link',
	200,
	1,
	0,
	CAST(strftime('%s', 'now') AS INTEGER) * 1000,
	CAST(strftime('%s', 'now') AS INTEGER) * 1000
FROM `links`
WHERE TRIM(`category`) != '';--> statement-breakpoint
DROP INDEX IF EXISTS `idx_links_admin_cursor`;--> statement-breakpoint
DROP INDEX IF EXISTS `idx_links_public_cursor`;--> statement-breakpoint
DROP INDEX IF EXISTS `idx_links_category`;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `idx_links_admin_sort_cursor` ON `links` (`sort_order`,`id`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `idx_links_public_sort_cursor` ON `links` (`is_public`,`is_active`,`sort_order`,`id`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `idx_links_category_sort_cursor` ON `links` (`category`,`sort_order`,`id`);
