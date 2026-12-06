import express from "express";
import multer from "multer";
import sharp from "sharp";
import { z } from "zod";
import { createReadStream } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ASSET_TYPES, MAX_VERSION } from "../config/naming.js";
import { AnalysisInputSchema, ProductInfoSchema } from "../schemas/aiSchemas.js";
import {
  createProject,
  deleteProject,
  getProject,
  listProjects,
  renameProject,
  saveAiState,
  getSourceImage,
  setSourceImage,
} from "../db/projectsRepo.js";

const router = express.Router();
const statuses = ["draft", "edited", "approved"];
const ContentEntrySchema = z.object({
  text: z.string().max(10_000),
  status: z.enum(statuses),
  warnings: z.array(z.string().max(1_000)).max(50).optional(),
  maxChars: z.number().int().min(1).max(10_000).optional(),
});
const NamingStateSchema = z.object({
  product: z.string().max(100),
  assetType: z.enum(ASSET_TYPES),
  version: z.number().int().min(1).max(MAX_VERSION),
});
const AiStateSchema = z.object({
  productInfo: ProductInfoSchema.default({}),
  analysis: AnalysisInputSchema.nullable().default(null),
  naming: NamingStateSchema.nullable().default(null),
  description: z.object({
    short: ContentEntrySchema.nullable().optional(),
    ecommerce: ContentEntrySchema.nullable().optional(),
    oneLine: ContentEntrySchema.nullable().optional(),
  }).nullable().default(null),
  altText: ContentEntrySchema.nullable().default(null),
  captions: z.record(z.string().min(1).max(30), ContentEntrySchema.nullable()).default({}),
  seo: z.object({
    seoTitle: ContentEntrySchema.nullable().optional(),
    metaDescription: ContentEntrySchema.nullable().optional(),
    keywords: ContentEntrySchema.nullable().optional(),
    filenameSuggestion: ContentEntrySchema.nullable().optional(),
  }).nullable().default(null),
}).strict();
const parseAiStateJson = express.json({ limit: "1mb" });
const sourceImageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});
const projectsStorageDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "storage",
  "projects",
);
const projectJsonParser = express.json();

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

function pathIsInside(parent, candidate) {
  const relativePath = path.relative(parent, candidate);
  return (
    relativePath !== "" &&
    relativePath !== ".." &&
    !relativePath.startsWith(`..${path.sep}`) &&
    !path.isAbsolute(relativePath)
  );
}

function projectStoragePath(id) {
  const resolvedPath = path.resolve(projectsStorageDir, id);
  if (!pathIsInside(projectsStorageDir, resolvedPath)) {
    throw new Error("Resolved project storage path is outside the projects storage directory");
  }
  return resolvedPath;
}

function resolveStoredImagePath(id, storedPath) {
  if (typeof storedPath !== "string" || storedPath.length === 0) {
    throw new Error("Stored source image path is invalid");
  }
  const resolvedPath = path.resolve(storedPath);
  const projectDir = projectStoragePath(id);
  if (
    !pathIsInside(projectsStorageDir, resolvedPath) ||
    !pathIsInside(projectDir, resolvedPath)
  ) {
    throw new Error("Stored source image path is outside the project storage directory");
  }
  return resolvedPath;
}

function parseAiState(req, res, next) {
  parseAiStateJson(req, res, (error) => {
    if (error) {
      return res.status(400).json({ error: "AI state is invalid" });
    }
    next();
  });
}

router.get("/", async (req, res) => {
  try {
    res.json(await listProjects());
  } catch (error) {
    logError("Failed to list projects", error);
    res.status(500).json({ error: "Something went wrong" });
  }
});

router.post("/", projectJsonParser, async (req, res) => {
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
    const { sourceImage, generatedFiles, ...projectDetails } = project;
    res.json({
      ...projectDetails,
      sourceImage: sourceImage
        ? (({ stored_path, ...image }) => image)(sourceImage)
        : null,
      generatedFiles: generatedFiles.map(({ stored_path, ...file }) => file),
    });
  } catch (error) {
    logError("Failed to get project", error);
    res.status(500).json({ error: "Something went wrong" });
  }
});

