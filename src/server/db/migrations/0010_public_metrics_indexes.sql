CREATE INDEX IF NOT EXISTS `idx_click_events_primary_window` ON `click_events` (`sub_link_id`,`clicked_at`,`link_id`);
