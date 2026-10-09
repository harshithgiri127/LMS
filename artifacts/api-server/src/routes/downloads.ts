import { Router } from "express";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { db } from "@workspace/db";
import { sql } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../middlewares/auth";
import { getAccessSummary, VIDEO_CATEGORIES } from "../lib/video-access";
import { logger } from "../lib/logger";

const router = Router();
const here = path.dirname(fileURLToPath(import.meta.url));
const MANAGE_ROLES = ["admin", "super_admin", "trainer", "manager"];
const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED_EXT = new Set(["xlsx", "xls", "csv", "pdf", "docx", "doc", "pptx", "ppt", "txt", "png", "jpg", "jpeg", "zip"]);
// "All" = shown in every video section; otherwise one of the section names.
const SECTIONS = ["All", ...VIDEO_CATEGORIES] as string[];

// Files live in the database (not on the container disk) so uploads survive redeploys.
let ready: Promise<void> | null = null;
function ensureSetup(): Promise<void> {
  if (!ready) {
    ready = init().catch((err) => { ready = null; throw err; });
  }
  return ready;
}

async function init() {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS downloadable_files (
      id SERIAL PRIMARY KEY,
      seed_key TEXT UNIQUE,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      section TEXT NOT NULL DEFAULT 'All',
      filename TEXT NOT NULL,
      size_bytes INTEGER NOT NULL DEFAULT 0,
      content BYTEA,
      uploaded_by TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      deleted_at TIMESTAMPTZ
    )
  `);
  // First-time seed: the Win-back scripts workbook shipped with the app. If a trainer deletes it
  // later it stays deleted (the soft-deleted row keeps the seed_key, so it is never re-added).
  const seedFile = [path.join(here, "..", "downloads"), path.join(here, "..", "..", "downloads"), path.join(process.cwd(), "downloads")]
    .map((d) => path.join(d, "Winback_Scripts_Playbook.xlsx"))
    .find((f) => fs.existsSync(f));
  if (seedFile) {
    const data = fs.readFileSync(seedFile);
    await db.execute(sql`
      INSERT INTO downloadable_files (seed_key, title, description, section, filename, size_bytes, content, uploaded_by)
      VALUES ('winback-scripts-playbook', 'Win-back Scripts Playbook',
              'Scripts for Win-back advisors: No Need, objections & rebuttals, escalate or feedback, other scripts and points to remember.',
              'Win-back', 'Winback_Scripts_Playbook.xlsx', ${data.length}, ${data}, 'system')
      ON CONFLICT (seed_key) DO NOTHING
    `);
  }
}

const canManage = (role: string) => MANAGE_ROLES.includes(role);

// GET /downloads?section=Win-back -- what this person may see. Advisors: files for the sections
// their batch has (plus "All"). Trainers/admins: everything.
router.get("/downloads", requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSetup();
    const access = await getAccessSummary(req.employee!.id, req.employee!.role);
    const section = typeof req.query.section === "string" && SECTIONS.includes(req.query.section) && req.query.section !== "All" ? req.query.section : null;
    const rows = await db.execute(sql`
      SELECT id, title, description, section, filename, size_bytes, uploaded_by, created_at
      FROM downloadable_files WHERE deleted_at IS NULL ORDER BY created_at DESC
    `);
    const items = (rows.rows as any[])
      .filter((r) => access.unrestricted || r.section === "All" || access.allowedCategories.includes(r.section))
      .filter((r) => !section || r.section === section || r.section === "All")
      .map((r) => ({
        id: r.id, title: r.title, description: r.description, section: r.section, filename: r.filename,
        sizeKb: Math.max(1, Math.round(r.size_bytes / 1024)), uploadedBy: r.uploaded_by, createdAt: r.created_at,
        type: (r.filename.split(".").pop() ?? "").toUpperCase(),
      }));
    res.setHeader("Cache-Control", "no-store");
    res.json({ items, canManage: canManage(req.employee!.role), sections: SECTIONS });
  } catch (err) {
    logger.error({ err }, "downloads list error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/downloads/:id/file", requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSetup();
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) { res.status(400).json({ error: "Bad file id." }); return; }
    const rows = await db.execute(sql`SELECT section, filename, content FROM downloadable_files WHERE id = ${id} AND deleted_at IS NULL`);
    const row = rows.rows[0] as { section: string; filename: string; content: Buffer | null } | undefined;
    if (!row || !row.content) { res.status(404).json({ error: "File not found." }); return; }
    const access = await getAccessSummary(req.employee!.id, req.employee!.role);
    if (!(access.unrestricted || row.section === "All" || access.allowedCategories.includes(row.section))) {
      res.status(403).json({ error: "This file is not shared with your batch." });
      return;
    }
    logger.info({ by: req.employee!.employeeId, file: row.filename }, "Download");
    res.setHeader("Content-Type", "application/octet-stream");
    res.setHeader("Content-Disposition", `attachment; filename*=UTF-8''${encodeURIComponent(row.filename)}`);
    res.send(row.content);
  } catch (err) {
    logger.error({ err }, "download file error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /downloads?title=&description=&section=&filename=  (body = the raw file bytes)
router.post("/downloads", requireAuth, express.raw({ type: () => true, limit: MAX_BYTES + 1024 }), async (req: AuthRequest, res) => {
  try {
    if (!canManage(req.employee!.role)) { res.status(403).json({ error: "Only trainers can add files." }); return; }
    await ensureSetup();
    const q = req.query as Record<string, string | undefined>;
    const filename = (q.filename ?? "").replace(/[\\/]/g, "_").trim();
    const title = (q.title ?? "").trim() || filename;
    const description = (q.description ?? "").trim().slice(0, 400);
    const section = SECTIONS.includes(q.section ?? "") ? (q.section as string) : "All";
    const ext = filename.split(".").pop()?.toLowerCase() ?? "";
    if (!filename || !ALLOWED_EXT.has(ext)) { res.status(400).json({ error: `File type not allowed. Use: ${[...ALLOWED_EXT].join(", ")}.` }); return; }
    const body = req.body as Buffer;
    if (!Buffer.isBuffer(body) || body.length === 0) { res.status(400).json({ error: "The file is empty." }); return; }
    if (body.length > MAX_BYTES) { res.status(413).json({ error: "File is too large (max 10 MB)." }); return; }
    const rows = await db.execute(sql`
      INSERT INTO downloadable_files (title, description, section, filename, size_bytes, content, uploaded_by)
      VALUES (${title}, ${description}, ${section}, ${filename}, ${body.length}, ${body}, ${req.employee!.employeeId})
      RETURNING id
    `);
    logger.info({ by: req.employee!.employeeId, filename, section }, "Download file added");
    res.json({ ok: true, id: (rows.rows[0] as { id: number }).id });
  } catch (err) {
    logger.error({ err }, "download add error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/downloads/:id", requireAuth, async (req: AuthRequest, res) => {
  try {
    if (!canManage(req.employee!.role)) { res.status(403).json({ error: "Only trainers can delete files." }); return; }
    await ensureSetup();
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) { res.status(400).json({ error: "Bad file id." }); return; }
    // Soft delete: content is dropped, the row stays so a deleted seed file is never re-added.
    await db.execute(sql`UPDATE downloadable_files SET deleted_at = NOW(), content = NULL WHERE id = ${id} AND deleted_at IS NULL`);
    logger.info({ by: req.employee!.employeeId, id }, "Download file deleted");
    res.json({ ok: true });
  } catch (err) {
    logger.error({ err }, "download delete error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
