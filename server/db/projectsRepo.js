import { pool } from "./pool.js";
import { buildAiState, flattenAiState } from "./aiStateMapper.js";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const uuidPattern = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const projectsStorageDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "storage",
  "projects",
);

function isUuid(id) {
  return typeof id === "string" && uuidPattern.test(id);
}

function pathIsInside(parent, candidate) {
  const relativePath = path.relative(parent, candidate);
  return (
    relativePath !== "" &&
    relativePath !== ".." &&
    !relativePath.startsWith(`..${path.sep}`) &&
    !path.isAbsolute(relativePath)
  );
}

async function deleteProjectThumbnails(projectId) {
  const projectDir = path.resolve(projectsStorageDir, projectId);
  if (!pathIsInside(projectsStorageDir, projectDir)) {
    throw new Error("Resolved project storage path is outside the projects storage directory");
  }

  let entries;
  try {
    entries = await fs.readdir(projectDir, { withFileTypes: true });
  } catch (error) {
    if (error.code === "ENOENT") {
      return;
    }
    throw error;
  }

  for (const entry of entries) {
    if (!entry.isFile() || !/^thumb-.*\.jpg$/.test(entry.name)) {
      continue;
    }
    const thumbnailPath = path.resolve(projectDir, entry.name);
    if (
      !pathIsInside(projectsStorageDir, thumbnailPath) ||
      !pathIsInside(projectDir, thumbnailPath)
    ) {
      throw new Error("Resolved thumbnail path is outside the project storage directory");
    }
    await fs.rm(thumbnailPath, { force: true });
  }
}

