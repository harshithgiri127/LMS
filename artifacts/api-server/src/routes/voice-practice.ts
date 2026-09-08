import { Router } from "express";
import { sql } from "drizzle-orm";
import { db } from "@workspace/db";
import { requireAuth, type AuthRequest } from "../middlewares/auth";
import { VOICE_SCENARIOS, evaluateAnswer } from "../../../lms/src/lib/voiceTraining";

const router = Router();
const TRAINER_ROLES = new Set(["trainer", "manager", "admin", "super_admin"]);

type StepResult = {
  stepId: string;
  question: string;
  transcript: string;
  verdict: "correct" | "partial" | "incorrect" | "irrelevant";
  points: number;
  covered: string[];
  missing: string[];
  correction: string | null;
  expectedAnswer: string;
  coachTip: string | null;
};

async function ensureVoicePracticeTable(): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS voice_practice_attempts (
      id SERIAL PRIMARY KEY,
      employee_id INTEGER NOT NULL REFERENCES employees(id),
      scenario_id TEXT NOT NULL,
      scenario_title TEXT NOT NULL,
      score DOUBLE PRECISION NOT NULL,
      total_steps INTEGER NOT NULL,
      step_results JSONB NOT NULL,
      completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

function asTrimmedString(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed && trimmed.length <= maxLength ? trimmed : null;
}

function parseSubmittedAnswers(value: unknown): { stepId: string; transcript: string }[] | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > 50) return null;

  const answers: { stepId: string; transcript: string }[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") return null;
    const record = item as Record<string, unknown>;
    const stepId = asTrimmedString(record.stepId, 100);
    const transcript = typeof record.transcript === "string" && record.transcript.length <= 4000
      ? record.transcript.trim()
      : null;
    if (!stepId || transcript === null) return null;
    answers.push({ stepId, transcript });
  }

  return answers;
}

function serializeAttempt(row: Record<string, unknown>) {
  return {
    id: row.id,
    advisor: {
      id: row.employee_id,
      employeeId: row.advisor_employee_id,
      name: row.advisor_name,
    },
    scenarioId: row.scenario_id,
    scenarioTitle: row.scenario_title,
    score: Number(row.score),
    totalSteps: Number(row.total_steps),
    stepResults: row.step_results,
    completedAt: row.completed_at,
  };
}

// POST /voice-practice/attempts — save a completed Voice Coach scenario for the signed-in advisor.
router.post("/voice-practice/attempts", requireAuth, async (req: AuthRequest, res) => {
  try {
    const body = req.body as Record<string, unknown> | undefined;
    const scenarioId = asTrimmedString(body?.scenarioId, 100);
    const submittedAnswers = parseSubmittedAnswers(body?.answers);
    const scenario = scenarioId ? VOICE_SCENARIOS.find((item) => item.id === scenarioId) : null;

    if (!scenario || !submittedAnswers || submittedAnswers.length !== scenario.steps.length) {
      res.status(400).json({ error: "Please provide a completed Voice Coach attempt." });
      return;
    }
    const answersByStep = new Map(submittedAnswers.map((answer) => [answer.stepId, answer]));
    if (
      answersByStep.size !== scenario.steps.length ||
      scenario.steps.some((step) => !answersByStep.has(step.id))
    ) {
      res.status(400).json({ error: "Answers do not match this Voice Coach scenario." });
      return;
    }
    const stepResults: StepResult[] = scenario.steps.map((step) => {
      const transcript = answersByStep.get(step.id)!.transcript;
      const evaluation = evaluateAnswer(transcript, step);
      return {
        stepId: step.id,
        question: step.question,
        transcript,
        verdict: evaluation.verdict,
        points: evaluation.points,
        covered: evaluation.covered,
        missing: evaluation.missing,
        correction: evaluation.correction,
        expectedAnswer: evaluation.expectedAnswer,
        coachTip: evaluation.coachTip,
      };
    });
    const score = stepResults.reduce((sum, step) => sum + step.points, 0);

    await ensureVoicePracticeTable();
    const result = await db.execute(sql`
      INSERT INTO voice_practice_attempts (
        employee_id, scenario_id, scenario_title, score, total_steps, step_results
      )
      VALUES (
        ${req.employee!.id}, ${scenario.id}, ${scenario.title}, ${score}, ${scenario.steps.length},
        ${JSON.stringify(stepResults)}::jsonb
      )
      RETURNING id, completed_at
    `);
    const attempt = result.rows[0] as { id: number; completed_at: Date };

    res.status(201).json({ ok: true, attempt: { id: attempt.id, completedAt: attempt.completed_at } });
  } catch (err) {
    req.log.error({ err }, "voice-practice attempt save error");
    res.status(500).json({ error: "Unable to save this practice attempt." });
  }
});

// GET /voice-practice/my — advisors can review their own completed attempts.
router.get("/voice-practice/my", requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureVoicePracticeTable();
    const rows = await db.execute(sql`
      SELECT vpa.id, vpa.employee_id, e.employee_id AS advisor_employee_id, e.name AS advisor_name,
             vpa.scenario_id, vpa.scenario_title, vpa.score, vpa.total_steps,
             vpa.step_results, vpa.completed_at
      FROM voice_practice_attempts vpa
      JOIN employees e ON e.id = vpa.employee_id
      WHERE vpa.employee_id = ${req.employee!.id}
      ORDER BY vpa.completed_at DESC
    `);

    res.json({ results: rows.rows.map((row) => serializeAttempt(row as Record<string, unknown>)) });
  } catch (err) {
    req.log.error({ err }, "voice-practice history error");
    res.status(500).json({ error: "Unable to load practice history." });
  }
});

// GET /voice-practice/results — trainer/admin view across advisors.
router.get("/voice-practice/results", requireAuth, async (req: AuthRequest, res) => {
  try {
    if (!TRAINER_ROLES.has(req.employee!.role)) {
      res.status(403).json({ error: "Trainer or admin access required." });
      return;
    }

    await ensureVoicePracticeTable();
    const rows = await db.execute(sql`
      SELECT vpa.id, vpa.employee_id, e.employee_id AS advisor_employee_id, e.name AS advisor_name,
             vpa.scenario_id, vpa.scenario_title, vpa.score, vpa.total_steps,
             vpa.step_results, vpa.completed_at
      FROM voice_practice_attempts vpa
      JOIN employees e ON e.id = vpa.employee_id
      ORDER BY e.name ASC, vpa.completed_at DESC
    `);

    res.json({ results: rows.rows.map((row) => serializeAttempt(row as Record<string, unknown>)) });
  } catch (err) {
    req.log.error({ err }, "voice-practice trainer results error");
    res.status(500).json({ error: "Unable to load practice results." });
  }
});

export default router;