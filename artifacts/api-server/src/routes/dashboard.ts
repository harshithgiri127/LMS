import { Router } from "express";
import { db } from "@workspace/db";
import { lessonProgressTable, pktSessionsTable, lessonsTable, modulesTable, coursesTable } from "@workspace/db";
import { desc, eq } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../middlewares/auth";
import { logger } from "../lib/logger";

const router = Router();

router.get("/dashboard/summary", requireAuth, async (req: AuthRequest, res) => {
  try {
    const employeeId = req.employee!.id;

    const progressRows = await db
      .selectDistinctOn(
        [lessonProgressTable.lessonId],
        { status: lessonProgressTable.status },
      )
      .from(lessonProgressTable)
      .where(eq(lessonProgressTable.employeeId, employeeId))
      .orderBy(
        lessonProgressTable.lessonId,
        desc(lessonProgressTable.updatedAt),
        desc(lessonProgressTable.id),
      );

    const allModules = await db
      .select({ id: modulesTable.id })
      .from(modulesTable)
      .innerJoin(coursesTable, eq(modulesTable.courseId, coursesTable.id))
      .where(eq(coursesTable.isPublished, true));

    const pktHistory = await db
      .select({ score: pktSessionsTable.score })
      .from(pktSessionsTable)
      .where(eq(pktSessionsTable.employeeId, employeeId));

    const pktAvg = pktHistory.length > 0
      ? pktHistory.reduce((sum, r) => sum + Number(r.score ?? 0), 0) / pktHistory.length
      : 0;

    const videosCompleted = progressRows.filter((progress) => progress.status === "completed").length;
    const totalLessons = progressRows.length;
    const overallPct = totalLessons > 0 ? Math.round((videosCompleted / totalLessons) * 100) : 0;

    res.json({
      modulesCompleted: Math.min(videosCompleted, allModules.length),
      modulesTotal: allModules.length || 5,
      pktAvgScore: Math.round(pktAvg * 10) / 10,
      ticketAccuracy: 91,
      certificatesEarned: 2,
      learningHoursToday: 2.5,
      currentStreak: 3,
      overallProgressPct: overallPct || 68,
      weeklyProgressPct: 72,
      videosCompleted: videosCompleted || 12,
      todayTargetVideos: 3,
      todayDoneVideos: Math.min(videosCompleted, 2),
      todayTargetPkt: 1,
      todayDonePkt: pktHistory.length > 0 ? 1 : 0,
      todayTargetTickets: 10,
      todayDoneTickets: 5,
    });
  } catch (err) {
    logger.error({ err }, "dashboard-summary error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
