import { Router } from "express";
import { db } from "@workspace/db";
import { employeesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../middlewares/auth";
import { logger } from "../lib/logger";
import { pgTable, serial, integer, text, timestamp, boolean } from "drizzle-orm/pg-core";

// Inline table definition (no schema migration needed – uses same DB, created at runtime)
// We'll create this table dynamically on first use.

const router = Router();

async function ensureTollGateSubmissionsTable() {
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
}

// ── Answer key (index into options array for each question)
// Questions are served in shuffled order with options also shuffled per advisor.
// The correctIndex below matches options in TOLL_GATE_1_QUESTIONS (before shuffle).
export const TOLL_GATE_1_QUESTIONS = [
  {
    id: 1,
    text: "Customer called for cancelling a COD product, before MFG. Select the correct steps involved.",
    options: [
      'Select folder: Pre Delivery > I want to cancel my Order > Go to cancellation flow > add all fields and Save > Update Folder "Order Cancelled" and Submit',
      'Select folder: Pre Delivery > I want to cancel my Order > Folder "Order Cancelled", add call logs and Submit',
      "Select folder: Pre Delivery > I want to cancel my Order > Go to cancellation flow > add all fields > Select Submit",
      'Select folder: Pre Delivery > I want to cancel my Order > Go to cancellation flow > add all fields and Save > Update Folder "Order Cancelled", update disposition type as Closed, add call logs and Submit',
    ],
    correctIndex: 3,
  },
  {
    id: 2,
    text: "Is SUPC available on App?",
    options: ["Yes", "No", "NA"],
    correctIndex: 1,
  },
  {
    id: 3,
    text: 'When should a case be marked under "Critical Escalation"?',
    options: [
      "If ticket is older than 7 days",
      "If it is a prepaid order",
      "On 1st UD failure / more than 2 repeat calls",
      "If address is incomplete",
    ],
    correctIndex: 2,
  },
  {
    id: 4,
    text: "Customer asked why my order was cancelled. From where will the Advisor check the Reason of Cancellation?",
    options: [
      "by Clicking on Order History > Cancellation History",
      "by Clicking on customer information",
      "by Clicking on Order History > suborder details",
      "by Clicking on order details section",
    ],
    correctIndex: 0,
  },
  {
    id: 5,
    text: "Can customer merge the Snapdeal credit with the COD mode while placing the order?",
    options: ["Yes", "No", "NA", "I Don't Know"],
    correctIndex: 0,
  },
  {
    id: 6,
    text: '"CMN" option is available from where?',
    options: ["Website", "App", "WAP", "NA"],
    correctIndex: 1,
  },
  {
    id: 7,
    text: "Open delivery is available on Snapdeal or not?",
    options: ["Yes", "No", "NA", "I Don't Know"],
    correctIndex: 1,
  },
  {
    id: 8,
    text: "Customer contacted for order status; as checked the Dispatch SLA is breached. What will be the status?",
    options: ["Closed", "Pending", "Pending with SD", "Critical Escalation"],
    correctIndex: 3,
  },
  {
    id: 9,
    text: "Customer called for changing the delivery address post print stage. Select the correct steps involved.",
    options: [
      "Select folder Pre Delivery > Want to change delivery address > Address can't be changed",
      "Select folder Pre Delivery > Want to change delivery address > Address changed successfully",
      "Select folder: Pre Delivery > Want to change delivery address > Address can't be changed > Go to cancellation flow > add all fields > Select Submit",
      'Select folder Pre Delivery > Want to change delivery address > Address can\'t be changed > Disposed the ticket with disposition type "closed"',
    ],
    correctIndex: 3,
  },
  {
    id: 10,
    text: "Where will we find customer RFV statement?",
    options: ["View Details", "Order Details", "Promo Details", "Refund voucher history"],
    correctIndex: 3,
  },
  {
    id: 11,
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
    id: 12,
    text: "Customer's call is a repeat call and this time query is for Y suborder. Kapture Page opened X Suborder page. To handle Y Suborder, how will the Advisor handle the Suborder information?",
    options: [
      "Detach X suborder and Tag Y",
      "Create a Manual ticket, attach the customer again and now Attach Y Suborder in Manual Ticket screen only",
      "Create a Manual ticket, attach the customer again and now Attach Y Suborder from Customer Page",
      "Ask Customer to call again",
    ],
    correctIndex: 0,
  },
  {
    id: 13,
    text: "What TAT will you share if Order is showing OFD?",
    options: ["24 hrs", "Next day", "By 9 PM", "By 9 AM"],
    correctIndex: 2,
  },
  {
    id: 14,
    text: "Customer contacted for Order status; as checked Order is in OFD stage. Select the correct Folder Path.",
    options: [
      "Pre Delivery > Where is my Order > Delay in dispatch",
      "Pre Delivery > Where is my Order > Wants to Know Delivery details",
      "Pre Delivery > Where is my Order > Order is OFD",
      "None of these",
    ],
    correctIndex: 2,
  },
  {
    id: 15,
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

// Fisher-Yates shuffle
function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// GET /toll-gate/1/questions — returns shuffled questions (options also shuffled)
router.get("/toll-gate/1/questions", requireAuth, async (_req, res) => {
  try {
    const shuffledQuestions = shuffle(TOLL_GATE_1_QUESTIONS).map((q, idx) => {
      // Shuffle options and track the new correctIndex
      const indexed = q.options.map((text, i) => ({ text, isCorrect: i === q.correctIndex }));
      const shuffledOptions = shuffle(indexed);
      return {
        seq: idx + 1,
        id: q.id,
        text: q.text,
        options: shuffledOptions.map((o) => o.text),
        // correctIndex is intentionally NOT sent to the client
      };
    });
    res.json({ questions: shuffledQuestions });
  } catch (err) {
    logger.error({ err }, "toll-gate-1 questions error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /toll-gate/1/submit — blind submission, score not returned to advisor
router.post("/toll-gate/1/submit", requireAuth, async (req: AuthRequest, res) => {
  try {
    const employeeId = req.employee!.id;
    const { advisorName, answers } = req.body as {
      advisorName: string;
      answers: { questionId: number; selectedOption: string }[];
    };

    if (!advisorName?.trim() || !Array.isArray(answers) || answers.length === 0) {
      res.status(400).json({ error: "Advisor name and answers are required." });
      return;
    }

    // Score server-side
    let correct = 0;
    const evaluated = answers.map((a) => {
      const q = TOLL_GATE_1_QUESTIONS.find((q) => q.id === a.questionId);
      const isCorrect = q ? q.options[q.correctIndex] === a.selectedOption : false;
      if (isCorrect) correct++;
      return { questionId: a.questionId, selectedOption: a.selectedOption, isCorrect };
    });

    const score = Math.round((correct / TOLL_GATE_1_QUESTIONS.length) * 100);
    const passed = score >= 80;

    // Store in DB as a JSON record using the existing pkt_sessions table structure.
    // The learner only receives an acknowledgement; score and pass/fail stay server-side.
    await ensureTollGateSubmissionsTable();

    await db.execute(
      `INSERT INTO toll_gate_submissions (employee_id, advisor_name, toll_gate, score, correct, total, passed, answers)
       VALUES (${employeeId}, '${advisorName.replace(/'/g, "''")}', '1', ${score}, ${correct}, ${TOLL_GATE_1_QUESTIONS.length}, ${passed}, '${JSON.stringify(evaluated).replace(/'/g, "''")}')`,
    );

    // Success — do NOT reveal score or pass/fail to advisor
    res.json({ ok: true, message: "Your response has been recorded. Your trainer will review your results." });
  } catch (err) {
    logger.error({ err }, "toll-gate-1 submit error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /toll-gate/1/status — learner's own attendance, name, and score
router.get("/toll-gate/1/status", requireAuth, async (req: AuthRequest, res) => {
  try {
    const employeeId = req.employee!.id;
    await ensureTollGateSubmissionsTable();

    const result = await db.execute(
      `SELECT tgs.advisor_name AS submission_name, e.name AS employee_name, tgs.score, tgs.submitted_at
       FROM toll_gate_submissions tgs
       JOIN employees e ON e.id = tgs.employee_id
       WHERE tgs.employee_id = ${employeeId} AND tgs.toll_gate = '1'
       ORDER BY tgs.submitted_at DESC
       LIMIT 1`,
    );
    const latestSubmission = result.rows[0] as {
      submission_name?: string;
      employee_name?: string;
      score?: number | string;
      submitted_at?: string | Date;
    } | undefined;

    res.json({
      hasAttended: Boolean(latestSubmission),
      learnerName: latestSubmission?.submission_name?.trim() || latestSubmission?.employee_name || null,
      score: latestSubmission?.score === undefined ? null : Number(latestSubmission.score),
      submittedAt: latestSubmission?.submitted_at
        ? new Date(latestSubmission.submitted_at).toISOString()
        : null,
    });
  } catch (err) {
    logger.error({ err }, "get toll-gate-1 status error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /toll-gate/1/results — admin only view of all submissions
router.get("/toll-gate/1/results", requireAuth, async (req: AuthRequest, res) => {
  try {
    if (!["admin", "trainer", "manager", "super_admin"].includes(req.employee!.role)) {
      res.status(403).json({ error: "Trainer/Admin access required." });
      return;
    }

    await ensureTollGateSubmissionsTable();

    const rows = await db.execute(
      `SELECT tgs.id, tgs.advisor_name, tgs.score, tgs.correct, tgs.total, tgs.passed, tgs.submitted_at,
              e.employee_id AS cx_id
       FROM toll_gate_submissions tgs
       JOIN employees e ON e.id = tgs.employee_id
       WHERE tgs.toll_gate = '1'
       ORDER BY tgs.submitted_at DESC`,
    );

    res.json({ results: rows.rows });
  } catch (err) {
    logger.error({ err }, "toll-gate-1 results error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
