import { Router } from "express";
import { db } from "@workspace/db";
import { requireAuth, type AuthRequest } from "../middlewares/auth";
import { logger } from "../lib/logger";

const router = Router();

// ── One-time table setup ────────────────────────────────────────────────────────
async function ensureTables() {
  await db.execute(`
    CREATE TABLE IF NOT EXISTS toll_gate_submissions (
      id SERIAL PRIMARY KEY,
      employee_id INTEGER NOT NULL REFERENCES employees(id),
      advisor_name TEXT NOT NULL,
      toll_gate TEXT NOT NULL DEFAULT '1',
      score INTEGER NOT NULL,
      correct INTEGER NOT NULL,
      total INTEGER NOT NULL,
      passed BOOLEAN NOT NULL,
      answers JSONB,
      submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await db.execute(`
    CREATE TABLE IF NOT EXISTS toll_gate_questions (
      id SERIAL PRIMARY KEY,
      toll_gate_id TEXT NOT NULL,
      question_text TEXT NOT NULL,
      options JSONB NOT NULL,
      correct_index INTEGER NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await db.execute(`
    CREATE TABLE IF NOT EXISTS toll_gate_release_state (
      toll_gate_id TEXT PRIMARY KEY,
      is_released BOOLEAN NOT NULL DEFAULT FALSE,
      released_at TIMESTAMPTZ,
      released_by INTEGER
    )
  `);
}

interface TollGateMeta {
  id: string;
  group: "CMN" | "ED" | "Winback";
  groupLabel: string;
  title: string;
  subtitle: string;
  order: number;
  passMark: number;
}

// Static metadata only (title/subtitle/order) -- the QUESTIONS themselves now live in the
// toll_gate_questions table, editable by trainers. Toll Gate 1's original 15 real, verified
// questions are seeded into the DB the first time the server runs against a fresh database.
const TOLL_GATE_META: Record<string, TollGateMeta> = {
  "1": { id: "1", group: "CMN", groupLabel: "CMN", title: "Toll Gate 1", subtitle: "Pre Order & Pre Delivery", order: 1, passMark: 80 },
  "2": { id: "2", group: "CMN", groupLabel: "CMN", title: "Toll Gate 2", subtitle: "Post Delivery", order: 2, passMark: 80 },
  "3": { id: "3", group: "CMN", groupLabel: "CMN", title: "Toll Gate 3", subtitle: "Refund & Post Delivery", order: 3, passMark: 80 },
  "ed-1": { id: "ed-1", group: "ED", groupLabel: "ED", title: "ED Toll Gate", subtitle: "Escalation Desk", order: 1, passMark: 80 },
  "winback-1": { id: "winback-1", group: "Winback", groupLabel: "Win-back", title: "Win-back Toll Gate", subtitle: "Lapsed Customer Recovery", order: 1, passMark: 80 },
};

const SEED_TOLL_GATE_1_QUESTIONS: { text: string; options: string[]; correctIndex: number }[] = [
  {
    text: "Customer called for cancelling a COD product, before MFG. Select the correct steps involved.",
    options: [
      'Select folder: Pre Delivery > I want to cancel my Order > Go to cancellation flow > add all fields and Save > Update Folder "Order Cancelled" and Submit',
      'Select folder: Pre Delivery > I want to cancel my Order > Folder "Order Cancelled", add call logs and Submit',
      "Select folder: Pre Delivery > I want to cancel my Order > Go to cancellation flow > add all fields > Select Submit",
      'Select folder: Pre Delivery > I want to cancel my Order > Go to cancellation flow > add all fields and Save > Update Folder "Order Cancelled", update disposition type as Closed, add call logs and Submit',
    ],
    correctIndex: 3,
  },
  { text: "Is SUPC available on App?", options: ["Yes", "No", "NA"], correctIndex: 1 },
  {
    text: 'When should a case be marked under "Critical Escalation"?',
    options: ["If ticket is older than 7 days", "If it is a prepaid order", "On 1st UD failure / more than 2 repeat calls", "If address is incomplete"],
    correctIndex: 2,
  },
  {
    text: "Customer asked why my order was cancelled. From where will the Advisor check the Reason of Cancellation?",
    options: ["by Clicking on Order History > Cancellation History", "by Clicking on customer information", "by Clicking on Order History > suborder details", "by Clicking on order details section"],
    correctIndex: 0,
  },
  {
    text: "Can customer merge the Snapdeal credit with the COD mode while placing the order?",
    options: ["Yes", "No", "NA", "I Don't Know"],
    correctIndex: 0,
  },
  { text: '"CMN" option is available from where?', options: ["Website", "App", "WAP", "NA"], correctIndex: 1 },
  { text: "Open delivery is available on Snapdeal or not?", options: ["Yes", "No", "NA", "I Don't Know"], correctIndex: 1 },
  {
    text: "Customer contacted for order status; as checked the Dispatch SLA is breached. What will be the status?",
    options: ["Closed", "Pending", "Pending with SD", "Critical Escalation"],
    correctIndex: 3,
  },
  {
    text: "Customer called for changing the delivery address post print stage. Select the correct steps involved.",
    options: [
      "Select folder Pre Delivery > Want to change delivery address > Address can't be changed",
      "Select folder Pre Delivery > Want to change delivery address > Address changed successfully",
      "Select folder: Pre Delivery > Want to change delivery address > Address can't be changed > Go to cancellation flow > add all fields > Select Submit",
      'Select folder Pre Delivery > Want to change delivery address > Address can\'t be changed > Disposed the ticket with disposition type "closed"',
    ],
    correctIndex: 3,
  },
  { text: "Where will we find customer RFV statement?", options: ["View Details", "Order Details", "Promo Details", "Refund voucher history"], correctIndex: 3 },
  {
    text: "Which of the following correctly describes the properties of Snapdeal Refund Voucher (RFV)?",
    options: [
      "Validity of 1 year + Fastest & Secure mode + Can combine with COD",
      "Validity of 1 year + Fastest & Secure mode + Can combine with Online only",
      "Validity of 1 year + Fastest & Secure mode + Can combine with COD & online",
      "Validity of 24 hrs + can combine with COD",
    ],
    correctIndex: 0,
  },
  {
    text: "Customer's call is a repeat call and this time query is for Y suborder. Kapture Page opened X Suborder page. To handle Y Suborder, how will the Advisor handle the Suborder information?",
    options: [
      "Detach X suborder and Tag Y",
      "Create a Manual ticket, attach the customer again and now Attach Y Suborder in Manual Ticket screen only",
      "Create a Manual ticket, attach the customer again and now Attach Y Suborder from Customer Page",
      "Ask Customer to call again",
    ],
    correctIndex: 0,
  },
  { text: "What TAT will you share if Order is showing OFD?", options: ["24 hrs", "Next day", "By 9 PM", "By 9 AM"], correctIndex: 2 },
  {
    text: "Customer contacted for Order status; as checked Order is in OFD stage. Select the correct Folder Path.",
    options: ["Pre Delivery > Where is my Order > Delay in dispatch", "Pre Delivery > Where is my Order > Wants to Know Delivery details", "Pre Delivery > Where is my Order > Order is OFD", "None of these"],
    correctIndex: 2,
  },
  {
    text: "Customer contacted to know the delivery status of prepaid order; as checked Order RTO marked and refund initiated. Select the correct Folder Path and disposition.",
    options: [
      'Pre Delivery > Where is my Order > L1-RTOed order complaint > disposition "pending"',
      'Pre Delivery > Where is my Order > L1-RTOed order complaint > disposition "open"',
      'Pre Delivery > Where is my Order > L1-RTOed order complaint > disposition "pending with SD"',
      'Pre Delivery > Where is my Order > L1-RTOed order complaint > disposition "Awaiting Refund confirmation"',
    ],
    correctIndex: 3,
  },
];

async function seedIfEmpty() {
  const result = await db.execute(`SELECT COUNT(*)::int AS count FROM toll_gate_questions WHERE toll_gate_id = '1'`);
  const count = (result.rows[0] as any)?.count ?? 0;
  if (count === 0) {
    for (const q of SEED_TOLL_GATE_1_QUESTIONS) {
      await db.execute(
        `INSERT INTO toll_gate_questions (toll_gate_id, question_text, options, correct_index)
         VALUES ('1', '${q.text.replace(/'/g, "''")}', '${JSON.stringify(q.options).replace(/'/g, "''")}', ${q.correctIndex})`,
      );
    }
    logger.info("Seeded Toll Gate 1's 15 verified questions into toll_gate_questions.");
  }
  // Toll Gate 1 starts released by default (it was already live before this system existed);
  // everything else starts locked until a trainer explicitly releases it.
  await db.execute(
    `INSERT INTO toll_gate_release_state (toll_gate_id, is_released)
     VALUES ('1', TRUE)
     ON CONFLICT (toll_gate_id) DO NOTHING`,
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

// ── GET /toll-gate-groups — the "which PKT do you want to take?" selection list ──
// available = has at least one question AND a trainer has released it.
router.get("/toll-gate-groups", requireAuth, async (_req, res) => {
  try {
    await ensureSetup();
    const counts = await db.execute(`SELECT toll_gate_id, COUNT(*)::int AS count FROM toll_gate_questions GROUP BY toll_gate_id`);
    const countMap = new Map<string, number>((counts.rows as any[]).map((r) => [r.toll_gate_id, r.count]));
    const releaseRows = await db.execute(`SELECT toll_gate_id, is_released FROM toll_gate_release_state`);
    const releaseMap = new Map<string, boolean>((releaseRows.rows as any[]).map((r) => [r.toll_gate_id, r.is_released]));

    const list = Object.values(TOLL_GATE_META)
      .sort((a, b) => a.group.localeCompare(b.group) || a.order - b.order)
      .map((tg) => {
        const questionCount = countMap.get(tg.id) ?? 0;
        const isReleased = releaseMap.get(tg.id) ?? false;
        return {
          id: tg.id, group: tg.group, groupLabel: tg.groupLabel, title: tg.title, subtitle: tg.subtitle,
          order: tg.order, questionCount, isReleased, available: questionCount > 0 && isReleased,
        };
      });
    res.json({ tollGates: list });
  } catch (err) {
    logger.error({ err }, "toll-gate-groups error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── GET /toll-gate/:id/questions — advisor-facing, shuffled, no answers included ──
const QUESTIONS_PER_ATTEMPT = 15;

router.get("/toll-gate/:tollGateId/questions", requireAuth, async (req, res) => {
  try {
    await ensureSetup();
    const meta = TOLL_GATE_META[req.params.tollGateId];
    if (!meta) { res.status(404).json({ error: "Unknown Toll Gate." }); return; }

    const releaseRes = await db.execute(`SELECT is_released FROM toll_gate_release_state WHERE toll_gate_id = '${meta.id}'`);
    const isReleased = (releaseRes.rows[0] as any)?.is_released ?? false;
    if (!isReleased) { res.status(403).json({ error: "This Toll Gate hasn't been released by your trainer yet." }); return; }

    const rows = await db.execute(`SELECT id, question_text, options, correct_index FROM toll_gate_questions WHERE toll_gate_id = '${meta.id}'`);
    if (rows.rows.length === 0) { res.status(404).json({ error: "No questions configured for this Toll Gate yet." }); return; }

    const questions = (rows.rows as any[]).map((r) => ({
      id: r.id,
      text: r.question_text,
      options: typeof r.options === "string" ? JSON.parse(r.options) : r.options,
      correctIndex: r.correct_index,
    }));

    // Fresh shuffle of question order AND each question's option order on every single fetch --
    // no two attempts, by anyone, ever see the same arrangement. Then capped to
    // QUESTIONS_PER_ATTEMPT so a larger question bank (e.g. 25 questions) doesn't force every
    // advisor through all of them every time -- each attempt (including a reattempt after a
    // wrong answer) draws a fresh random subset of the full pool.
    const shuffledQuestions = shuffle(questions)
      .slice(0, Math.min(QUESTIONS_PER_ATTEMPT, questions.length))
      .map((q) => {
        const indexed = q.options.map((text: string, i: number) => ({ text, isCorrect: i === q.correctIndex }));
        const shuffledOptions = shuffle(indexed);
        return { id: q.id, text: q.text, options: shuffledOptions.map((o: any) => o.text) };
      });

    res.json({ questions: shuffledQuestions, title: meta.title, subtitle: meta.subtitle, poolSize: questions.length });
  } catch (err) {
    logger.error({ err }, "toll-gate questions error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── POST /toll-gate/:id/submit ────────────────────────────────────────────────
router.post("/toll-gate/:tollGateId/submit", requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSetup();
    const meta = TOLL_GATE_META[req.params.tollGateId];
    if (!meta) { res.status(404).json({ error: "Unknown Toll Gate." }); return; }

    const employeeId = req.employee!.id;
    const { advisorName, answers } = req.body as {
      advisorName: string;
      answers: { questionId: number; selectedOption: string }[];
    };
    if (!advisorName?.trim() || !Array.isArray(answers) || answers.length === 0) {
      res.status(400).json({ error: "Advisor name and answers are required." });
      return;
    }

    const rows = await db.execute(`SELECT id, question_text, options, correct_index FROM toll_gate_questions WHERE toll_gate_id = '${meta.id}'`);
    const questionMap = new Map(
      (rows.rows as any[]).map((r) => [
        r.id,
        {
          text: r.question_text,
          options: typeof r.options === "string" ? JSON.parse(r.options) : r.options,
          correctIndex: r.correct_index,
        },
      ]),
    );

    let correct = 0;
    const evaluated = answers.map((a) => {
      const q = questionMap.get(a.questionId);
      const correctAnswerText = q ? q.options[q.correctIndex] : null;
      const isCorrect = q ? correctAnswerText === a.selectedOption : false;
      if (isCorrect) correct++;
      return {
        questionId: a.questionId,
        questionText: q?.text ?? null,
        selectedOption: a.selectedOption,
        correctOption: correctAnswerText,
        isCorrect,
      };
    });

    // Use how many questions were actually in THIS attempt as the denominator -- not the full
    // question bank size, which matters now that a Toll Gate can hold more questions than are
    // shown in a single attempt.
    const total = answers.length;
    const score = Math.round((correct / total) * 100);
    const passed = score >= meta.passMark;

    await db.execute(
      `INSERT INTO toll_gate_submissions (employee_id, advisor_name, toll_gate, score, correct, total, passed, answers)
       VALUES (${employeeId}, '${advisorName.replace(/'/g, "''")}', '${meta.id}', ${score}, ${correct}, ${total}, ${passed}, '${JSON.stringify(evaluated).replace(/'/g, "''")}')`,
    );

    // Return the full breakdown so the advisor sees immediate, honest feedback -- which
    // questions they got right/wrong and what the correct answer was for each.
    res.json({ ok: true, score, correct, total, passed, results: evaluated });
  } catch (err) {
    logger.error({ err }, "toll-gate submit error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── GET /toll-gate/:id/status — learner's own latest attempt ──────────────────
router.get("/toll-gate/:tollGateId/status", requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSetup();
    const meta = TOLL_GATE_META[req.params.tollGateId];
    if (!meta) { res.status(404).json({ error: "Unknown Toll Gate." }); return; }

    const employeeId = req.employee!.id;
    const result = await db.execute(
      `SELECT tgs.advisor_name AS submission_name, e.name AS employee_name, tgs.score, tgs.submitted_at
       FROM toll_gate_submissions tgs
       JOIN employees e ON e.id = tgs.employee_id
       WHERE tgs.employee_id = ${employeeId} AND tgs.toll_gate = '${meta.id}'
       ORDER BY tgs.submitted_at DESC
       LIMIT 1`,
    );
    const latest = result.rows[0] as any;
    res.json({
      hasAttended: Boolean(latest),
      learnerName: latest?.submission_name?.trim() || latest?.employee_name || null,
      score: latest?.score === undefined ? null : Number(latest.score),
      submittedAt: latest?.submitted_at ? new Date(latest.submitted_at).toISOString() : null,
    });
  } catch (err) {
    logger.error({ err }, "get toll-gate status error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── GET /toll-gate/:id/results — admin/trainer view of all submissions ────────
router.get("/toll-gate/:tollGateId/results", requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSetup();
    const meta = TOLL_GATE_META[req.params.tollGateId];
    if (!meta) { res.status(404).json({ error: "Unknown Toll Gate." }); return; }
    if (!isTrainerOrAdmin(req.employee!.role)) { res.status(403).json({ error: "Trainer/Admin access required." }); return; }

    const rows = await db.execute(
      `SELECT tgs.id, tgs.advisor_name, tgs.score, tgs.correct, tgs.total, tgs.passed, tgs.submitted_at, e.employee_id AS cx_id
       FROM toll_gate_submissions tgs
       JOIN employees e ON e.id = tgs.employee_id
       WHERE tgs.toll_gate = '${meta.id}'
       ORDER BY tgs.submitted_at DESC`,
    );
    res.json({ results: rows.rows });
  } catch (err) {
    logger.error({ err }, "toll-gate results error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ══════════════════════════════════════════════════════════════════════════════
// TRAINER-ONLY: release control + question management
// ══════════════════════════════════════════════════════════════════════════════

// POST /toll-gate/:id/release — unlocks this Toll Gate for EVERY advisor at once.
router.post("/toll-gate/:tollGateId/release", requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSetup();
    const meta = TOLL_GATE_META[req.params.tollGateId];
    if (!meta) { res.status(404).json({ error: "Unknown Toll Gate." }); return; }
    if (!isTrainerOrAdmin(req.employee!.role)) { res.status(403).json({ error: "Trainer/Admin access required." }); return; }

    const countRes = await db.execute(`SELECT COUNT(*)::int AS count FROM toll_gate_questions WHERE toll_gate_id = '${meta.id}'`);
    const count = (countRes.rows[0] as any)?.count ?? 0;
    if (count === 0) { res.status(400).json({ error: "Add at least one question before releasing this Toll Gate." }); return; }

    await db.execute(
      `INSERT INTO toll_gate_release_state (toll_gate_id, is_released, released_at, released_by)
       VALUES ('${meta.id}', TRUE, NOW(), ${req.employee!.id})
       ON CONFLICT (toll_gate_id) DO UPDATE SET is_released = TRUE, released_at = NOW(), released_by = ${req.employee!.id}`,
    );
    res.json({ ok: true });
  } catch (err) {
    logger.error({ err }, "release toll-gate error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /toll-gate/:id/lock — re-locks this Toll Gate for everyone.
router.post("/toll-gate/:tollGateId/lock", requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSetup();
    const meta = TOLL_GATE_META[req.params.tollGateId];
    if (!meta) { res.status(404).json({ error: "Unknown Toll Gate." }); return; }
    if (!isTrainerOrAdmin(req.employee!.role)) { res.status(403).json({ error: "Trainer/Admin access required." }); return; }

    await db.execute(
      `INSERT INTO toll_gate_release_state (toll_gate_id, is_released)
       VALUES ('${meta.id}', FALSE)
       ON CONFLICT (toll_gate_id) DO UPDATE SET is_released = FALSE`,
    );
    res.json({ ok: true });
  } catch (err) {
    logger.error({ err }, "lock toll-gate error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /toll-gate/:id/manage-questions — trainer view WITH correct answers, for editing.
router.get("/toll-gate/:tollGateId/manage-questions", requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSetup();
    const meta = TOLL_GATE_META[req.params.tollGateId];
    if (!meta) { res.status(404).json({ error: "Unknown Toll Gate." }); return; }
    if (!isTrainerOrAdmin(req.employee!.role)) { res.status(403).json({ error: "Trainer/Admin access required." }); return; }

    const rows = await db.execute(
      `SELECT id, question_text, options, correct_index FROM toll_gate_questions WHERE toll_gate_id = '${meta.id}' ORDER BY id ASC`,
    );
    const questions = (rows.rows as any[]).map((r) => ({
      id: r.id,
      text: r.question_text,
      options: typeof r.options === "string" ? JSON.parse(r.options) : r.options,
      correctIndex: r.correct_index,
    }));
    res.json({ questions, title: meta.title, subtitle: meta.subtitle });
  } catch (err) {
    logger.error({ err }, "manage-questions get error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /toll-gate/:id/manage-questions — add a new question.
router.post("/toll-gate/:tollGateId/manage-questions", requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSetup();
    const meta = TOLL_GATE_META[req.params.tollGateId];
    if (!meta) { res.status(404).json({ error: "Unknown Toll Gate." }); return; }
    if (!isTrainerOrAdmin(req.employee!.role)) { res.status(403).json({ error: "Trainer/Admin access required." }); return; }

    const { text, options, correctIndex } = req.body as { text?: string; options?: string[]; correctIndex?: number };
    if (!text?.trim() || !Array.isArray(options) || options.length < 2 || options.some((o) => !o.trim())) {
      res.status(400).json({ error: "A question needs text and at least 2 non-empty options." });
      return;
    }
    if (typeof correctIndex !== "number" || correctIndex < 0 || correctIndex >= options.length) {
      res.status(400).json({ error: "correctIndex must point to one of the provided options." });
      return;
    }

    await db.execute(
      `INSERT INTO toll_gate_questions (toll_gate_id, question_text, options, correct_index)
       VALUES ('${meta.id}', '${text.trim().replace(/'/g, "''")}', '${JSON.stringify(options).replace(/'/g, "''")}', ${correctIndex})`,
    );
    res.json({ ok: true });
  } catch (err) {
    logger.error({ err }, "manage-questions add error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// PUT /toll-gate/:id/manage-questions/:questionId — edit an existing question.
router.put("/toll-gate/:tollGateId/manage-questions/:questionId", requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSetup();
    const meta = TOLL_GATE_META[req.params.tollGateId];
    if (!meta) { res.status(404).json({ error: "Unknown Toll Gate." }); return; }
    if (!isTrainerOrAdmin(req.employee!.role)) { res.status(403).json({ error: "Trainer/Admin access required." }); return; }

    const { text, options, correctIndex } = req.body as { text?: string; options?: string[]; correctIndex?: number };
    if (!text?.trim() || !Array.isArray(options) || options.length < 2 || options.some((o) => !o.trim())) {
      res.status(400).json({ error: "A question needs text and at least 2 non-empty options." });
      return;
    }
    if (typeof correctIndex !== "number" || correctIndex < 0 || correctIndex >= options.length) {
      res.status(400).json({ error: "correctIndex must point to one of the provided options." });
      return;
    }

    await db.execute(
      `UPDATE toll_gate_questions SET question_text = '${text.trim().replace(/'/g, "''")}', options = '${JSON.stringify(options).replace(/'/g, "''")}', correct_index = ${correctIndex}
       WHERE id = ${Number(req.params.questionId)} AND toll_gate_id = '${meta.id}'`,
    );
    res.json({ ok: true });
  } catch (err) {
    logger.error({ err }, "manage-questions edit error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /toll-gate/:id/manage-questions/:questionId
router.delete("/toll-gate/:tollGateId/manage-questions/:questionId", requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSetup();
    const meta = TOLL_GATE_META[req.params.tollGateId];
    if (!meta) { res.status(404).json({ error: "Unknown Toll Gate." }); return; }
    if (!isTrainerOrAdmin(req.employee!.role)) { res.status(403).json({ error: "Trainer/Admin access required." }); return; }

    await db.execute(
      `DELETE FROM toll_gate_questions WHERE id = ${Number(req.params.questionId)} AND toll_gate_id = '${meta.id}'`,
    );
    res.json({ ok: true });
  } catch (err) {
    logger.error({ err }, "manage-questions delete error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
