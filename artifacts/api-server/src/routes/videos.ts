import { Router, type IRouter } from "express";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { requireAuth, type AuthRequest } from "../middlewares/auth";
import {
  getS3Config,
  getS3Client,
  isValidVideoKey,
  resolveObjectKey,
} from "../lib/s3";
import { logger } from "../lib/logger";
import { checkVideoGate, findCatalogVideoByKey } from "../lib/video-access";

const router: IRouter = Router();

/**
 * GET /api/videos/play-url?key=<s3-object-key>
 *
 * Returns a short-lived presigned URL that an authenticated user can use to
 * stream a private training video directly from S3. The raw objects stay
 * private; only logged-in users receive a signed, expiring URL.
 */
router.get("/videos/play-url", requireAuth, async (req: AuthRequest, res) => {
  const config = getS3Config();
  if (!config) {
    res.status(503).json({
      error:
        "Video storage is not configured. Set S3_BUCKET and AWS_REGION on the API server.",
    });
    return;
  }

  const rawKey = req.query["key"];
  const key = typeof rawKey === "string" ? rawKey.trim() : "";

  if (!key) {
    res.status(400).json({ error: "Missing required 'key' query parameter." });
    return;
  }

  if (!isValidVideoKey(key)) {
    res.status(400).json({ error: "Invalid video key." });
    return;
  }

  // Advisors may only get a playable link for a video their batch has been given AND that is
  // unlocked for them (previous video completed). Trainers/admins are never restricted. A key
  // that is not in the catalog is let through, so a newly uploaded video can never break playback.
  const catalogVideo = findCatalogVideoByKey(key, config.prefix);
  if (catalogVideo) {
    try {
      const gate = await checkVideoGate(req.employee!.id, req.employee!.role, catalogVideo);
      if (!gate.ok) {
        res.status(gate.status).json({ error: gate.error });
        return;
      }
    } catch (err) {
      logger.error({ err }, "video gate check failed");
      res.status(500).json({ error: "Could not verify video access." });
      return;
    }
  }

  const objectKey = resolveObjectKey(key, config.prefix);

  try {
    const client = getS3Client(config);
    const command = new GetObjectCommand({ Bucket: config.bucket, Key: objectKey });
    const url = await getSignedUrl(client, command, {
      expiresIn: config.expiresInSeconds,
    });

    // Discourage intermediary caching of the signed URL response itself.
    res.setHeader("Cache-Control", "no-store");
    res.json({ url, expiresIn: config.expiresInSeconds });
  } catch (err) {
    logger.error({ err, key: objectKey }, "Failed to presign video URL");
    res.status(500).json({ error: "Could not generate video URL." });
  }
});

export default router;
