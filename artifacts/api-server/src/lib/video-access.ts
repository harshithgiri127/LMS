import { db, employeesTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { VIDEO_CATALOG, type CatalogVideo } from "./video-catalog";

// The sections shown as tabs on the Videos page ("All" is just the overview, not a section).
export const VIDEO_CATEGORIES = ["Pre-Order", "Pre-Delivery", "Post-Delivery", "ED", "Win-back"] as const;

// Advisors that were created without a batch name (the original CX-ADV001..100 accounts and demo
// logins) are grouped under this label so a trainer can still control their access.
export const NO_BATCH = "(no batch)";

// Trainers / admins see every video, always unlocked. Only advisors are restricted.
const FULL_ACCESS_ROLES = ["admin", "super_admin", "trainer", "manager"];
export function hasFullVideoAccess(role: string): boolean {
  return FULL_ACCESS_ROLES.includes(role);
}

export function sanitizeCategories(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  return VIDEO_CATEGORIES.filter((c) => input.includes(c));
}

let ready: Promise<void> | null = null;
export function ensureVideoAccessSetup(): Promise<void> {
  if (!ready) {
    ready = init().catch((err) => {
      ready = null;
      throw err;
    });
  }
  return ready;
}

async function init() {
  // Same definition as video-progress.ts -- needed here because unlock checks read it.
  await db.execute(sql`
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

  const existing = await db.execute(sql`SELECT to_regclass('batch_video_access') AS t`);
  const isFirstRun = !(existing.rows[0] as { t: string | null } | undefined)?.t;

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS batch_video_access (
      batch_name TEXT PRIMARY KEY,
      allowed_categories TEXT NOT NULL DEFAULT '',
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  // "Video quiz" switch per batch. Existing batches stay OFF (no change for people already
  // training); batches created from now on are switched ON by default.
  await db.execute(sql`ALTER TABLE batch_video_access ADD COLUMN IF NOT EXISTS quiz_enabled BOOLEAN NOT NULL DEFAULT FALSE`);

  if (isFirstRun) {
    // One-time migration: every batch that already exists keeps seeing everything it could see
    // before this feature, so current trainees are not locked out on the day it is deployed.
    // Trainers can then narrow each batch's sections from the dashboard. New batches start empty.
    const all = VIDEO_CATEGORIES.join(",");
    await db.execute(sql`
      INSERT INTO batch_video_access (batch_name, allowed_categories)
      SELECT DISTINCT COALESCE(batch_name, ${NO_BATCH}), ${all}
      FROM employees WHERE role = 'employee'
      ON CONFLICT (batch_name) DO NOTHING
    `);
    await db.execute(sql`
      INSERT INTO batch_video_access (batch_name, allowed_categories)
      VALUES (${NO_BATCH}, ${all})
      ON CONFLICT (batch_name) DO NOTHING
    `);
  }
}

export async function getBatchCategories(batchName: string | null): Promise<string[]> {
  await ensureVideoAccessSetup();
  const key = batchName?.trim() || NO_BATCH;
  const rows = await db.execute(sql`SELECT allowed_categories FROM batch_video_access WHERE batch_name = ${key}`);
  const raw = (rows.rows[0] as { allowed_categories: string } | undefined)?.allowed_categories ?? "";
  return sanitizeCategories(raw.split(",").filter(Boolean));
}

export async function getBatchQuizEnabled(batchName: string | null): Promise<boolean> {
  await ensureVideoAccessSetup();
  const key = batchName?.trim() || NO_BATCH;
  const rows = await db.execute(sql`SELECT quiz_enabled FROM batch_video_access WHERE batch_name = ${key}`);
  return (rows.rows[0] as { quiz_enabled: boolean } | undefined)?.quiz_enabled === true;
}

// quizEnabled: true/false sets the batch's "video quiz" switch; undefined leaves it as it is
// (a brand-new batch row starts OFF unless told otherwise).
export async function setBatchCategories(batchName: string, categories: string[], quizEnabled?: boolean): Promise<void> {
  await ensureVideoAccessSetup();
  const key = batchName.trim() || NO_BATCH;
  const value = sanitizeCategories(categories).join(",");
  const quiz = quizEnabled === true;
  if (quizEnabled === undefined) {
    await db.execute(sql`
      INSERT INTO batch_video_access (batch_name, allowed_categories, updated_at)
      VALUES (${key}, ${value}, NOW())
      ON CONFLICT (batch_name) DO UPDATE SET allowed_categories = ${value}, updated_at = NOW()
    `);
    return;
  }
  await db.execute(sql`
    INSERT INTO batch_video_access (batch_name, allowed_categories, quiz_enabled, updated_at)
    VALUES (${key}, ${value}, ${quiz}, NOW())
    ON CONFLICT (batch_name) DO UPDATE SET allowed_categories = ${value}, quiz_enabled = ${quiz}, updated_at = NOW()
  `);
}

export async function getCompletedVideoIds(employeeDbId: number): Promise<Set<number>> {
  await ensureVideoAccessSetup();
  const rows = await db.execute(sql`SELECT video_id FROM video_progress WHERE employee_id = ${employeeDbId}`);
  return new Set((rows.rows as { video_id: number }[]).map((r) => r.video_id));
}

async function getBatchName(employeeDbId: number): Promise<string | null> {
  const [row] = await db
    .select({ batchName: employeesTable.batchName })
    .from(employeesTable)
    .where(eq(employeesTable.id, employeeDbId))
    .limit(1);
  return row?.batchName ?? null;
}

// The videos that actually unlock in order for a section: the catalog order, minus anything still
// marked "coming soon" (no file uploaded yet) so a missing video can never block the ones after it.
export function chainFor(category: string): CatalogVideo[] {
  return VIDEO_CATALOG.filter((v) => v.category === category && !v.comingSoon);
}

export function findCatalogVideoById(id: number): CatalogVideo | undefined {
  return VIDEO_CATALOG.find((v) => v.id === id);
}

export function findCatalogVideoByKey(key: string, prefix: string): CatalogVideo | undefined {
  const relative = prefix && key.startsWith(prefix) ? key.slice(prefix.length) : key;
  return VIDEO_CATALOG.find((v) => v.key === relative);
}

export type AccessSummary = {
  unrestricted: boolean;
  allowedCategories: string[];
  completedVideoIds: number[];
  quizEnabled: boolean; // show the per-video quiz after Win-back videos (new batches)
};

export async function getAccessSummary(employeeDbId: number, role: string): Promise<AccessSummary> {
  await ensureVideoAccessSetup();
  const completed = [...(await getCompletedVideoIds(employeeDbId))];
  if (hasFullVideoAccess(role)) {
    return { unrestricted: true, allowedCategories: [...VIDEO_CATEGORIES], completedVideoIds: completed, quizEnabled: false };
  }
  const batchName = await getBatchName(employeeDbId);
  return {
    unrestricted: false,
    allowedCategories: await getBatchCategories(batchName),
    completedVideoIds: completed,
    quizEnabled: await getBatchQuizEnabled(batchName),
  };
}

export type GateResult = { ok: true } | { ok: false; status: number; error: string };

// Decides whether an advisor may play / complete a given catalog video: their batch must have the
// section, and the video before it in that section must already be completed.
export async function checkVideoGate(employeeDbId: number, role: string, video: CatalogVideo): Promise<GateResult> {
  if (hasFullVideoAccess(role)) return { ok: true };
  if (video.category === "all") return { ok: true }; // legacy placeholder entries, never shown as cards

  if (video.comingSoon) {
    return { ok: false, status: 403, error: "This video is not available yet." };
  }

  const summary = await getAccessSummary(employeeDbId, role);
  if (!summary.allowedCategories.includes(video.category)) {
    return { ok: false, status: 403, error: "This section has not been assigned to your batch." };
  }

  const completed = new Set(summary.completedVideoIds);
  if (completed.has(video.id)) return { ok: true }; // already finished videos can be rewatched

  const chain = chainFor(video.category);
  const index = chain.findIndex((v) => v.id === video.id);
  if (index <= 0) return { ok: true };
  if (!completed.has(chain[index - 1].id)) {
    return { ok: false, status: 403, error: "Complete the previous video first to unlock this one." };
  }
  return { ok: true };
}
