import { Router } from "express";
import { db } from "@workspace/db";
import { attendanceTable, employeesTable } from "@workspace/db";
import { eq, desc, and, gte, sql } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../middlewares/auth";
import { logger } from "../lib/logger";

const router = Router();

// Record today's attendance and return streak + batch info
router.post("/attendance/checkin", requireAuth, async (req: AuthRequest, res) => {
  try {
    const employeeId = req.employee!.id;
    const today = new Date().toISOString().split("T")[0];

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
      const expectedStr = expected.toISOString().split("T")[0];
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
      const dStr = d.toISOString().split("T")[0];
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

    // Count business days between batchStart and today
    let totalDays = 0;
    let d = new Date(batchStart);
    while (d <= today) {
      const dow = d.getDay();
      if (dow !== 0 && dow !== 6) totalDays++;
      d.setDate(d.getDate() + 1);
    }

    const batchStartStr = batchStart.toISOString().split("T")[0];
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
    const percentage = totalDays > 0 ? Math.round((daysPresent / totalDays) * 100) : 0;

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