router.patch("/:id", projectJsonParser, async (req, res) => {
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

router.put("/:id/state", parseAiState, async (req, res) => {
  try {
    const parsedState = AiStateSchema.safeParse(req.body);
    if (!parsedState.success) {
      return res.status(400).json({ error: "AI state is invalid" });
    }

    const result = await saveAiState(req.params.id, parsedState.data);
    if (!result) {
      return res.status(404).json({ error: "Project not found" });
    }
    res.json({ ok: true, savedAt: result.savedAt });
  } catch (error) {
    logError("Failed to save project AI state", error);
    res.status(500).json({ error: "Something went wrong" });
  }
});

router.post("/:id/source-image", sourceImageUpload.single("image"), async (req, res) => {
  try {
    const project = await getProject(req.params.id);
    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }
    if (!req.file) {
      return res.status(400).json({ error: "An image file is required" });
    }

    let metadata;
    try {
      metadata = await sharp(req.file.buffer).metadata();
    } catch {
      return res.status(400).json({ error: "Only valid JPG and PNG images are accepted" });
    }
    if (metadata.format !== "jpeg" && metadata.format !== "png") {
      return res.status(400).json({ error: "Only valid JPG and PNG images are accepted" });
    }

    const projectDir = projectStoragePath(req.params.id);
    const extension = metadata.format === "jpeg" ? "jpg" : "png";
    const destination = path.join(projectDir, `source.${extension}`);
    const mimeType = metadata.format === "jpeg" ? "image/jpeg" : "image/png";
    await fs.mkdir(projectDir, { recursive: true });
    await fs.writeFile(destination, req.file.buffer);

    const oldStoredPath = await setSourceImage(req.params.id, {
      originalName: req.file.originalname,
      mimeType,
      sizeBytes: req.file.size,
      width: metadata.width ?? null,
      height: metadata.height ?? null,
      storedPath: destination,
    });
    const sourceImage = await getSourceImage(req.params.id);
    if (!sourceImage) {
      return res.status(404).json({ error: "Project not found" });
    }

    if (oldStoredPath) {
      try {
        const oldPath = resolveStoredImagePath(req.params.id, oldStoredPath);
        if (oldPath !== destination) {
          await fs.rm(oldPath, { force: true });
        }
      } catch (error) {
        logError("Failed to remove previous source image", error);
      }
    }

    const { stored_path, ...responseImage } = sourceImage;
    res.json(responseImage);
  } catch (error) {
    logError("Failed to save project source image", error);
    res.status(500).json({ error: "Something went wrong" });
  }
});

router.get("/:id/source-image", async (req, res) => {
  try {
    const widthValue = req.query.w;
    if (
      widthValue !== undefined &&
      widthValue !== "160" &&
      widthValue !== "320"
    ) {
      return res.status(400).json({ error: "Unsupported width" });
    }

    const sourceImage = await getSourceImage(req.params.id);
    if (!sourceImage) {
      return res.status(404).json({ error: "Source image not found" });
    }

    const imagePath = resolveStoredImagePath(req.params.id, sourceImage.stored_path);
    if (widthValue === undefined) {
      const imageStream = createReadStream(imagePath);
      imageStream.on("error", (error) => {
        logError("Failed to stream project source image", error);
        if (!res.headersSent) {
          res.status(error.code === "ENOENT" ? 404 : 500).json({
            error: error.code === "ENOENT" ? "Source image not found" : "Something went wrong",
          });
        } else {
          res.destroy();
        }
      });
      res.setHeader("Content-Type", sourceImage.mime_type);
      imageStream.pipe(res);
      return;
    }

    const width = Number(widthValue);
    const projectDir = projectStoragePath(req.params.id);
    const thumbnailPath = path.resolve(projectDir, `thumb-${width}.jpg`);
    if (
      !pathIsInside(projectsStorageDir, thumbnailPath) ||
      !pathIsInside(projectDir, thumbnailPath)
    ) {
      throw new Error("Resolved thumbnail path is outside the project storage directory");
    }

    const sourceStats = await fs.stat(imagePath).catch((error) => {
      if (error.code === "ENOENT") {
        return null;
      }
      throw error;
    });
    if (!sourceStats) {
      return res.status(404).json({ error: "Source image not found" });
    }

    const thumbnailStats = await fs.stat(thumbnailPath).catch((error) => {
      if (error.code === "ENOENT") {
        return null;
      }
      throw error;
    });
    if (!thumbnailStats || thumbnailStats.mtimeMs <= sourceStats.mtimeMs) {
      await sharp(imagePath)
        .rotate()
        .resize({ width, fit: "inside", withoutEnlargement: true })
        .jpeg({ quality: 80 })
        .toFile(thumbnailPath);
    }

    res.setHeader("Content-Type", "image/jpeg");
    res.setHeader("Cache-Control", "private, no-cache");
    res.sendFile(thumbnailPath, (error) => {
      if (error) {
        logError("Failed to send project source thumbnail", error);
        if (!res.headersSent) {
          res.status(error.code === "ENOENT" ? 404 : 500).json({
            error: error.code === "ENOENT" ? "Source image not found" : "Something went wrong",
          });
        } else {
          res.destroy();
        }
      }
    });
  } catch (error) {
    logError("Failed to get project source image", error);
    res.status(500).json({ error: "Something went wrong" });
  }
});

export default router;
