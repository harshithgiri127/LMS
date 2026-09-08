import { Router } from "express";
import { db } from "@workspace/db";
import { assessmentsTable, modulesTable, assessmentAttemptsTable } from "@workspace/db";
import { eq, count } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../middlewares/auth";
import { logger } from "../lib/logger";

const router = Router();

router.get("/assessments/my", requireAuth, async (req: AuthRequest, res) => {
  try {
    const employeeId = req.employee!.id;

    const assessments = await db
      .select({
        id: assessmentsTable.id,
        moduleId: assessmentsTable.moduleId,
        moduleTitle: modulesTable.title,
        title: assessmentsTable.title,
        totalQuestions: assessmentsTable.totalQuestions,
        passMark: assessmentsTable.passMark,
        durationMins: assessmentsTable.durationMins,
      })
      .from(assessmentsTable)
      .innerJoin(modulesTable, eq(assessmentsTable.moduleId, modulesTable.id));

    const attempts = await db
      .select()
      .from(assessmentAttemptsTable)
      .where(eq(assessmentAttemptsTable.employeeId, employeeId));

    res.json(assessments.map(a => {
      const myAttempts = attempts.filter(att => att.assessmentId === a.id);
      const lastAttempt = myAttempts[myAttempts.length - 1];
      return {
        ...a,
        isCompleted: myAttempts.some(att => att.passed),
        lastScore: lastAttempt?.score ?? null,
        attempts: myAttempts.length,
      };
    }));
  } catch (err) {
    logger.error({ err }, "get-my-assessments error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
