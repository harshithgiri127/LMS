import { Router } from "express";
import { db } from "@workspace/db";
import { employeesTable, departmentsTable } from "@workspace/db";
import { eq, like, and } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";
import { logger } from "../lib/logger";
import { ListEmployeesQueryParams } from "@workspace/api-zod";

const router = Router();

router.get("/employees", requireAuth, async (req, res) => {
  try {
    const parsed = ListEmployeesQueryParams.safeParse(req.query);
    const filters = parsed.success ? parsed.data : {};

    let query = db
      .select({
        id: employeesTable.id,
        employeeId: employeesTable.employeeId,
        name: employeesTable.name,
        role: employeesTable.role,
        email: employeesTable.email,
        phone: employeesTable.phone,
        departmentId: employeesTable.departmentId,
        departmentName: departmentsTable.name,
        batchName: employeesTable.batchName,
        joiningDate: employeesTable.joiningDate,
        avatarUrl: employeesTable.avatarUrl,
        createdAt: employeesTable.createdAt,
      })
      .from(employeesTable)
      .leftJoin(departmentsTable, eq(employeesTable.departmentId, departmentsTable.id));

    const conditions = [];
    if (filters.departmentId) conditions.push(eq(employeesTable.departmentId, Number(filters.departmentId)));
    if (filters.role) conditions.push(eq(employeesTable.role, filters.role as "employee" | "trainer" | "manager" | "admin" | "super_admin"));
    if (filters.search) conditions.push(like(employeesTable.name, `%${filters.search}%`));

    const rows = conditions.length > 0
      ? await query.where(and(...conditions))
      : await query;

    res.json(rows.map(r => ({
      ...r,
      trainerName: null,
      createdAt: r.createdAt.toISOString(),
    })));
  } catch (err) {
    logger.error({ err }, "list-employees error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/employees/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id as string);
    if (isNaN(id)) { res.status(400).json({ error: "Invalid ID" }); return; }

    const [row] = await db
      .select({
        id: employeesTable.id,
        employeeId: employeesTable.employeeId,
        name: employeesTable.name,
        role: employeesTable.role,
        email: employeesTable.email,
        phone: employeesTable.phone,
        departmentId: employeesTable.departmentId,
        departmentName: departmentsTable.name,
        batchName: employeesTable.batchName,
        joiningDate: employeesTable.joiningDate,
        avatarUrl: employeesTable.avatarUrl,
        createdAt: employeesTable.createdAt,
      })
      .from(employeesTable)
      .leftJoin(departmentsTable, eq(employeesTable.departmentId, departmentsTable.id))
      .where(eq(employeesTable.id, id))
      .limit(1);

    if (!row) { res.status(404).json({ error: "Employee not found" }); return; }

    res.json({ ...row, trainerName: null, createdAt: row.createdAt.toISOString() });
  } catch (err) {
    logger.error({ err }, "get-employee error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
