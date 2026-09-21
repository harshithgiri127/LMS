import { Router } from "express";
import { and, asc, eq } from "drizzle-orm";
import { db, coursesTable, departmentsTable, employeesTable, lessonProgressTable, lessonsTable, modulesTable } from "@workspace/db";
import { requireAuth, requireRole, type AuthRequest } from "../middlewares/auth";

const router = Router();
const REVIEWER_ROLES = ["trainer", "manager", "admin", "super_admin"];

type TrainingStatus = "not_started" | "in_progress" | "completed" | "needs_revision";

// The real ED video list lives as a hardcoded array in VideosPage.tsx (MOCK_VIDEOS_BASE), not
// in the lessonsTable/coursesTable system, which is currently empty/unused for this content.
// This is the best available approximation of "total watchable videos" until that's unified;
// keep this in sync with the actual video count if it changes materially.
const APPROX_TOTAL_VIDEOS = 24;

export type AdvisorSummary = {
  id: number;
  employeeId: string;
  name: string;
  batchName: string | null;
  departmentName: string | null;
  trainingStatus: TrainingStatus;
  videoProgress: {
    completed: number;
    total: number;
    percent: number;
    latestLesson: string | null;
    updatedAt: Date | null;
  };
  pkt: {
    attempts: number;
    latestScore: number | null;
    latestPassed: boolean | null;
    latestAt: Date | null;
  };
  voiceCoach: {
    attempts: number;
    latestScorePercent: number | null;
    latestAt: Date | null;
    knowledgeGaps: string[];
  };
};

type TollGateAttemptRow = {
  id: number;
  employee_id: number;
  toll_gate: string;
  score: number | string;
  correct: number;
  total: number;
  passed: boolean;
  submitted_at: Date;
  answers: unknown;
};

type VoiceAttemptRow = {
  id: number;
  employee_id: number;
  scenario_title: string;
  score: number | string;
  total_steps: number;
  step_results: unknown;
  completed_at: Date;
};

type VideoProgressRow = {
  employee_id: number;
  video_id: number;
  video_title: string | null;
  category: string | null;
  completed_at: Date;
};

export type Reviewer = NonNullable<AuthRequest["employee"]>;

function toDate(value: unknown): Date | null {
  const date = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(date.getTime()) ? null : date;
}

