import { Router } from "express";
import { db } from "@workspace/db";
import { lessonProgressTable, lessonsTable, modulesTable } from "@workspace/db";
import { desc, eq } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../middlewares/auth";
import { logger } from "../lib/logger";
import { UpdateLessonProgressBody } from "@workspace/api-zod";

const router = Router();

router.get("/progress/my", requireAuth, async (req: AuthRequest, res) => {
  try {
    const employeeId = req.employee!.id;
    const rows = await db
      .selectDistinctOn(
        [lessonProgressTable.lessonId],
        {
          id: lessonProgressTable.id,
          employeeId: lessonProgressTable.employeeId,
          lessonId: lessonProgressTable.lessonId,
          lessonTitle: lessonsTable.title,
          moduleId: lessonsTable.moduleId,
          status: lessonProgressTable.status,
          progressPct: lessonProgressTable.progressPct,
          lastPositionSecs: lessonProgressTable.lastPositionSecs,
          createdAt: lessonProgressTable.createdAt,
          updatedAt: lessonProgressTable.updatedAt,
        },
      )
      .from(lessonProgressTable)
      .leftJoin(lessonsTable, eq(lessonProgressTable.lessonId, lessonsTable.id))
      .where(eq(lessonProgressTable.employeeId, employeeId))
      .orderBy(
        lessonProgressTable.lessonId,
        desc(lessonProgressTable.updatedAt),
        desc(lessonProgressTable.id),
      );

    res.json(rows.map(r => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    })));
  } catch (err) {
    logger.error({ err }, "get-my-progress error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/progress/lesson", requireAuth, async (req: AuthRequest, res) => {
  try {
    const employeeId = req.employee!.id;
    const parsed = UpdateLessonProgressBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid request" });
      return;
    }
    const { lessonId, status, progressPct, lastPositionSecs } = parsed.data;

    const [result] = await db
      .insert(lessonProgressTable)
      .values({ employeeId, lessonId, status, progressPct, lastPositionSecs: lastPositionSecs ?? 0 })
      .onConflictDoUpdate({
        target: [lessonProgressTable.employeeId, lessonProgressTable.lessonId],
        set: {
          status,
          progressPct,
          ...(lastPositionSecs === undefined ? {} : { lastPositionSecs }),
          updatedAt: new Date(),
        },
      })
      .returning();

    res.json({
      ...result,
      lessonTitle: null,
      moduleId: null,
      createdAt: result.createdAt.toISOString(),
      updatedAt: result.updatedAt.toISOString(),
    });
  } catch (err) {
    logger.error({ err }, "update-lesson-progress error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
