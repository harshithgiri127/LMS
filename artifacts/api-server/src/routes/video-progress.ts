import { Router } from "express";
import { db } from "@workspace/db";
import { requireAuth, type AuthRequest } from "../middlewares/auth";
import { logger } from "../lib/logger";
import { checkVideoGate, findCatalogVideoById } from "../lib/video-access";

const router = Router();

async function ensureTable() {
  await db.execute(`
    CREATE TABLE IF NOT EXISTS video_progress (
      id SERIAL PRIMARY KEY,
      employee_id INTEGER NOT NULL REFERENCES employees(id),
      video_id INTEGER NOT NULL,
      video_title TEXT,
      category TEXT,
      completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE (employee_id, video_id)
    )
  `);
  // One row per advisor -- overwritten on every heartbeat while a video plays. This is what
  // lets the Trainer Dashboard show "currently watching X" in near-real-time.
  await db.execute(`
    CREATE TABLE IF NOT EXISTS current_video_activity (
      employee_id INTEGER PRIMARY KEY REFERENCES employees(id),
      video_id INTEGER NOT NULL,
      video_title TEXT,
      category TEXT,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  // Every quiz attempt (pass or fail) is logged here, so trainers can see how many times an
  // advisor has gone through a given video's quiz, not just the final pass/fail.
  await db.execute(`
    CREATE TABLE IF NOT EXISTS quiz_attempts (
      id SERIAL PRIMARY KEY,
      employee_id INTEGER NOT NULL REFERENCES employees(id),
      video_id INTEGER NOT NULL,
      video_title TEXT,
      passed BOOLEAN NOT NULL,
      attempted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

let setupDone = false;
async function ensureSetup() {
  if (setupDone) return;
  await ensureTable();
  setupDone = true;
}

function isTrainerOrAdmin(role: string) {
  return ["admin", "trainer", "manager", "super_admin"].includes(role);
}

// A heartbeat is considered "still watching" if received within this window. The frontend
// pings every ~15s while a video plays, so 60s of silence means they've moved on or closed it.
const ACTIVE_WINDOW_SECONDS = 60;

// POST /video-progress/mark-complete -- called whenever an advisor finishes a video, so it's
// visible to trainers, not just saved to that browser's localStorage.
router.post("/video-progress/mark-complete", requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSetup();
    const employeeId = req.employee!.id;
    const { videoId, videoTitle, category } = req.body as { videoId?: number; videoTitle?: string; category?: string };
    if (typeof videoId !== "number") {
      res.status(400).json({ error: "videoId is required." });
      return;
    }
    // An advisor can only complete a video that is open to them (their batch has the section and
    // the previous video is done) -- so nobody can skip ahead by calling this directly.
    const catalogVideo = findCatalogVideoById(videoId);
    if (catalogVideo) {
      const gate = await checkVideoGate(employeeId, req.employee!.role, catalogVideo);
      if (!gate.ok) {
        res.status(gate.status).json({ error: gate.error });
        return;
      }
    }
    await db.execute(
      `INSERT INTO video_progress (employee_id, video_id, video_title, category)
       VALUES (${employeeId}, ${videoId}, ${videoTitle ? `'${videoTitle.replace(/'/g, "''")}'` : "NULL"}, ${category ? `'${category.replace(/'/g, "''")}'` : "NULL"})
       ON CONFLICT (employee_id, video_id) DO NOTHING`,
    );
    res.json({ ok: true });
  } catch (err) {
    logger.error({ err }, "video-progress mark-complete error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /video-progress/heartbeat -- called every ~15s while a video is actively playing.
router.post("/video-progress/heartbeat", requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSetup();
    const employeeId = req.employee!.id;
    const { videoId, videoTitle, category } = req.body as { videoId?: number; videoTitle?: string; category?: string };
    if (typeof videoId !== "number") {
      res.status(400).json({ error: "videoId is required." });
      return;
    }
    await db.execute(
      `INSERT INTO current_video_activity (employee_id, video_id, video_title, category, updated_at)
       VALUES (${employeeId}, ${videoId}, ${videoTitle ? `'${videoTitle.replace(/'/g, "''")}'` : "NULL"}, ${category ? `'${category.replace(/'/g, "''")}'` : "NULL"}, NOW())
       ON CONFLICT (employee_id) DO UPDATE SET video_id = ${videoId}, video_title = ${videoTitle ? `'${videoTitle.replace(/'/g, "''")}'` : "NULL"}, category = ${category ? `'${category.replace(/'/g, "''")}'` : "NULL"}, updated_at = NOW()`,
    );
    res.json({ ok: true });
  } catch (err) {
    logger.error({ err }, "video-progress heartbeat error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /video-progress/quiz-attempt -- logs every quiz attempt (pass or fail), not just the
// final outcome, so trainers can see how many tries a video's quiz has taken.
router.post("/video-progress/quiz-attempt", requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSetup();
    const employeeId = req.employee!.id;
    const { videoId, videoTitle, passed } = req.body as { videoId?: number; videoTitle?: string; passed?: boolean };
    if (typeof videoId !== "number") {
      res.status(400).json({ error: "videoId is required." });
      return;
    }
    await db.execute(
      `INSERT INTO quiz_attempts (employee_id, video_id, video_title, passed)
       VALUES (${employeeId}, ${videoId}, ${videoTitle ? `'${videoTitle.replace(/'/g, "''")}'` : "NULL"}, ${Boolean(passed)})`,
    );
    res.json({ ok: true });
  } catch (err) {
    logger.error({ err }, "video-progress quiz-attempt error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /video-progress/my -- the advisor's own completed video IDs, for cross-device sync.
router.get("/video-progress/my", requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSetup();
    const employeeId = req.employee!.id;
    const rows = await db.execute(`SELECT video_id FROM video_progress WHERE employee_id = ${employeeId}`);
    res.json({ completedVideoIds: (rows.rows as any[]).map((r) => r.video_id) });
  } catch (err) {
    logger.error({ err }, "video-progress my error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /video-progress/all -- trainer/admin only. Real per-advisor completion counts, who's
// currently watching what, quiz attempt counts, and recent activity.
router.get("/video-progress/all", requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSetup();
    if (!isTrainerOrAdmin(req.employee!.role)) { res.status(403).json({ error: "Trainer/Admin access required." }); return; }

    const summaryRows = await db.execute(`
      SELECT vp.employee_id, e.employee_id AS cx_id, e.name AS advisor_name,
             COUNT(*)::int AS videos_completed, MAX(vp.completed_at) AS last_activity
      FROM video_progress vp
      JOIN employees e ON e.id = vp.employee_id
      GROUP BY vp.employee_id, e.employee_id, e.name
      ORDER BY last_activity DESC
    `);

    const currentlyWatchingRows = await db.execute(`
      SELECT cva.employee_id, e.employee_id AS cx_id, e.name AS advisor_name,
             cva.video_id, cva.video_title, cva.category, cva.updated_at
      FROM current_video_activity cva
      JOIN employees e ON e.id = cva.employee_id
      WHERE cva.updated_at > NOW() - INTERVAL '${ACTIVE_WINDOW_SECONDS} seconds'
      ORDER BY cva.updated_at DESC
    `);

    const quizAttemptRows = await db.execute(`
      SELECT qa.employee_id, e.employee_id AS cx_id, e.name AS advisor_name, qa.video_id, qa.video_title,
             COUNT(*)::int AS attempt_count, SUM(CASE WHEN qa.passed THEN 1 ELSE 0 END)::int AS passed_count,
             MAX(qa.attempted_at) AS last_attempt
      FROM quiz_attempts qa
      JOIN employees e ON e.id = qa.employee_id
      GROUP BY qa.employee_id, e.employee_id, e.name, qa.video_id, qa.video_title
      ORDER BY last_attempt DESC
    `);

    const recentRows = await db.execute(`
      SELECT e.name AS advisor_name, vp.video_title, vp.category, vp.completed_at
      FROM video_progress vp
      JOIN employees e ON e.id = vp.employee_id
      ORDER BY vp.completed_at DESC
      LIMIT 25
    `);

    res.json({
      advisorSummaries: summaryRows.rows,
      currentlyWatching: currentlyWatchingRows.rows,
      quizAttempts: quizAttemptRows.rows,
      recentActivity: recentRows.rows,
    });
  } catch (err) {
    logger.error({ err }, "video-progress all error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
