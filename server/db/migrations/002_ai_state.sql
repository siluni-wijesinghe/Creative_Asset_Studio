ALTER TABLE projects
  ADD COLUMN product_info jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN naming jsonb;

UPDATE content_items
SET platform = ''
WHERE platform IS NULL;

ALTER TABLE content_items
  ALTER COLUMN platform SET DEFAULT '',
  ALTER COLUMN platform SET NOT NULL,
  ADD COLUMN variant text NOT NULL DEFAULT '',
  ADD CONSTRAINT content_items_project_type_platform_variant_key
    UNIQUE (project_id, type, platform, variant);
