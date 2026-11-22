import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pool } from "./pool.js";

// Never edit an applied migration; put every later change in a new numbered file (002_..., 003_...).
const migrationsDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "migrations");

function safeErrorMessage(error) {
  let message = error instanceof Error ? error.message : String(error);
  const connectionString = process.env.DATABASE_URL;

  if (connectionString) {
    message = message.split(connectionString).join("[REDACTED DATABASE URL]");
    try {
      const password = new URL(connectionString).password;
      if (password) {
        message = message.split(password).join("[REDACTED]");
        const decodedPassword = decodeURIComponent(password);
        message = message.split(decodedPassword).join("[REDACTED]");
      }
    } catch {
      // The URL itself is redacted below if it appears in the error.
    }
  }

  return message.replace(/postgres(?:ql)?:\/\/[^\s"'<>]+/gi, "[REDACTED DATABASE URL]");
}

async function runMigrations() {
  let currentFile;
  let appliedCount = 0;

  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        name text PRIMARY KEY,
        applied_at timestamptz NOT NULL DEFAULT now()
      )
    `);

    const files = (await readdir(migrationsDir))
      .filter((file) => /^\d+_.+\.sql$/.test(file))
      .sort();

    for (const file of files) {
      const { rowCount } = await pool.query(
        "SELECT 1 FROM schema_migrations WHERE name = $1",
        [file],
      );
      if (rowCount > 0) {
        continue;
      }

      currentFile = file;
      const sql = await readFile(path.join(migrationsDir, file), "utf8");
      const client = await pool.connect();

      try {
        await client.query("BEGIN");
        await client.query(sql);
        await client.query("INSERT INTO schema_migrations (name) VALUES ($1)", [file]);
        await client.query("COMMIT");
      } catch (error) {
        try {
          await client.query("ROLLBACK");
        } catch (rollbackError) {
          console.error(`Rollback failed for ${file}: ${safeErrorMessage(rollbackError)}`);
        }
        throw error;
      } finally {
        client.release();
      }

      console.log(`Applied ${file}`);
      appliedCount += 1;
      currentFile = undefined;
    }

    if (appliedCount === 0) {
      console.log("Nothing to apply");
    }
  } catch (error) {
    const fileContext = currentFile ? ` for ${currentFile}` : "";
    console.error(`Migration failed${fileContext}: ${safeErrorMessage(error)}`);
    process.exitCode = 1;
  } finally {
    try {
      await pool.end();
    } catch (error) {
      console.error(`Failed to close database pool: ${safeErrorMessage(error)}`);
      process.exitCode = 1;
    }
  }
}

await runMigrations();
