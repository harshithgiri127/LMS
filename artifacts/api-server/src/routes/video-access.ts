import { Router } from "express";
import { db } from "@workspace/db";
import { sql } from "drizzle-orm";
import { requireAuth, requireRole, type AuthRequest } from "../middlewares/auth";
import { logger } from "../lib/logger";
import {
  NO_BATCH,
  VIDEO_CATEGORIES,
  ensureVideoAccessSetup,
  getAccessSummary,
  sanitizeCategories,
  setBatchCategories,
} from "../lib/video-access";

const router = Router();
const MANAGE_ROLES = ["admin", "super_admin", "trainer"];

// GET /video-access/me -- what the logged-in person may see: which sections their batch has been
// given, and which videos they have completed (server-side truth, not browser storage).
router.get("/video-access/me", requireAuth, async (req: AuthRequest, res) => {
  try {
    const summary = await getAccessSummary(req.employee!.id, req.employee!.role);
    res.setHeader("Cache-Control", "no-store");
    res.json(summary);
  } catch (err) {
    logger.error({ err }, "video-access me error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /admin/video-access -- every batch with the sections it currently has.
router.get("/admin/video-access", requireAuth, requireRole(...MANAGE_ROLES, "manager"), async (_req: AuthRequest, res) => {
  try {
    await ensureVideoAccessSetup();
    const advisors = await db.execute(sql`
      SELECT COALESCE(batch_name, ${NO_BATCH}) AS batch_name, COUNT(*)::int AS advisor_count,
             MIN(created_at) AS created_at
      FROM employees WHERE role = 'employee' GROUP BY 1
    `);
    const access = await db.execute(sql`SELECT batch_name, allowed_categories, quiz_enabled FROM batch_video_access`);
    const quizByBatch = new Map(
      (access.rows as { batch_name: string; quiz_enabled: boolean }[]).map((r) => [r.batch_name, r.quiz_enabled === true]),
    );
    const accessByBatch = new Map(
      (access.rows as { batch_name: string; allowed_categories: string }[]).map((r) => [
        r.batch_name,
        sanitizeCategories(r.allowed_categories.split(",").filter(Boolean)),
      ]),
    );
    const batches = (advisors.rows as { batch_name: string; advisor_count: number; created_at: string | Date | null }[])
      .map((r) => ({
        batchName: r.batch_name,
        advisorCount: r.advisor_count,
        allowedCategories: accessByBatch.get(r.batch_name) ?? [],
        quizEnabled: quizByBatch.get(r.batch_name) ?? false,
        createdAt: r.created_at ? new Date(r.created_at).toISOString() : null,
      }))
      .sort((a, b) => {
        if (a.batchName === NO_BATCH) return 1;
        if (b.batchName === NO_BATCH) return -1;
        return a.batchName.localeCompare(b.batchName);
      });
    res.json({ categories: VIDEO_CATEGORIES, batches });
  } catch (err) {
    logger.error({ err }, "admin video-access list error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// PUT /admin/video-access -- { batchName, allowedCategories: string[] }
router.put("/admin/video-access", requireAuth, requireRole(...MANAGE_ROLES), async (req: AuthRequest, res) => {
  try {
    const { batchName, allowedCategories, quizEnabled } = req.body as { batchName?: string; allowedCategories?: string[]; quizEnabled?: boolean };
    if (!batchName?.trim()) {
      res.status(400).json({ error: "batchName is required." });
      return;
    }
    const categories = sanitizeCategories(allowedCategories);
    await setBatchCategories(batchName, categories, typeof quizEnabled === "boolean" ? quizEnabled : undefined);
    logger.info({ batchName, categories, quizEnabled, by: req.employee!.employeeId }, "Updated batch video access");
    res.json({ ok: true, batchName: batchName.trim(), allowedCategories: categories, quizEnabled: quizEnabled === true });
  } catch (err) {
    logger.error({ err }, "admin video-access update error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
