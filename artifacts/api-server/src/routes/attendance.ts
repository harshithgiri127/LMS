import { Router } from "express";
import { db } from "@workspace/db";
import { attendanceTable, employeesTable } from "@workspace/db";
import { eq, desc, and, gte, sql } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../middlewares/auth";
import { logger } from "../lib/logger";

const router = Router();

// Formats a Date as a local YYYY-MM-DD string WITHOUT going through UTC conversion. Using
// `.toISOString()` after zeroing local hours is a classic bug for any timezone ahead of UTC
// (like IST, UTC+5:30): local midnight becomes 6:30pm the *previous* UTC day, silently shifting
// every computed date back by one -- which is exactly what was causing the streak to read 0
// even when consecutive days were genuinely checked in. This helper stays in local time throughout.
function toLocalDateStr(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

// Record today's attendance and return streak + batch info
router.post("/attendance/checkin", requireAuth, async (req: AuthRequest, res) => {
  try {
    const employeeId = req.employee!.id;
    const today = toLocalDateStr(new Date());

    await db
      .insert(attendanceTable)
      .values({ employeeId, date: today })
      .onConflictDoNothing();

    res.json({ ok: true, date: today });
  } catch (err) {
    logger.error({ err }, "attendance checkin error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/attendance/streak", requireAuth, async (req: AuthRequest, res) => {
  try {
    const employeeId = req.employee!.id;

    const records = await db
      .select({ date: attendanceTable.date })
      .from(attendanceTable)
      .where(eq(attendanceTable.employeeId, employeeId))
      .orderBy(desc(attendanceTable.date))
      .limit(90);

    const dates = records.map((r) => r.date).sort((a, b) => (a < b ? 1 : -1));

    // Calculate current streak (consecutive days ending today or yesterday)
    let streak = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 0; i < dates.length; i++) {
      const expected = new Date(today);
      expected.setDate(today.getDate() - i);
      const expectedStr = toLocalDateStr(expected);
      if (dates[i] === expectedStr) {
        streak++;
      } else {
        break;
      }
    }

    // Build last-7-days view
    const lastSeven: { date: string; label: string; present: boolean }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dStr = toLocalDateStr(d);
      lastSeven.push({
        date: dStr,
        label: ["S", "M", "T", "W", "T", "F", "S"][d.getDay()],
        present: dates.includes(dStr),
      });
    }

    res.json({ currentStreak: streak, lastSeven });
  } catch (err) {
    logger.error({ err }, "streak error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/attendance/batch", requireAuth, async (req: AuthRequest, res) => {
  try {
    const employeeId = req.employee!.id;

    // Use joining date as batch start, or last 30 days
    const [emp] = await db
      .select({ joiningDate: employeesTable.joiningDate, batchName: employeesTable.batchName })
      .from(employeesTable)
      .where(eq(employeesTable.id, employeeId))
      .limit(1);

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const batchStart = emp?.joiningDate ? new Date(emp.joiningDate) : new Date(today.getTime() - 29 * 86400000);
    batchStart.setHours(0, 0, 0, 0);

    // Count ALL calendar days between batchStart and today -- must match how daysPresent is
    // counted below (every check-in, weekends included), or the percentage can exceed 100%
    // whenever an advisor checks in on a weekend.
    const totalDays = Math.max(1, Math.round((today.getTime() - batchStart.getTime()) / 86400000) + 1);

    const batchStartStr = toLocalDateStr(batchStart);
    const [result] = await db
      .select({ count: sql<number>`count(*)` })
      .from(attendanceTable)
      .where(
        and(
          eq(attendanceTable.employeeId, employeeId),
          gte(attendanceTable.date, batchStartStr),
        ),
      );

    const daysPresent = Number(result?.count ?? 0);
    // Defensive cap -- percentage should never exceed 100 regardless of edge cases.
    const percentage = totalDays > 0 ? Math.min(100, Math.round((daysPresent / totalDays) * 100)) : 0;

    res.json({
      percentage,
      daysPresent,
      totalDays,
      batchName: emp?.batchName ?? "CX Batch",
    });
  } catch (err) {
    logger.error({ err }, "batch attendance error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