export async function listProjects() {
  const { rows } = await pool.query(`
    SELECT
      projects.id,
      projects.name,
      projects.created_at,
      projects.updated_at,
      EXISTS (
        SELECT 1
        FROM source_images
        WHERE source_images.project_id = projects.id
      ) AS has_source_image,
      (
        SELECT source_images.original_name
        FROM source_images
        WHERE source_images.project_id = projects.id
        ORDER BY source_images.created_at ASC, source_images.id ASC
        LIMIT 1
      ) AS source_name,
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
    state: buildAiState(
      projectRows[0],
      analysisResult.rows[0] || null,
      contentItemsResult.rows,
    ),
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

export async function saveAiState(projectId, ai) {
  if (!isUuid(projectId)) {
    return null;
  }

  const flattened = flattenAiState(ai);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows: lockedProjects } = await client.query(
      "SELECT id FROM projects WHERE id = $1 FOR UPDATE",
      [projectId],
    );
    if (lockedProjects.length === 0) {
      await client.query("COMMIT");
      return null;
    }

    const { rows: projectRows } = await client.query(
      `UPDATE projects
       SET product_info = $2::jsonb, naming = $3::jsonb, updated_at = now()
       WHERE id = $1
       RETURNING updated_at`,
      [
        projectId,
        JSON.stringify(flattened.productInfo),
        flattened.naming == null ? null : JSON.stringify(flattened.naming),
      ],
    );

    if (flattened.analysis == null) {
      await client.query("DELETE FROM ai_analysis WHERE project_id = $1", [projectId]);
    } else {
      await client.query(
        `INSERT INTO ai_analysis (project_id, analysis)
         VALUES ($1, $2::jsonb)
         ON CONFLICT (project_id)
         DO UPDATE SET analysis = EXCLUDED.analysis, updated_at = now()`,
        [projectId, JSON.stringify(flattened.analysis)],
      );
    }

    for (const item of flattened.items) {
      const { rows: existingRows } = await client.query(
        `SELECT id, original_text, body, status, data, approved_at
         FROM content_items
         WHERE project_id = $1 AND type = $2 AND platform = $3 AND variant = $4
         FOR UPDATE`,
        [projectId, item.type, item.platform, item.variant],
      );
      const existing = existingRows[0];
      const itemData = item.data == null ? null : JSON.stringify(item.data);

      if (!existing) {
        await client.query(
          `INSERT INTO content_items (
             project_id, type, platform, variant, original_text, body, status, data, approved_at
           )
           VALUES ($1, $2, $3, $4, $5, $5, $6, $7::jsonb,
             CASE WHEN $6 = 'approved' THEN now() ELSE NULL END)`,
          [
            projectId,
            item.type,
            item.platform,
            item.variant,
            item.text,
            item.status,
            itemData,
          ],
        );
      } else if (item.text !== existing.body && item.status === "edited") {
        await client.query(
          `UPDATE content_items
           SET body = $2, status = 'edited', data = $3::jsonb, approved_at = NULL
           WHERE id = $1`,
          [existing.id, item.text, itemData],
        );
      } else if (item.text !== existing.body) {
        await client.query(
          `UPDATE content_items
           SET original_text = $2, body = $2, version = version + 1,
               status = 'draft', data = $3::jsonb, approved_at = NULL
           WHERE id = $1`,
          [existing.id, item.text, itemData],
        );
      } else {
        await client.query(
          `UPDATE content_items
           SET status = $2, data = $3::jsonb,
               approved_at = CASE
                 WHEN $2 = 'approved' THEN COALESCE(approved_at, now())
                 ELSE NULL
               END
           WHERE id = $1`,
          [existing.id, item.status, itemData],
        );
      }
    }

    await client.query(
      `DELETE FROM content_items AS existing
       WHERE existing.project_id = $1
         AND NOT EXISTS (
           SELECT 1
           FROM jsonb_to_recordset($2::jsonb) AS incoming(type text, platform text, variant text)
           WHERE incoming.type = existing.type
             AND incoming.platform = existing.platform
             AND incoming.variant = existing.variant
         )`,
      [projectId, JSON.stringify(flattened.items.map(({ type, platform, variant }) => ({
        type,
        platform,
        variant,
      })))],
    );

    await client.query("COMMIT");
    return { savedAt: projectRows[0].updated_at, itemCount: flattened.items.length };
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

export async function getAiState(projectId) {
  if (!isUuid(projectId)) {
    return null;
  }

  const { rows: projectRows } = await pool.query(
    "SELECT product_info, naming FROM projects WHERE id = $1",
    [projectId],
  );
  if (projectRows.length === 0) {
    return null;
  }

  const [analysisResult, contentItemsResult] = await Promise.all([
    pool.query("SELECT * FROM ai_analysis WHERE project_id = $1", [projectId]),
    pool.query(
      "SELECT * FROM content_items WHERE project_id = $1 ORDER BY created_at ASC",
      [projectId],
    ),
  ]);
  return buildAiState(
    projectRows[0],
    analysisResult.rows[0] || null,
    contentItemsResult.rows,
  );
}

export async function setSourceImage(
  projectId,
  { originalName, mimeType, sizeBytes, width, height, storedPath },
) {
  if (!isUuid(projectId)) {
    return null;
  }

  const client = await pool.connect();
  let oldStoredPath;
  try {
    await client.query("BEGIN");
    const { rows: projectRows } = await client.query(
      "SELECT id FROM projects WHERE id = $1 FOR UPDATE",
      [projectId],
    );
    if (projectRows.length === 0) {
      await client.query("COMMIT");
      return null;
    }

    const { rows: oldImages } = await client.query(
      "SELECT stored_path FROM source_images WHERE project_id = $1",
      [projectId],
    );
    await client.query("DELETE FROM source_images WHERE project_id = $1", [projectId]);
    await client.query(
      `INSERT INTO source_images (
         project_id, original_name, mime_type, size_bytes, width, height, stored_path
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [projectId, originalName, mimeType, sizeBytes, width, height, storedPath],
    );
    await client.query("COMMIT");
    oldStoredPath = oldImages[0]?.stored_path ?? null;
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
  await deleteProjectThumbnails(projectId);
  return oldStoredPath;
}

export async function getSourceImage(projectId) {
  if (!isUuid(projectId)) {
    return null;
  }
  const { rows } = await pool.query(
    "SELECT * FROM source_images WHERE project_id = $1 ORDER BY created_at ASC, id ASC LIMIT 1",
    [projectId],
  );
  return rows[0] || null;
}
