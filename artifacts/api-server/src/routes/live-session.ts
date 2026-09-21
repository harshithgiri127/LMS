import { Router } from "express";
import { db } from "@workspace/db";
import { requireAuth, type AuthRequest } from "../middlewares/auth";
import { logger } from "../lib/logger";

const router = Router();

async function ensureLiveSessionTable() {
  await db.execute(`
    CREATE TABLE IF NOT EXISTS live_sessions (
      id SERIAL PRIMARY KEY,
      trainer_employee_id INTEGER NOT NULL REFERENCES employees(id),
      trainer_name TEXT NOT NULL,
      meet_link TEXT NOT NULL,
      note TEXT,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      ended_at TIMESTAMPTZ
    )
  `);
}

// GET /live-session/current — any authenticated user (advisor or trainer) can check whether a
// trainer is currently live. Returns null if nobody has an active session right now.
router.get("/live-session/current", requireAuth, async (_req, res) => {
  try {
    await ensureLiveSessionTable();
    const result = await db.execute(
      `SELECT id, trainer_name, meet_link, note, started_at
       FROM live_sessions
       WHERE is_active = TRUE
       ORDER BY started_at DESC
       LIMIT 1`,
    );
    const row = result.rows[0] as
      | { id: number; trainer_name: string; meet_link: string; note: string | null; started_at: string | Date }
      | undefined;

    if (!row) { res.json({ session: null }); return; }

    res.json({
      session: {
        id: row.id,
        trainerName: row.trainer_name,
        meetLink: row.meet_link,
        note: row.note,
        startedAt: new Date(row.started_at).toISOString(),
      },
    });
  } catch (err) {
    logger.error({ err }, "get live session error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /live-session/start — trainer/admin only. Starting a new session automatically ends
// any previous session this trainer had running (so they can't accidentally have two active).
router.post("/live-session/start", requireAuth, async (req: AuthRequest, res) => {
  try {
    if (!["admin", "trainer", "manager", "super_admin"].includes(req.employee!.role)) {
      res.status(403).json({ error: "Trainer/Admin access required." });
      return;
    }
    const { meetLink, note } = req.body as { meetLink?: string; note?: string };
    if (!meetLink?.trim()) {
      res.status(400).json({ error: "A Google Meet link is required." });
      return;
    }

    await ensureLiveSessionTable();
    const employeeId = req.employee!.id;
    const trainerName = req.employee!.name;

    await db.execute(
      `UPDATE live_sessions SET is_active = FALSE, ended_at = NOW()
       WHERE trainer_employee_id = ${employeeId} AND is_active = TRUE`,
    );
    await db.execute(
      `INSERT INTO live_sessions (trainer_employee_id, trainer_name, meet_link, note, is_active)
       VALUES (${employeeId}, '${trainerName.replace(/'/g, "''")}', '${meetLink.trim().replace(/'/g, "''")}', ${note?.trim() ? `'${note.trim().replace(/'/g, "''")}'` : "NULL"}, TRUE)`,
    );

    res.json({ ok: true });
  } catch (err) {
    logger.error({ err }, "start live session error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /live-session/end — trainer/admin only. Ends this trainer's own active session, if any.
router.post("/live-session/end", requireAuth, async (req: AuthRequest, res) => {
  try {
    if (!["admin", "trainer", "manager", "super_admin"].includes(req.employee!.role)) {
      res.status(403).json({ error: "Trainer/Admin access required." });
      return;
    }
    await ensureLiveSessionTable();
    const employeeId = req.employee!.id;
    await db.execute(
      `UPDATE live_sessions SET is_active = FALSE, ended_at = NOW()
       WHERE trainer_employee_id = ${employeeId} AND is_active = TRUE`,
    );
    res.json({ ok: true });
  } catch (err) {
    logger.error({ err }, "end live session error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
