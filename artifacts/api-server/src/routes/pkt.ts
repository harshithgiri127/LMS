import { Router } from "express";
import { db } from "@workspace/db";
import { questionsTable, pktSessionsTable, pktAnswersTable, modulesTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../middlewares/auth";
import { logger } from "../lib/logger";
import { StartPktSessionBody, SubmitPktAnswerBody } from "@workspace/api-zod";

const router = Router();

router.post("/pkt/start", requireAuth, async (req: AuthRequest, res) => {
  try {
    const employeeId = req.employee!.id;
    const parsed = StartPktSessionBody.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: "Invalid request" }); return; }

    const { moduleId } = parsed.data;

    const [module] = await db.select().from(modulesTable).where(eq(modulesTable.id, moduleId)).limit(1);
    if (!module) { res.status(404).json({ error: "Module not found" }); return; }

    const questions = await db
      .select()
      .from(questionsTable)
      .where(eq(questionsTable.moduleId, moduleId))
      .orderBy(sql`RANDOM()`)
      .limit(10);

    const [session] = await db
      .insert(pktSessionsTable)
      .values({
        employeeId,
        moduleId,
        totalQuestions: questions.length,
        startedAt: new Date(),
      })
      .returning();

    res.status(201).json({
      id: session.id,
      moduleId: session.moduleId,
      moduleName: module.title,
      startedAt: session.startedAt.toISOString(),
      questions: questions.map(q => ({
        id: q.id,
        text: q.text,
        options: q.options,
        difficulty: q.difficulty,
      })),
    });
  } catch (err) {
    logger.error({ err }, "start-pkt-session error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/pkt/submit", requireAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = SubmitPktAnswerBody.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: "Invalid request" }); return; }

    const { sessionId, questionId, selectedOption } = parsed.data;

    const [question] = await db
      .select()
      .from(questionsTable)
      .where(eq(questionsTable.id, questionId))
      .limit(1);

    if (!question) { res.status(404).json({ error: "Question not found" }); return; }

    const isCorrect = question.correctOption === selectedOption;

    await db.insert(pktAnswersTable).values({
      sessionId,
      questionId,
      selectedOption,
      isCorrect,
    });

    const answers = await db
      .select()
      .from(pktAnswersTable)
      .where(eq(pktAnswersTable.sessionId, sessionId));

    const [session] = await db
      .select({ totalQuestions: pktSessionsTable.totalQuestions })
      .from(pktSessionsTable)
      .where(eq(pktSessionsTable.id, sessionId))
      .limit(1);

    if (session && answers.length >= session.totalQuestions) {
      const correct = answers.filter(a => a.isCorrect).length;
      const score = (correct / session.totalQuestions) * 100;
      await db
        .update(pktSessionsTable)
        .set({ correct, score: score.toString(), completedAt: new Date() })
        .where(eq(pktSessionsTable.id, sessionId));
    }

    res.json({
      isCorrect,
      correctOption: question.correctOption,
      explanation: question.explanation,
      score: null,
    });
  } catch (err) {
    logger.error({ err }, "submit-pkt-answer error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/pkt/history", requireAuth, async (req: AuthRequest, res) => {
  try {
    const employeeId = req.employee!.id;

    const sessions = await db
      .select({
        id: pktSessionsTable.id,
        moduleId: pktSessionsTable.moduleId,
        moduleName: modulesTable.title,
        score: pktSessionsTable.score,
        totalQuestions: pktSessionsTable.totalQuestions,
        correct: pktSessionsTable.correct,
        completedAt: pktSessionsTable.completedAt,
      })
      .from(pktSessionsTable)
      .innerJoin(modulesTable, eq(pktSessionsTable.moduleId, modulesTable.id))
      .where(eq(pktSessionsTable.employeeId, employeeId));

    res.json(sessions
      .filter(s => s.completedAt)
      .map(s => ({
        ...s,
        score: Number(s.score ?? 0),
        completedAt: s.completedAt!.toISOString(),
      })));
  } catch (err) {
    logger.error({ err }, "get-pkt-history error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