function parseJson(value: unknown): unknown {
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

function knowledgeGaps(stepResults: unknown): string[] {
  const parsed = parseJson(stepResults);
  if (!Array.isArray(parsed)) return [];

  const gaps = new Set<string>();
  for (const step of parsed) {
    if (!step || typeof step !== "object") continue;
    const missing = (step as { missing?: unknown }).missing;
    if (!Array.isArray(missing)) continue;
    for (const item of missing) {
      if (typeof item === "string" && item.trim()) gaps.add(item.trim());
    }
  }
  return [...gaps].slice(0, 4);
}

async function ensureAnalyticsTables(): Promise<void> {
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
  // Real video-watching completions, reported by VideosPage.tsx as advisors actually finish
  // videos. This replaces the unused lessonsTable/lessonProgressTable system for this purpose.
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
}

function determineStatus({
  completedVideos,
  pkt,
  voiceCoach,
}: Pick<AdvisorSummary, "pkt" | "voiceCoach"> & { completedVideos: number }): TrainingStatus {
  const hasActivity = completedVideos > 0 || pkt.attempts > 0 || voiceCoach.attempts > 0;
  if (!hasActivity) return "not_started";
  if (pkt.latestPassed === false || (voiceCoach.latestScorePercent !== null && voiceCoach.latestScorePercent < 60)) {
    return "needs_revision";
  }
  // "Completed" requires real evidence of both video engagement and a passed PKT attempt --
  // not an exact match against a fixed lesson count, since that system isn't what's actually
  // used for ED video content.
  if (completedVideos >= APPROX_TOTAL_VIDEOS && pkt.latestPassed === true) return "completed";
  return "in_progress";
}

type DashboardSummary = {
  totalAdvisors: number;
  notStarted: number;
  inProgress: number;
  completed: number;
  needsRevision: number;
};

function advisorScope(reviewer: Reviewer) {
  const advisorRole = eq(employeesTable.role, "employee");
  if (reviewer.role === "trainer") {
    return and(advisorRole, eq(employeesTable.trainerId, reviewer.id));
  }
  if (reviewer.role === "manager") {
    return reviewer.departmentId === null
      ? and(advisorRole, eq(employeesTable.id, -1))
      : and(advisorRole, eq(employeesTable.departmentId, reviewer.departmentId));
  }
  return advisorRole;
}

export async function getTeamOverview(reviewer: Reviewer): Promise<{ summary: DashboardSummary; advisors: AdvisorSummary[] }> {
  await ensureAnalyticsTables();

  const [advisors, tollGateResult, voiceResult, videoProgressResult] = await Promise.all([
    db
      .select({
        id: employeesTable.id,
        employeeId: employeesTable.employeeId,
        name: employeesTable.name,
        batchName: employeesTable.batchName,
        departmentName: departmentsTable.name,
      })
      .from(employeesTable)
      .leftJoin(departmentsTable, eq(employeesTable.departmentId, departmentsTable.id))
      .where(advisorScope(reviewer))
      .orderBy(asc(employeesTable.name)),
    // No toll_gate filter -- every Toll Gate (CMN 1/2/3, ED, Win-back) counts, not just gate 1.
    db.execute(`
      SELECT id, employee_id, toll_gate, score, correct, total, passed, submitted_at, answers
      FROM toll_gate_submissions
      ORDER BY submitted_at DESC
    `),
    db.execute(`
      SELECT id, employee_id, scenario_title, score, total_steps, step_results, completed_at
      FROM voice_practice_attempts
      ORDER BY completed_at DESC
    `),
    db.execute(`
      SELECT employee_id, video_id, video_title, category, completed_at
      FROM video_progress
      ORDER BY completed_at DESC
    `),
  ]);

  const videosByAdvisor = new Map<number, VideoProgressRow[]>();
  for (const row of videoProgressResult.rows as VideoProgressRow[]) {
    const current = videosByAdvisor.get(row.employee_id) ?? [];
    current.push(row);
    videosByAdvisor.set(row.employee_id, current);
  }

  const pktByAdvisor = new Map<number, TollGateAttemptRow[]>();
  for (const row of tollGateResult.rows as TollGateAttemptRow[]) {
    const current = pktByAdvisor.get(row.employee_id) ?? [];
    current.push(row);
    pktByAdvisor.set(row.employee_id, current);
  }

  const voiceByAdvisor = new Map<number, VoiceAttemptRow[]>();
  for (const row of voiceResult.rows as VoiceAttemptRow[]) {
    const current = voiceByAdvisor.get(row.employee_id) ?? [];
    current.push(row);
    voiceByAdvisor.set(row.employee_id, current);
  }

  const advisorSummaries = advisors.map<AdvisorSummary>((advisor) => {
    const videoRows = videosByAdvisor.get(advisor.id) ?? [];
    const completedVideos = videoRows.length;
    const latestVideo = videoRows[0]; // already sorted DESC by completed_at
    const pktAttempts = pktByAdvisor.get(advisor.id) ?? [];
    const latestPkt = pktAttempts[0]; // already sorted DESC by submitted_at across all Toll Gates
    const voiceAttempts = voiceByAdvisor.get(advisor.id) ?? [];
    const latestVoice = voiceAttempts[0];
    const voiceScorePercent = latestVoice?.total_steps
      ? Math.round((Number(latestVoice.score) / latestVoice.total_steps) * 100)
      : null;
    const pkt = {
      attempts: pktAttempts.length,
      latestScore: latestPkt ? Number(latestPkt.score) : null,
      latestPassed: latestPkt?.passed ?? null,
      latestAt: latestPkt ? toDate(latestPkt.submitted_at) : null,
    };
    const voiceCoach = {
      attempts: voiceAttempts.length,
      latestScorePercent: voiceScorePercent,
      latestAt: latestVoice ? toDate(latestVoice.completed_at) : null,
      knowledgeGaps: latestVoice ? knowledgeGaps(latestVoice.step_results) : [],
    };

    return {
      id: advisor.id,
      employeeId: advisor.employeeId,
      name: advisor.name,
      batchName: advisor.batchName,
      departmentName: advisor.departmentName ?? null,
      trainingStatus: determineStatus({ completedVideos, pkt, voiceCoach }),
      videoProgress: {
        completed: completedVideos,
        total: APPROX_TOTAL_VIDEOS,
        percent: Math.min(100, Math.round((completedVideos / APPROX_TOTAL_VIDEOS) * 100)),
        latestLesson: latestVideo?.video_title ?? null,
        updatedAt: latestVideo ? toDate(latestVideo.completed_at) : null,
      },
      pkt,
      voiceCoach,
    };
  });

  const summary: DashboardSummary = {
    totalAdvisors: advisorSummaries.length,
    notStarted: 0,
    inProgress: 0,
    completed: 0,
    needsRevision: 0,
  };
  for (const advisor of advisorSummaries) {
    if (advisor.trainingStatus === "not_started") summary.notStarted += 1;
    if (advisor.trainingStatus === "in_progress") summary.inProgress += 1;
    if (advisor.trainingStatus === "completed") summary.completed += 1;
    if (advisor.trainingStatus === "needs_revision") summary.needsRevision += 1;
  }

  return { summary, advisors: advisorSummaries };
}

router.get(
  "/trainer-dashboard/overview",
  requireAuth,
  requireRole(...REVIEWER_ROLES),
  async (_req: AuthRequest, res): Promise<void> => {
    try {
      res.json(await getTeamOverview(_req.employee!));
    } catch (err) {
      _req.log.error({ err }, "trainer dashboard overview error");
      res.status(500).json({ error: "Unable to load trainer dashboard." });
    }
  },
);

export async function getAdvisorJourney(reviewer: Reviewer, advisorId: number) {
  const { advisors } = await getTeamOverview(reviewer);
  const advisor = advisors.find((item) => item.id === advisorId);
  if (!advisor) return null;

  const [videoRows, pktResult, voiceResult] = await Promise.all([
    db.execute(`
      SELECT video_id, video_title, category, completed_at
      FROM video_progress
      WHERE employee_id = ${advisorId}
      ORDER BY completed_at DESC
    `),
    // No toll_gate filter here either -- every Toll Gate this advisor has attempted shows up.
    db.execute(`
      SELECT id, toll_gate, score, correct, total, passed, submitted_at, answers
      FROM toll_gate_submissions
      WHERE employee_id = ${advisorId}
      ORDER BY submitted_at DESC
    `),
    db.execute(`
      SELECT id, scenario_title, score, total_steps, step_results, completed_at
      FROM voice_practice_attempts
      WHERE employee_id = ${advisorId}
      ORDER BY completed_at DESC
    `),
  ]);

  const advisorVideos = (videoRows.rows as any[]).map((v) => ({
    videoId: v.video_id,
    title: v.video_title,
    category: v.category,
    completedAt: toDate(v.completed_at),
  }));

  const pktAttempts = (pktResult.rows as any[]).map((attempt) => ({
    id: attempt.id,
    tollGate: attempt.toll_gate,
    score: Number(attempt.score),
    correct: Number(attempt.correct),
    total: Number(attempt.total),
    passed: attempt.passed,
    submittedAt: attempt.submitted_at,
    answers: parseJson(attempt.answers),
  }));
  const voiceAttempts = (voiceResult.rows as Omit<VoiceAttemptRow, "employee_id">[]).map((attempt) => ({
    id: attempt.id,
    scenarioTitle: attempt.scenario_title,
    score: Number(attempt.score),
    totalSteps: Number(attempt.total_steps),
    completedAt: attempt.completed_at,
    stepResults: parseJson(attempt.step_results),
  }));

  return { advisor, videos: advisorVideos, pktAttempts, voiceAttempts };
}

router.get(
  "/trainer-dashboard/advisors/:advisorId",
  requireAuth,
  requireRole(...REVIEWER_ROLES),
  async (req: AuthRequest, res): Promise<void> => {
    try {
      const advisorId = Number(req.params.advisorId);
      if (!Number.isInteger(advisorId) || advisorId <= 0) {
        res.status(400).json({ error: "Invalid advisor ID." });
        return;
      }
      const journey = await getAdvisorJourney(req.employee!, advisorId);
      if (!journey) {
        res.status(404).json({ error: "Advisor not found." });
        return;
      }
      res.json(journey);
    } catch (err) {
      req.log.error({ err }, "trainer dashboard advisor journey error");
      res.status(500).json({ error: "Unable to load advisor learning journey." });
    }
  },
);

export default router;
