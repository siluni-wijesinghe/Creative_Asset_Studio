CREATE TABLE projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL DEFAULT 'Untitled project',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE projects IS 'Top-level creative asset projects.';

CREATE TABLE source_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  original_name text,
  mime_type text,
  size_bytes bigint,
  width integer,
  height integer,
  stored_path text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE source_images IS 'Images uploaded as source material for a project.';

CREATE TABLE ai_analysis (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL UNIQUE REFERENCES projects(id) ON DELETE CASCADE,
  analysis jsonb NOT NULL,
  model text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE ai_analysis IS 'The current AI analysis for each project.';

CREATE TABLE content_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('description', 'alt_text', 'caption', 'seo', 'filename')),
  platform text,
  tone text,
  original_text text,
  body text NOT NULL,
  data jsonb,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'edited', 'approved')),
  version integer NOT NULL DEFAULT 1,
  approved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE content_items IS 'Generated and edited text content for a project.';

CREATE TABLE generated_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  platform text NOT NULL,
  file_name text NOT NULL,
  stored_path text NOT NULL,
  width integer,
  height integer,
  created_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE generated_files IS 'Platform-specific image files generated for a project.';

CREATE INDEX source_images_project_id_idx ON source_images(project_id);
CREATE INDEX ai_analysis_project_id_idx ON ai_analysis(project_id);
CREATE INDEX content_items_project_id_idx ON content_items(project_id);
CREATE INDEX generated_files_project_id_idx ON generated_files(project_id);

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER projects_set_updated_at
BEFORE UPDATE ON projects
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER ai_analysis_set_updated_at
BEFORE UPDATE ON ai_analysis
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER content_items_set_updated_at
BEFORE UPDATE ON content_items
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();
