import express from "express";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  createProject,
  deleteProject,
  getProject,
  listProjects,
  renameProject,
} from "../db/projectsRepo.js";

const router = express.Router();
const projectsStorageDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "storage",
  "projects",
);

function validName(name) {
  if (typeof name !== "string") {
    return null;
  }

  const trimmedName = name.trim();
  return trimmedName.length >= 1 && trimmedName.length <= 120 ? trimmedName : null;
}

function safeErrorDetails(error) {
  let details = error instanceof Error ? error.stack || error.message : String(error);
  const connectionString = process.env.DATABASE_URL;

  if (connectionString) {
    details = details.split(connectionString).join("[REDACTED DATABASE URL]");
    try {
      const password = new URL(connectionString).password;
      if (password) {
        details = details.split(password).join("[REDACTED]");
        details = details.split(decodeURIComponent(password)).join("[REDACTED]");
      }
    } catch {
      // Redact URL-shaped values below if the configured URL cannot be parsed.
    }
  }

  return details.replace(/postgres(?:ql)?:\/\/[^\s"'<>]+/gi, "[REDACTED DATABASE URL]");
}

function logError(context, error) {
  console.error(`${context}: ${safeErrorDetails(error)}`);
}

function projectStoragePath(id) {
  const resolvedPath = path.resolve(projectsStorageDir, id);
  const relativePath = path.relative(projectsStorageDir, resolvedPath);
  if (
    relativePath === "" ||
    relativePath === ".." ||
    relativePath.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relativePath)
  ) {
    throw new Error("Resolved project storage path is outside the projects storage directory");
  }
  return resolvedPath;
}

router.get("/", async (req, res) => {
  try {
    res.json(await listProjects());
  } catch (error) {
    logError("Failed to list projects", error);
    res.status(500).json({ error: "Something went wrong" });
  }
});

router.post("/", async (req, res) => {
  try {
    const name = req.body?.name;
    if (name !== undefined) {
      const trimmedName = validName(name);
      if (trimmedName === null) {
        return res.status(400).json({ error: "Name must be a string between 1 and 120 characters" });
      }
      return res.status(201).json(await createProject(trimmedName));
    }
    res.status(201).json(await createProject());
  } catch (error) {
    logError("Failed to create project", error);
    res.status(500).json({ error: "Something went wrong" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const project = await getProject(req.params.id);
    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }
    res.json(project);
  } catch (error) {
    logError("Failed to get project", error);
    res.status(500).json({ error: "Something went wrong" });
  }
});

router.patch("/:id", async (req, res) => {
  try {
    const name = validName(req.body?.name);
    if (name === null) {
      return res.status(400).json({ error: "Name must be a string between 1 and 120 characters" });
    }
    const project = await renameProject(req.params.id, name);
    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }
    res.json(project);
  } catch (error) {
    logError("Failed to rename project", error);
    res.status(500).json({ error: "Something went wrong" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const deletedProject = await deleteProject(req.params.id);
    if (!deletedProject) {
      return res.status(404).json({ error: "Project not found" });
    }

    try {
      const resolvedProjectsDir = path.resolve(projectsStorageDir);
      const resolvedProjectDir = projectStoragePath(req.params.id);
      const relativePath = path.relative(resolvedProjectsDir, resolvedProjectDir);
      if (
        relativePath === "" ||
        relativePath === ".." ||
        relativePath.startsWith(`..${path.sep}`) ||
        path.isAbsolute(relativePath)
      ) {
        throw new Error("Resolved project storage path is outside the projects storage directory");
      }
      await fs.rm(resolvedProjectDir, { recursive: true, force: true });
    } catch (error) {
      logError("Failed to remove project storage directory", error);
    }

    res.status(204).end();
  } catch (error) {
    logError("Failed to delete project", error);
    res.status(500).json({ error: "Something went wrong" });
  }
});

export default router;
