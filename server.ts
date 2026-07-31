import "dotenv/config";
import express, { type Request, type Response, type NextFunction } from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";

import { casesRouter } from "./server/routes/cases.js";
import { phasesRouter } from "./server/routes/phases.js";
import { chatRouter } from "./server/routes/chat.js";
import { comparisonsRouter } from "./server/routes/comparisons.js";
import { exportsRouter } from "./server/routes/exports.js";
import { systemRouter } from "./server/routes/system.js";
import { demoRouter } from "./server/routes/demo.js";
import { providerLabel } from "./server/ai/provider.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT ?? 3000);
const HOST = "0.0.0.0";

async function start() {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: "16mb" }));
  app.use(express.urlencoded({ extended: true, limit: "16mb" }));

  // Request logger (lightweight)
  app.use((req, _res, next) => {
    if (req.path.startsWith("/api/")) {
      // eslint-disable-next-line no-console
      console.log(`[api] ${req.method} ${req.path}`);
    }
    next();
  });

  // ---- API routes ----------------------------------------------------------
  app.use("/api/system", systemRouter);
  app.use("/api/cases", casesRouter);
  app.use("/api/cases", phasesRouter);
  app.use("/api/cases", chatRouter);
  app.use("/api/comparisons", comparisonsRouter);
  app.use("/api/cases", exportsRouter);
  app.use("/api/demo", demoRouter);

  // Error handler for API
  app.use("/api", (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const msg = err instanceof Error ? err.message : String(err);
    // eslint-disable-next-line no-console
    console.error("[api] error:", msg);
    res.status(500).json({ error: msg });
  });

  // ---- Frontend ------------------------------------------------------------
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, HOST, () => {
    // eslint-disable-next-line no-console
    console.log(`[actus-rect] server running at http://localhost:${PORT}`);
    // eslint-disable-next-line no-console
    console.log(`[actus-rect] IA: ${providerLabel()}`);
  });
}

start().catch((err) => {
  // eslint-disable-next-line no-console
  console.error("[actus-rect] failed to start:", err);
  process.exit(1);
});
