import { Router } from "express";
import { db } from "@workspace/db";
import { employeesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../middlewares/auth";
import { logger } from "../lib/logger";

const router = Router();

// Update display name
router.patch("/profile/name", requireAuth, async (req: AuthRequest, res) => {
  try {
    const employeeId = req.employee!.id;
    const { name } = req.body as { name?: string };

    if (!name || typeof name !== "string" || name.trim().length < 2) {
      res.status(400).json({ error: "Name must be at least 2 characters." });
      return;
    }

    const trimmed = name.trim().slice(0, 60);

    const [updated] = await db
      .update(employeesTable)
      .set({ name: trimmed })
      .where(eq(employeesTable.id, employeeId))
      .returning({
        id: employeesTable.id,
        name: employeesTable.name,
        employeeId: employeesTable.employeeId,
      });

    res.json(updated);
  } catch (err) {
    logger.error({ err }, "profile name update error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
