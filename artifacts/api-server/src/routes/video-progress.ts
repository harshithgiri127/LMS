import { Router } from "express";
import { db } from "@workspace/db";
import { sql } from "drizzle-orm";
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
  await db.execute(`ALTER TABLE quiz_attempts ADD COLUMN IF NOT EXISTS score INTEGER`);
  await db.execute(`ALTER TABLE quiz_attempts ADD COLUMN IF NOT EXISTS total INTEGER`);
  // Every watch signal (open, play, pause, seek back, blocked skip, tab switch, quiz answers,
  // watched seconds...) is one row, so the trainer can see exactly what happened and when.
  await db.execute(`
    CREATE TABLE IF NOT EXISTS video_events (
      id BIGSERIAL PRIMARY KEY,
      employee_id INTEGER NOT NULL REFERENCES employees(id),
      video_id INTEGER NOT NULL,
      event_type TEXT NOT NULL,
      position_secs REAL,
      extra JSONB,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await db.execute(`CREATE INDEX IF NOT EXISTS idx_video_events_emp_video ON video_events (employee_id, video_id, created_at)`);
  await db.execute(`ALTER TABLE current_video_activity ADD COLUMN IF NOT EXISTS position_secs REAL`);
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
    const { videoId, videoTitle, passed, score, total } = req.body as { videoId?: number; videoTitle?: string; passed?: boolean; score?: number; total?: number };
    if (typeof videoId !== "number") {
      res.status(400).json({ error: "videoId is required." });
      return;
    }
    await db.execute(
      sql`INSERT INTO quiz_attempts (employee_id, video_id, video_title, passed, score, total)
       VALUES (${employeeId}, ${videoId}, ${videoTitle ?? null}, ${Boolean(passed)},
               ${typeof score === "number" ? Math.trunc(score) : null}, ${typeof total === "number" ? Math.trunc(total) : null})`,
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

const EVENT_TYPES = new Set([
  "open", "play", "pause", "seek_back", "seek_forward_blocked", "tab_hidden", "ended", "close",
  "watch", "quiz_start", "quiz_answer", "quiz_submit",
]);

// POST /video-progress/events -- { videoId, videoTitle?, category?, position?, events: [...] }
// Batched from the player every few seconds (and on close). Also refreshes the "watching now"
// row, so one call carries both the history and the live status.
router.post("/video-progress/events", requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSetup();
    const employeeId = req.employee!.id;
    const { videoId, videoTitle, category, position, events } = req.body as {
      videoId?: number; videoTitle?: string; category?: string; position?: number;
      events?: { type?: string; pos?: number; extra?: Record<string, unknown>; at?: number }[];
    };
    if (typeof videoId !== "number") { res.status(400).json({ error: "videoId is required." }); return; }
    const list = (Array.isArray(events) ? events : []).slice(0, 100);
    for (const ev of list) {
      if (!ev?.type || !EVENT_TYPES.has(ev.type)) continue;
      const when = typeof ev.at === "number" && Math.abs(Date.now() - ev.at) < 6 * 3600 * 1000 ? new Date(ev.at) : new Date();
      const extra = ev.extra && typeof ev.extra === "object" ? JSON.stringify(ev.extra).slice(0, 2000) : null;
      await db.execute(sql`
        INSERT INTO video_events (employee_id, video_id, event_type, position_secs, extra, created_at)
        VALUES (${employeeId}, ${videoId}, ${ev.type}, ${typeof ev.pos === "number" ? ev.pos : null}, ${extra}::jsonb, ${when.toISOString()})
      `);
    }
    // Presence (live status) -- skipped when the player is only flushing a final "close".
    const closing = list.some((e) => e?.type === "close");
    if (!closing) {
      await db.execute(sql`
        INSERT INTO current_video_activity (employee_id, video_id, video_title, category, position_secs, updated_at)
        VALUES (${employeeId}, ${videoId}, ${videoTitle ?? null}, ${category ?? null}, ${typeof position === "number" ? position : null}, NOW())
        ON CONFLICT (employee_id) DO UPDATE SET video_id = ${videoId}, video_title = ${videoTitle ?? null},
          category = ${category ?? null}, position_secs = ${typeof position === "number" ? position : null}, updated_at = NOW()
      `);
    } else {
      await db.execute(sql`DELETE FROM current_video_activity WHERE employee_id = ${employeeId} AND video_id = ${videoId}`);
    }
    res.json({ ok: true });
  } catch (err) {
    logger.error({ err }, "video-progress events error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /video-progress/engagement?batch= -- trainer/admin. One row per advisor with totals.
router.get("/video-progress/engagement", requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSetup();
    if (!isTrainerOrAdmin(req.employee!.role)) { res.status(403).json({ error: "Trainer/Admin access required." }); return; }
    const batch = typeof req.query.batch === "string" && req.query.batch !== "all" ? req.query.batch : null;
    const rows = await db.execute(sql`
      SELECT e.id AS employee_id, e.employee_id AS cx_id, e.name, e.batch_name,
        COALESCE(vp.completed, 0)::int AS videos_completed,
        COALESCE(ev.watch_secs, 0)::int AS watch_secs,
        COALESCE(ev.pauses, 0)::int AS pauses,
        COALESCE(ev.back_seeks, 0)::int AS back_seeks,
        COALESCE(ev.blocked_skips, 0)::int AS blocked_skips,
        COALESCE(ev.tab_leaves, 0)::int AS tab_leaves,
        COALESCE(ev.rewatches, 0)::int AS rewatches,
        COALESCE(qa.attempts, 0)::int AS quiz_attempts,
        COALESCE(qa.correct, 0)::int AS quiz_correct,
        COALESCE(qa.questions, 0)::int AS quiz_questions,
        GREATEST(ev.last_event, vp.last_done, qa.last_attempt) AS last_activity,
        (cva.updated_at > NOW() - INTERVAL '45 seconds') AS watching_now,
        cva.video_title AS watching_title
      FROM employees e
      LEFT JOIN (SELECT employee_id, COUNT(*) AS completed, MAX(completed_at) AS last_done FROM video_progress GROUP BY employee_id) vp ON vp.employee_id = e.id
      LEFT JOIN (
        SELECT employee_id,
          SUM(CASE WHEN event_type = 'watch' THEN COALESCE((extra->>'secs')::float, 0) ELSE 0 END) AS watch_secs,
          COUNT(*) FILTER (WHERE event_type = 'pause') AS pauses,
          COUNT(*) FILTER (WHERE event_type = 'seek_back') AS back_seeks,
          COUNT(*) FILTER (WHERE event_type = 'seek_forward_blocked') AS blocked_skips,
          COUNT(*) FILTER (WHERE event_type = 'tab_hidden') AS tab_leaves,
          COUNT(*) FILTER (WHERE event_type = 'open' AND extra->>'alreadyCompleted' = 'true') AS rewatches,
          MAX(created_at) AS last_event
        FROM video_events GROUP BY employee_id) ev ON ev.employee_id = e.id
      LEFT JOIN (SELECT employee_id, COUNT(*) AS attempts, SUM(COALESCE(score,0)) AS correct, SUM(COALESCE(total,0)) AS questions, MAX(attempted_at) AS last_attempt FROM quiz_attempts GROUP BY employee_id) qa ON qa.employee_id = e.id
      LEFT JOIN current_video_activity cva ON cva.employee_id = e.id
      WHERE e.role = 'employee' AND (${batch}::text IS NULL OR e.batch_name = ${batch})
      ORDER BY last_activity DESC NULLS LAST, e.name
    `);
    res.setHeader("Cache-Control", "no-store");
    res.json({ advisors: rows.rows, serverTime: new Date().toISOString() });
  } catch (err) {
    logger.error({ err }, "video-progress engagement error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /video-progress/engagement/:employeeId -- per-video breakdown for one advisor.
router.get("/video-progress/engagement/:employeeId", requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSetup();
    if (!isTrainerOrAdmin(req.employee!.role)) { res.status(403).json({ error: "Trainer/Admin access required." }); return; }
    const empId = Number(req.params.employeeId);
    if (!Number.isInteger(empId)) { res.status(400).json({ error: "Bad advisor id." }); return; }

    const perVideo = await db.execute(sql`
      SELECT video_id,
        SUM(CASE WHEN event_type = 'watch' THEN COALESCE((extra->>'secs')::float, 0) ELSE 0 END)::int AS watch_secs,
        COUNT(*) FILTER (WHERE event_type = 'open') AS opens,
        COUNT(*) FILTER (WHERE event_type = 'open' AND extra->>'alreadyCompleted' = 'true') AS rewatches,
        COUNT(*) FILTER (WHERE event_type = 'pause') AS pauses,
        COUNT(*) FILTER (WHERE event_type = 'seek_back') AS back_seeks,
        COUNT(*) FILTER (WHERE event_type = 'seek_forward_blocked') AS blocked_skips,
        COUNT(*) FILTER (WHERE event_type = 'tab_hidden') AS tab_leaves,
        MAX(NULLIF(extra->>'duration','')::float) FILTER (WHERE event_type IN ('open','play')) AS duration_secs,
        MAX(created_at) AS last_event
      FROM video_events WHERE employee_id = ${empId} GROUP BY video_id
    `);
    const backSeeks = await db.execute(sql`
      SELECT video_id, position_secs AS to_pos, (extra->>'from')::float AS from_pos, created_at
      FROM video_events WHERE employee_id = ${empId} AND event_type = 'seek_back' ORDER BY created_at DESC LIMIT 300
    `);
    const pauses = await db.execute(sql`
      SELECT video_id, position_secs AS pos, created_at
      FROM video_events WHERE employee_id = ${empId} AND event_type = 'pause' ORDER BY created_at DESC LIMIT 300
    `);
    const attempts = await db.execute(sql`
      SELECT video_id, passed, score, total, attempted_at
      FROM quiz_attempts WHERE employee_id = ${empId} ORDER BY attempted_at ASC
    `);
    const wrong = await db.execute(sql`
      SELECT video_id, extra->>'q' AS question, COUNT(*)::int AS times_wrong
      FROM video_events WHERE employee_id = ${empId} AND event_type = 'quiz_answer' AND extra->>'correct' = 'false'
      GROUP BY video_id, extra->>'q' ORDER BY times_wrong DESC
    `);
    const done = await db.execute(sql`SELECT video_id, completed_at FROM video_progress WHERE employee_id = ${empId}`);
    const recent = await db.execute(sql`
      SELECT video_id, event_type, position_secs, extra, created_at
      FROM video_events WHERE employee_id = ${empId} AND event_type <> 'watch' ORDER BY created_at DESC LIMIT 60
    `);
    const [emp] = (await db.execute(sql`SELECT name, employee_id, batch_name FROM employees WHERE id = ${empId}`)).rows as any[];

    const titleOf = (id: number) => findCatalogVideoById(id)?.title ?? `Video #${id}`;
    const catOf = (id: number) => findCatalogVideoById(id)?.category ?? "";
    const ids = new Set<number>();
    for (const r of [...perVideo.rows, ...attempts.rows, ...done.rows] as any[]) ids.add(r.video_id);
    const by = (rows: any[], id: number) => rows.filter((r) => r.video_id === id);
    const videos = [...ids].map((id) => ({
      videoId: id,
      title: titleOf(id),
      category: catOf(id),
      stats: (perVideo.rows as any[]).find((r) => r.video_id === id) ?? null,
      completedAt: (done.rows as any[]).find((r) => r.video_id === id)?.completed_at ?? null,
      backSeeks: by(backSeeks.rows as any[], id),
      pauses: by(pauses.rows as any[], id),
      attempts: by(attempts.rows as any[], id),
      wrongQuestions: by(wrong.rows as any[], id),
    })).sort((a, b) => String(b.stats?.last_event ?? b.completedAt ?? "").localeCompare(String(a.stats?.last_event ?? a.completedAt ?? "")));
    res.setHeader("Cache-Control", "no-store");
    res.json({
      advisor: emp ?? null,
      videos,
      recentEvents: (recent.rows as any[]).map((r) => ({ ...r, title: titleOf(r.video_id) })),
    });
  } catch (err) {
    logger.error({ err }, "video-progress engagement detail error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
