import { Router } from "express";
import { db } from "@workspace/db";
import { notificationsTable, announcementsTable } from "@workspace/db";
import { eq, and, desc, isNull, gt } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../middlewares/auth";
import { logger } from "../lib/logger";
import { MarkNotificationReadParams } from "@workspace/api-zod";

const router = Router();

router.get("/notifications/my", requireAuth, async (req: AuthRequest, res) => {
  try {
    const employeeId = req.employee!.id;
    const rows = await db
      .select()
      .from(notificationsTable)
      .where(eq(notificationsTable.employeeId, employeeId))
      .orderBy(desc(notificationsTable.createdAt))
      .limit(50);

    res.json(rows.map(r => ({ ...r, createdAt: r.createdAt.toISOString() })));
  } catch (err) {
    logger.error({ err }, "get-notifications error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/notifications/:id/read", requireAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = MarkNotificationReadParams.safeParse({ id: parseInt(req.params.id as string) });
    if (!parsed.success) { res.status(400).json({ error: "Invalid ID" }); return; }

    await db
      .update(notificationsTable)
      .set({ isRead: true })
      .where(and(eq(notificationsTable.id, parsed.data.id), eq(notificationsTable.employeeId, req.employee!.id)));

    res.json({ message: "Marked as read" });
  } catch (err) {
    logger.error({ err }, "mark-notification-read error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/announcements", requireAuth, async (_req, res) => {
  try {
    const now = new Date();
    const rows = await db
      .select()
      .from(announcementsTable)
      .where(
        and(
          isNull(announcementsTable.expiresAt)
        )
      )
      .orderBy(desc(announcementsTable.createdAt))
      .limit(20);

    res.json(rows.map(r => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
      expiresAt: r.expiresAt?.toISOString() ?? null,
    })));
  } catch (err) {
    logger.error({ err }, "list-announcements error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
