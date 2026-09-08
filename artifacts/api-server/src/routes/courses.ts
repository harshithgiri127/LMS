import { Router } from "express";
import { db } from "@workspace/db";
import { coursesTable, modulesTable, lessonsTable } from "@workspace/db";
import { eq, asc, inArray } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";
import { logger } from "../lib/logger";

const router = Router();

router.get("/courses", requireAuth, async (_req, res) => {
  try {
    const courses = await db.select().from(coursesTable).where(eq(coursesTable.isPublished, true));

    const courseIds = courses.map(c => c.id);
    const moduleCounts = courseIds.length > 0
      ? await db
          .select({ courseId: modulesTable.courseId })
          .from(modulesTable)
          .where(inArray(modulesTable.courseId, courseIds))
      : [];

    res.json(courses.map(c => ({
      ...c,
      totalModules: moduleCounts.filter(m => m.courseId === c.id).length,
      createdAt: c.createdAt.toISOString(),
    })));
  } catch (err) {
    logger.error({ err }, "list-courses error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/courses/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id as string);
    if (isNaN(id)) { res.status(400).json({ error: "Invalid ID" }); return; }

    const [course] = await db.select().from(coursesTable).where(eq(coursesTable.id, id)).limit(1);
    if (!course) { res.status(404).json({ error: "Course not found" }); return; }

    const modules = await db
      .select()
      .from(modulesTable)
      .where(eq(modulesTable.courseId, id))
      .orderBy(asc(modulesTable.order));

    const lessonCounts = await db
      .select({ moduleId: lessonsTable.moduleId })
      .from(lessonsTable);

    res.json({
      ...course,
      totalModules: modules.length,
      createdAt: course.createdAt.toISOString(),
      modules: modules.map(m => ({
        ...m,
        totalLessons: lessonCounts.filter(l => l.moduleId === m.id).length,
        isLocked: false,
        createdAt: undefined,
        updatedAt: undefined,
      })),
    });
  } catch (err) {
    logger.error({ err }, "get-course error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/modules/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id as string);
    if (isNaN(id)) { res.status(400).json({ error: "Invalid ID" }); return; }

    const [module] = await db.select().from(modulesTable).where(eq(modulesTable.id, id)).limit(1);
    if (!module) { res.status(404).json({ error: "Module not found" }); return; }

    const lessons = await db
      .select()
      .from(lessonsTable)
      .where(eq(lessonsTable.moduleId, id))
      .orderBy(asc(lessonsTable.order));

    res.json({
      ...module,
      totalLessons: lessons.length,
      isLocked: false,
      lessons: lessons.map(l => ({
        ...l,
        createdAt: undefined,
        updatedAt: undefined,
      })),
    });
  } catch (err) {
    logger.error({ err }, "get-module error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
