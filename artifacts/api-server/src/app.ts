import express, { type Express } from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import cors from "cors";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";

// Resolve paths relative to THIS file's real location on disk, not the current working
// directory -- process.cwd() depends on where the `pnpm run` command was invoked from
// (often the monorepo root, not this package's folder), which was causing local-videos
// lookups to fail.
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api", router);

// Local video testing folder -- lets you drop .mp4 files straight into
// artifacts/api-server/local-videos/ and have them play immediately at
// /local-videos/<filename>, no AWS/S3 setup required. Point a video's `videoUrl`
// field (not `videoKey`) at "/local-videos/<filename>.mp4" to use this.
app.use("/local-videos", express.static(path.join(__dirname, "..", "local-videos")));

// Optional single-container mode: when CLIENT_DIST_DIR is set (e.g. in the
// container image), this Node process also serves the built SPA and provides
// the client-side routing fallback. Left unset for the in-house Nginx layout,
// where Nginx serves the static files and only proxies /api to this server.
const clientDistDir = process.env["CLIENT_DIST_DIR"];
if (clientDistDir) {
  app.use(express.static(clientDistDir));
  app.use((req, res, next) => {
    if (req.method !== "GET" || req.path.startsWith("/api/")) {
      next();
      return;
    }
    res.sendFile(path.join(clientDistDir, "index.html"));
  });
}

export default app;
