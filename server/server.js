import "dotenv/config";
import express from "express";
import cors from "cors";
import { platformPresets } from "./config/platformPresets.js";
import { generatedDir } from "./config/paths.js";
import { checkConnection } from "./db/pool.js";
import assetRoutes from "./routes/assetRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import namingRoutes from "./routes/namingRoutes.js";
import projectsRoutes from "./routes/projects.js";

const app = express();
const PORT = 5000;

app.use(cors());

// Make finished images reachable in the browser at /generated/...
app.use("/generated", express.static(generatedDir));
app.use("/api/projects", projectsRoutes);
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "Creative Asset Studio server is running" });
});

app.get("/api/db-health", async (req, res) => {
  try {
    await checkConnection();
    res.json({ ok: true, database: "connected" });
  } catch (error) {
    const errorDetails = error instanceof Error ? error.stack || error.message : String(error);
    const sanitizedDetails = errorDetails.replace(
      /(postgres(?:ql)?:\/\/[^:/@\s]+):[^@\s]*@/gi,
      "$1:[REDACTED]@",
    );
    console.error("Database health check failed:", sanitizedDetails);
    res.status(500).json({ ok: false, error: "Database not reachable" });
  }
});

app.get("/api/presets", (req, res) => {
  res.json(platformPresets);
});

app.use("/api/assets", assetRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/naming", namingRoutes);

// Error handler: any error passed with next(error) or thrown by Multer lands here
app.use((error, req, res, next) => {
  if (error.code === "LIMIT_FILE_SIZE") {
    return res.status(400).json({ error: "That file is too large. The limit is 10 MB." });
  }
  if (error.message === "UNSUPPORTED_TYPE") {
    return res.status(400).json({ error: "Unsupported file. Please upload a JPG or PNG image." });
  }
  console.error(error);
  res.status(500).json({ error: "Something went wrong while generating your assets." });
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});