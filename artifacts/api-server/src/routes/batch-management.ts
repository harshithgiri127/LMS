import { Router } from "express";
import { randomBytes, scryptSync } from "node:crypto";
import { db, employeesTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { requireAuth, requireRole, type AuthRequest } from "../middlewares/auth";
import { logger } from "../lib/logger";
import { sanitizeCategories, setBatchCategories } from "../lib/video-access";

const router = Router();
const ADMIN_ROLES = ["admin", "super_admin"];
const CREATE_ROLES = [...ADMIN_ROLES, "trainer"];
const KEY_LENGTH = 64;

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, KEY_LENGTH).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

// Generates a short, readable random password -- e.g. "Rv3xKp9m" -- easy to type on a phone,
// long enough to be safe for an internal training tool.
function generatePassword(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  let pw = "";
  for (let i = 0; i < 8; i++) pw += chars[Math.floor(Math.random() * chars.length)];
  return pw + "@1";
}

// Turns a name into a readable employee ID base, e.g. "Ravi Kumar" -> "RAVIKUM".
function nameToIdBase(name: string): string {
  const letters = name.toUpperCase().replace(/[^A-Z]/g, "");
  return (letters.slice(0, 7) || "ADVISOR");
}

// POST /admin/batches/create -- { batchName: string, advisorNames: string[] }
// Creates one real, named advisor account per name, all tagged with the same batchName, each
// with a freshly generated password. Returns the full credential list once -- this is the only
// time the plaintext passwords are ever available, since only irreversible hashes are stored.
router.post("/admin/batches/create", requireAuth, requireRole(...CREATE_ROLES), async (req: AuthRequest, res) => {
  try {
    const { batchName, advisorNames, advisors, allowedCategories, quizEnabled } = req.body as {
      batchName?: string;
      advisorNames?: string[];
      // Preferred: each advisor with an optional user ID and password chosen by the trainer.
      advisors?: { name?: string; employeeId?: string; password?: string }[];
      allowedCategories?: string[];
      quizEnabled?: boolean;
    };
    if (!batchName?.trim()) {
      res.status(400).json({ error: "A batch name is required." });
      return;
    }
    const wanted: { name: string; employeeId?: string; password?: string }[] = Array.isArray(advisors) && advisors.length > 0
      ? advisors.map((a) => ({ name: (a.name ?? "").trim(), employeeId: (a.employeeId ?? "").trim().toUpperCase() || undefined, password: (a.password ?? "").trim() || undefined }))
      : (advisorNames ?? []).map((n) => ({ name: n.trim() }));
    const list = wanted.filter((a) => a.name);
    if (list.length === 0) {
      res.status(400).json({ error: "At least one advisor name is required." });
      return;
    }

    // Validate everything first so a typo in row 9 doesn't leave 8 accounts half-created.
    const seen = new Set<string>();
    for (const a of list) {
      if (a.employeeId) {
        if (!/^[A-Z0-9][A-Z0-9._-]{2,29}$/.test(a.employeeId)) {
          res.status(400).json({ error: `User ID "${a.employeeId}" is not valid. Use 3-30 letters, numbers, dot, dash or underscore.` });
          return;
        }
        if (seen.has(a.employeeId)) { res.status(400).json({ error: `User ID "${a.employeeId}" is repeated in this list.` }); return; }
        seen.add(a.employeeId);
        const [taken] = await db.select({ id: employeesTable.id }).from(employeesTable).where(eq(employeesTable.employeeId, a.employeeId)).limit(1);
        if (taken) { res.status(409).json({ error: `User ID "${a.employeeId}" already exists. Pick another one.` }); return; }
      }
      if (a.password && a.password.length < 6) {
        res.status(400).json({ error: `Password for ${a.name} is too short (minimum 6 characters).` });
        return;
      }
    }

    const joiningDate = new Date().toISOString().slice(0, 10);
    const created: { employeeId: string; name: string; password: string }[] = [];

    for (const adv of list) {
      const name = adv.name;
      let employeeId = adv.employeeId ?? "";
      if (!employeeId) {
        const idBase = nameToIdBase(name);
        let attempt = 0;
        // Guarantee uniqueness even if two advisors in this batch share a similar name.
        while (attempt < 50) {
          const suffix = attempt === 0 ? String(Math.floor(10 + Math.random() * 90)) : String(Math.floor(100 + Math.random() * 900));
          employeeId = `CX-${idBase}${suffix}`;
          const [existing] = await db.select({ id: employeesTable.id }).from(employeesTable).where(eq(employeesTable.employeeId, employeeId)).limit(1);
          if (!existing) break;
          attempt += 1;
        }
      }

      const password = adv.password ?? generatePassword();
      const passwordHash = hashPassword(password);

      await db.insert(employeesTable).values({
        employeeId,
        name,
        email: `${employeeId.toLowerCase()}@snapdeal.local`,
        phone: "0000000000",
        joiningDate,
        role: "employee",
        batchName: batchName.trim(),
        passwordHash,
      });
      created.push({ employeeId, name, password });
    }

    // Which video sections this batch can see. Nothing is open unless the trainer picks it here
    // (or later from the batch access panel).
    const categories = sanitizeCategories(allowedCategories);
    // New batches get the per-video quiz switched on unless the trainer turns it off.
    await setBatchCategories(batchName.trim(), categories, quizEnabled !== false);

    logger.info({ batchName, count: created.length, categories }, "Created new advisor batch");
    res.json({ ok: true, batchName: batchName.trim(), credentials: created, allowedCategories: categories });
  } catch (err) {
    logger.error({ err }, "batch create error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /admin/batches -- list distinct existing batch names, for the trainer dashboard's filter.
router.get("/admin/batches", requireAuth, requireRole(...ADMIN_ROLES, "trainer", "manager"), async (_req: AuthRequest, res) => {
  try {
    const rows = await db
      .select({ batchName: employeesTable.batchName, count: sql<number>`count(*)::int` })
      .from(employeesTable)
      .where(eq(employeesTable.role, "employee"))
      .groupBy(employeesTable.batchName);
    const batches = rows
      .filter((r) => r.batchName)
      .map((r) => ({ batchName: r.batchName as string, advisorCount: r.count }))
      .sort((a, b) => a.batchName.localeCompare(b.batchName));
    res.json({ batches });
  } catch (err) {
    logger.error({ err }, "list batches error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
