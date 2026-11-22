import { pool } from "./pool.js";

const uuidPattern = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

function isUuid(id) {
  return typeof id === "string" && uuidPattern.test(id);
}

export async function listProjects() {
  const { rows } = await pool.query(`
    SELECT
      projects.id,
      projects.name,
      projects.created_at,
      projects.updated_at,
      (
        SELECT COUNT(*)::int
        FROM content_items
        WHERE content_items.project_id = projects.id
          AND content_items.status = 'approved'
      ) AS approved_content_count,
      (
        SELECT COUNT(*)::int
        FROM generated_files
        WHERE generated_files.project_id = projects.id
      ) AS generated_files_count
    FROM projects
    ORDER BY projects.updated_at DESC
  `);
  return rows;
}

export async function createProject(name) {
  if (name == null || (typeof name === "string" && name.trim() === "")) {
    const { rows } = await pool.query("INSERT INTO projects DEFAULT VALUES RETURNING *");
    return rows[0];
  }

  const { rows } = await pool.query(
    "INSERT INTO projects (name) VALUES ($1) RETURNING *",
    [name.trim()],
  );
  return rows[0];
}

export async function getProject(id) {
  if (!isUuid(id)) {
    return null;
  }

  const { rows: projectRows } = await pool.query(
    "SELECT * FROM projects WHERE id = $1",
    [id],
  );
  if (projectRows.length === 0) {
    return null;
  }

  const [sourceImageResult, analysisResult, contentItemsResult, generatedFilesResult] =
    await Promise.all([
      pool.query(
        "SELECT * FROM source_images WHERE project_id = $1 ORDER BY created_at ASC, id ASC LIMIT 1",
        [id],
      ),
      pool.query("SELECT * FROM ai_analysis WHERE project_id = $1", [id]),
      pool.query(
        "SELECT * FROM content_items WHERE project_id = $1 ORDER BY created_at ASC",
        [id],
      ),
      pool.query(
        "SELECT * FROM generated_files WHERE project_id = $1 ORDER BY created_at ASC",
        [id],
      ),
    ]);

  return {
    project: projectRows[0],
    sourceImage: sourceImageResult.rows[0] || null,
    analysis: analysisResult.rows[0] || null,
    contentItems: contentItemsResult.rows,
    generatedFiles: generatedFilesResult.rows,
  };
}

export async function renameProject(id, name) {
  if (!isUuid(id)) {
    return null;
  }

  const { rows } = await pool.query(
    "UPDATE projects SET name = $2 WHERE id = $1 RETURNING *",
    [id, name.trim()],
  );
  return rows[0] || null;
}

export async function deleteProject(id) {
  if (!isUuid(id)) {
    return null;
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows: projectRows } = await client.query(
      "SELECT id FROM projects WHERE id = $1 FOR UPDATE",
      [id],
    );
    if (projectRows.length === 0) {
      await client.query("COMMIT");
      return null;
    }

    const { rows: sourceImages } = await client.query(
      "SELECT stored_path FROM source_images WHERE project_id = $1",
      [id],
    );
    const { rows: generatedFiles } = await client.query(
      "SELECT stored_path FROM generated_files WHERE project_id = $1",
      [id],
    );

    await client.query("DELETE FROM projects WHERE id = $1", [id]);
    await client.query("COMMIT");

    return {
      sourceImagePaths: sourceImages.map((row) => row.stored_path),
      generatedFilePaths: generatedFiles.map((row) => row.stored_path),
    };
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch {
      // Preserve the original query error for the route handler.
    }
    throw error;
  } finally {
    client.release();
  }
}
