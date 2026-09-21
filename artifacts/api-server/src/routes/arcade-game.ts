import { Router } from "express";
import { db } from "@workspace/db";
import { requireAuth, type AuthRequest } from "../middlewares/auth";
import { logger } from "../lib/logger";

const router = Router();

async function ensureTables() {
  await db.execute(`
    CREATE TABLE IF NOT EXISTS arcade_questions (
      id SERIAL PRIMARY KEY,
      question_text TEXT NOT NULL,
      options JSONB NOT NULL,
      correct_index INTEGER NOT NULL,
      difficulty INTEGER NOT NULL DEFAULT 1,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await db.execute(`
    CREATE TABLE IF NOT EXISTS arcade_release_state (
      id INTEGER PRIMARY KEY DEFAULT 1,
      is_released BOOLEAN NOT NULL DEFAULT FALSE,
      released_at TIMESTAMPTZ,
      released_by INTEGER
    )
  `);
  await db.execute(`
    CREATE TABLE IF NOT EXISTS arcade_runs (
      id SERIAL PRIMARY KEY,
      employee_id INTEGER NOT NULL REFERENCES employees(id),
      score INTEGER NOT NULL,
      questions_cleared INTEGER NOT NULL,
      completed BOOLEAN NOT NULL,
      played_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

// Real questions grounded in the trainer's own Pre-Delivery/Post-Delivery TAT & tagging sheet.
// Difficulty 1 = straightforward single-fact recall, 2 = requires matching a condition, 3 =
// multi-step/edge-case scenarios. Trainers can add/edit/reorder via the same bulk-import tool
// used for PKT Toll Gates.
const SEED_QUESTIONS: { text: string; options: string[]; correctIndex: number; difficulty: number }[] = [
  { text: "Order is 'Pending For Verification', before 24 hours. What should you do?", options: ["Verify order from OVS panel", "Share PDD", "Raise a complaint", "Ask for bank statement"], correctIndex: 0, difficulty: 1 },
  { text: "Order is Out For Delivery (OFD) within the 21:00 window. What do you tell the customer?", options: ["Ask them to wait till 9 PM", "Cancel the order", "Share a refund voucher", "Mark it RTO"], correctIndex: 0, difficulty: 1 },
  { text: "Order marked UD (Undelivered). What's the TAT for re-attempt?", options: ["24 hours", "48 hours", "7 days", "72 hours"], correctIndex: 0, difficulty: 1 },
  { text: "Payment deducted but order not confirmed, within TAT. What's the auto-reverse TAT?", options: ["72 hours", "24 hours", "7 days", "48 hours"], correctIndex: 0, difficulty: 1 },
  { text: "Multiple suborder case reported. What's the correct update TAT?", options: ["24-48 hours", "72 hours", "7 days", "6 days"], correctIndex: 0, difficulty: 1 },
  { text: "Order stuck at one location, delivery date NOT yet breached. What's the correct disposition?", options: ["Pending with SD", "Close", "Awaiting Customer Response", "Critical Escalation"], correctIndex: 0, difficulty: 2 },
  { text: "RTO order, payment mode is COD. What's the correct disposition?", options: ["Close", "Pending with SD", "Awaiting Refund Confirmation", "Pending"], correctIndex: 0, difficulty: 2 },
  { text: "PDWP (status shows delivered but not received), payment mode COD. What's the disposition?", options: ["Close", "Pending With SD", "Awaiting Customer Response", "Awaiting Refund Confirmation"], correctIndex: 0, difficulty: 2 },
  { text: "PDWP, payment mode Prepaid. What's the TAT for update?", options: ["7 days", "24 hours", "48 hours", "72 hours"], correctIndex: 0, difficulty: 2 },
  { text: "Return pickup (RPU) initiated, pickup partner already assigned. What's the pickup TAT?", options: ["48 hours", "24 hours", "6 days", "7 days"], correctIndex: 0, difficulty: 2 },
  { text: "Courier boy charged extra, and the customer has proof. What's the resolution TAT?", options: ["24-48 working hours", "6 days", "72 hours", "8 working days"], correctIndex: 0, difficulty: 2 },
  { text: "CIP (refund in process) post-cancellation. What's the correct update TAT?", options: ["48 hours", "24 hours", "6 days", "8 working days"], correctIndex: 0, difficulty: 2 },
  { text: "Customer wants to cancel, but the order is already past print stage (shipped). What should you do?", options: ["Ask them to coordinate with the courier boy if nearby", "Cancel it immediately", "Mark it RTO right away", "Tell them it's impossible"], correctIndex: 0, difficulty: 3 },
  { text: "Empty parcel complaint, within 7 days, RPI status is Approved (A). What should you ask the customer for?", options: ["Undertaking form", "Nothing, close it", "Bank statement", "A new order"], correctIndex: 0, difficulty: 3 },
  { text: "APUC case (already picked up but not updated) for a Rajasthan customer. What's the correct action?", options: ["Ask the customer to coordinate with the courier boy", "Mark it Pending With SD and wait 72 hours", "Deny the request", "Escalate to Critical"], correctIndex: 0, difficulty: 3 },
];

async function seedIfEmpty() {
  const result = await db.execute(`SELECT COUNT(*)::int AS count FROM arcade_questions`);
  const count = (result.rows[0] as any)?.count ?? 0;
  if (count === 0) {
    for (const q of SEED_QUESTIONS) {
      await db.execute(
        `INSERT INTO arcade_questions (question_text, options, correct_index, difficulty)
         VALUES ('${q.text.replace(/'/g, "''")}', '${JSON.stringify(q.options).replace(/'/g, "''")}', ${q.correctIndex}, ${q.difficulty})`,
      );
    }
    logger.info("Seeded arcade_questions from the Pre-Delivery/Post-Delivery TAT sheet.");
  }
  await db.execute(
    `INSERT INTO arcade_release_state (id, is_released) VALUES (1, FALSE) ON CONFLICT (id) DO NOTHING`,
  );
}

let setupDone = false;
async function ensureSetup() {
  if (setupDone) return;
  await ensureTables();
  await seedIfEmpty();
  setupDone = true;
}

function isTrainerOrAdmin(role: string) {
  return ["admin", "trainer", "manager", "super_admin"].includes(role);
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// GET /arcade/status — is the game released, and how many questions exist by difficulty.
router.get("/arcade/status", requireAuth, async (_req, res) => {
  try {
    await ensureSetup();
    const releaseRes = await db.execute(`SELECT is_released FROM arcade_release_state WHERE id = 1`);
    const isReleased = (releaseRes.rows[0] as any)?.is_released ?? false;
    const countRes = await db.execute(`SELECT COUNT(*)::int AS count FROM arcade_questions`);
    const questionCount = (countRes.rows[0] as any)?.count ?? 0;
    res.json({ isReleased, questionCount, available: isReleased && questionCount > 0 });
  } catch (err) {
    logger.error({ err }, "arcade status error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /arcade/questions — advisor-facing, shuffled within difficulty tiers, easy first.
router.get("/arcade/questions", requireAuth, async (_req, res) => {
  try {
    await ensureSetup();
    const releaseRes = await db.execute(`SELECT is_released FROM arcade_release_state WHERE id = 1`);
    const isReleased = (releaseRes.rows[0] as any)?.is_released ?? false;
    if (!isReleased) { res.status(403).json({ error: "The game hasn't been released by your trainer yet." }); return; }

    const rows = await db.execute(`SELECT id, question_text, options, correct_index, difficulty FROM arcade_questions ORDER BY difficulty ASC`);
    if (rows.rows.length === 0) { res.status(404).json({ error: "No questions configured yet." }); return; }

    // Shuffle WITHIN each difficulty tier only, so easy stays first, hard stays last, but the
    // exact order within a tier (and each question's option order) is different every time.
    const byDifficulty = new Map<number, any[]>();
    (rows.rows as any[]).forEach((r) => {
      const list = byDifficulty.get(r.difficulty) ?? [];
      list.push(r);
      byDifficulty.set(r.difficulty, list);
    });
    const orderedTiers = [...byDifficulty.keys()].sort((a, b) => a - b);
    const finalOrder = orderedTiers.flatMap((tier) => shuffle(byDifficulty.get(tier)!));

    const questions = finalOrder.map((r) => {
      const options = typeof r.options === "string" ? JSON.parse(r.options) : r.options;
      const indexed = options.map((text: string, i: number) => ({ text, isCorrect: i === r.correct_index }));
      const shuffledOptions = shuffle(indexed);
      return { id: r.id, text: r.question_text, difficulty: r.difficulty, options: shuffledOptions.map((o: any) => o.text) };
    });

    res.json({ questions });
  } catch (err) {
    logger.error({ err }, "arcade questions error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /arcade/submit-run — records a completed (or failed) play-through.
router.post("/arcade/submit-run", requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSetup();
    const employeeId = req.employee!.id;
    const { score, questionsCleared, completed } = req.body as { score: number; questionsCleared: number; completed: boolean };
    await db.execute(
      `INSERT INTO arcade_runs (employee_id, score, questions_cleared, completed) VALUES (${employeeId}, ${Number(score) || 0}, ${Number(questionsCleared) || 0}, ${Boolean(completed)})`,
    );
    res.json({ ok: true });
  } catch (err) {
    logger.error({ err }, "arcade submit-run error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /arcade/check-answer — POST {questionId, selectedOption}, returns only {isCorrect}.
// Never reveals the correct answer itself, same security model as the PKT Toll Gates.
router.post("/arcade/check-answer", requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSetup();
    const { questionId, selectedOption } = req.body as { questionId?: number; selectedOption?: string };
    if (typeof questionId !== "number" || typeof selectedOption !== "string") {
      res.status(400).json({ error: "questionId and selectedOption are required." });
      return;
    }
    const rows = await db.execute(`SELECT options, correct_index FROM arcade_questions WHERE id = ${questionId}`);
    const row = rows.rows[0] as any;
    if (!row) { res.status(404).json({ error: "Unknown question." }); return; }
    const options = typeof row.options === "string" ? JSON.parse(row.options) : row.options;
    const isCorrect = options[row.correct_index] === selectedOption;
    res.json({ isCorrect });
  } catch (err) {
    logger.error({ err }, "arcade check-answer error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ══════════════════════════════════════ TRAINER-ONLY ══════════════════════════

router.post("/arcade/release", requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSetup();
    if (!isTrainerOrAdmin(req.employee!.role)) { res.status(403).json({ error: "Trainer/Admin access required." }); return; }
    const countRes = await db.execute(`SELECT COUNT(*)::int AS count FROM arcade_questions`);
    if (((countRes.rows[0] as any)?.count ?? 0) === 0) { res.status(400).json({ error: "Add at least one question before releasing." }); return; }
    await db.execute(
      `UPDATE arcade_release_state SET is_released = TRUE, released_at = NOW(), released_by = ${req.employee!.id} WHERE id = 1`,
    );
    res.json({ ok: true });
  } catch (err) {
    logger.error({ err }, "arcade release error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/arcade/lock", requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSetup();
    if (!isTrainerOrAdmin(req.employee!.role)) { res.status(403).json({ error: "Trainer/Admin access required." }); return; }
    await db.execute(`UPDATE arcade_release_state SET is_released = FALSE WHERE id = 1`);
    res.json({ ok: true });
  } catch (err) {
    logger.error({ err }, "arcade lock error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/arcade/manage-questions", requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSetup();
    if (!isTrainerOrAdmin(req.employee!.role)) { res.status(403).json({ error: "Trainer/Admin access required." }); return; }
    const rows = await db.execute(`SELECT id, question_text, options, correct_index, difficulty FROM arcade_questions ORDER BY difficulty ASC, id ASC`);
    const questions = (rows.rows as any[]).map((r) => ({
      id: r.id, text: r.question_text, difficulty: r.difficulty,
      options: typeof r.options === "string" ? JSON.parse(r.options) : r.options,
      correctIndex: r.correct_index,
    }));
    res.json({ questions });
  } catch (err) {
    logger.error({ err }, "arcade manage-questions get error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/arcade/manage-questions", requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSetup();
    if (!isTrainerOrAdmin(req.employee!.role)) { res.status(403).json({ error: "Trainer/Admin access required." }); return; }
    const { text, options, correctIndex, difficulty } = req.body as { text?: string; options?: string[]; correctIndex?: number; difficulty?: number };
    if (!text?.trim() || !Array.isArray(options) || options.length < 2 || options.some((o) => !o.trim())) {
      res.status(400).json({ error: "A question needs text and at least 2 non-empty options." });
      return;
    }
    if (typeof correctIndex !== "number" || correctIndex < 0 || correctIndex >= options.length) {
      res.status(400).json({ error: "correctIndex must point to one of the provided options." });
      return;
    }
    const diff = [1, 2, 3].includes(Number(difficulty)) ? Number(difficulty) : 1;
    await db.execute(
      `INSERT INTO arcade_questions (question_text, options, correct_index, difficulty)
       VALUES ('${text.trim().replace(/'/g, "''")}', '${JSON.stringify(options).replace(/'/g, "''")}', ${correctIndex}, ${diff})`,
    );
    res.json({ ok: true });
  } catch (err) {
    logger.error({ err }, "arcade manage-questions add error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/arcade/manage-questions/:questionId", requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSetup();
    if (!isTrainerOrAdmin(req.employee!.role)) { res.status(403).json({ error: "Trainer/Admin access required." }); return; }
    const { text, options, correctIndex, difficulty } = req.body as { text?: string; options?: string[]; correctIndex?: number; difficulty?: number };
    if (!text?.trim() || !Array.isArray(options) || options.length < 2 || options.some((o) => !o.trim())) {
      res.status(400).json({ error: "A question needs text and at least 2 non-empty options." });
      return;
    }
    if (typeof correctIndex !== "number" || correctIndex < 0 || correctIndex >= options.length) {
      res.status(400).json({ error: "correctIndex must point to one of the provided options." });
      return;
    }
    const diff = [1, 2, 3].includes(Number(difficulty)) ? Number(difficulty) : 1;
    await db.execute(
      `UPDATE arcade_questions SET question_text = '${text.trim().replace(/'/g, "''")}', options = '${JSON.stringify(options).replace(/'/g, "''")}', correct_index = ${correctIndex}, difficulty = ${diff}
       WHERE id = ${Number(req.params.questionId)}`,
    );
    res.json({ ok: true });
  } catch (err) {
    logger.error({ err }, "arcade manage-questions edit error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/arcade/manage-questions/:questionId", requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSetup();
    if (!isTrainerOrAdmin(req.employee!.role)) { res.status(403).json({ error: "Trainer/Admin access required." }); return; }
    await db.execute(`DELETE FROM arcade_questions WHERE id = ${Number(req.params.questionId)}`);
    res.json({ ok: true });
  } catch (err) {
    logger.error({ err }, "arcade manage-questions delete error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
