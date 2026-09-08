import { Router } from "express";
import { db } from "@workspace/db";
import { employeesTable, departmentsTable, otpCodesTable } from "@workspace/db";
import { eq, and, gt, isNull } from "drizzle-orm";
import { signToken } from "../middlewares/auth";
import { requireAuth, type AuthRequest } from "../middlewares/auth";
import { logger } from "../lib/logger";
import { VerifyOtpBody } from "@workspace/api-zod";
import { LoginBody } from "@workspace/api-zod";
import { verifyPassword } from "../lib/password";
import { attendanceTable } from "@workspace/db";

const router = Router();

function validateRequestOtp(body: unknown): { employeeId: string; phone: string } | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  if (typeof b.employeeId !== "string" || !b.employeeId.trim()) return null;
  if (typeof b.phone !== "string" || b.phone.replace(/\D/g, "").length < 10) return null;
  return { employeeId: b.employeeId.trim(), phone: b.phone.replace(/\D/g, "") };
}

function generateOtp(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 4) return "XXXXXX";
  return digits.slice(0, 2) + "X".repeat(Math.max(0, digits.length - 4)) + digits.slice(-2);
}

router.post("/auth/login", async (req, res) => {
  try {
    const parsed = LoginBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Please provide a user ID and password." });
      return;
    }

    const employeeId = parsed.data.employeeId.trim().toUpperCase();
    const [employee] = await db
      .select({
        id: employeesTable.id,
        employeeId: employeesTable.employeeId,
        name: employeesTable.name,
        role: employeesTable.role,
        email: employeesTable.email,
        phone: employeesTable.phone,
        departmentId: employeesTable.departmentId,
        batchName: employeesTable.batchName,
        joiningDate: employeesTable.joiningDate,
        avatarUrl: employeesTable.avatarUrl,
        createdAt: employeesTable.createdAt,
        passwordHash: employeesTable.passwordHash,
      })
      .from(employeesTable)
      .where(eq(employeesTable.employeeId, employeeId))
      .limit(1);

    if (!employee?.passwordHash || !verifyPassword(parsed.data.password, employee.passwordHash)) {
      res.status(401).json({ error: "Invalid user ID or password." });
      return;
    }

    const [dept] = employee.departmentId
      ? await db
          .select({ name: departmentsTable.name })
          .from(departmentsTable)
          .where(eq(departmentsTable.id, employee.departmentId))
          .limit(1)
      : [null];

    const token = signToken({ employeeId: employee.id, role: employee.role });
    const { passwordHash: _passwordHash, ...safeEmployee } = employee;

    // Record attendance for today (ignore conflict = already logged in today)
    const today = new Date().toISOString().split("T")[0];
    await db.insert(attendanceTable).values({ employeeId: employee.id, date: today }).onConflictDoNothing();

    res.json({
      token,
      employee: {
        ...safeEmployee,
        departmentName: dept?.name ?? null,
        trainerName: null,
        createdAt: safeEmployee.createdAt.toISOString(),
      },
    });
  } catch (err) {
    logger.error({ err }, "login error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/auth/request-otp", async (req, res) => {
  try {
    const parsed = validateRequestOtp(req.body);
    if (!parsed) {
      res.status(400).json({ error: "Please provide a valid Employee ID and 10-digit mobile number." });
      return;
    }
    const { employeeId, phone } = parsed;

    let [employee] = await db
      .select({ id: employeesTable.id, phone: employeesTable.phone, name: employeesTable.name })
      .from(employeesTable)
      .where(eq(employeesTable.employeeId, employeeId))
      .limit(1);

    if (!employee) {
      const today = new Date().toISOString().split("T")[0];
      const [created] = await db
        .insert(employeesTable)
        .values({
          employeeId,
          name: employeeId,
          phone,
          role: "employee",
          email: `${employeeId.toLowerCase()}@snapdeal.com`,
          joiningDate: today,
        })
        .returning({ id: employeesTable.id, phone: employeesTable.phone, name: employeesTable.name });
      employee = created;
      req.log.info({ employeeId }, "Auto-created employee record");
    } else if (employee.phone !== phone) {
      await db
        .update(employeesTable)
        .set({ phone })
        .where(eq(employeesTable.employeeId, employeeId));
      employee.phone = phone;
    }

    const otp = generateOtp();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await db.insert(otpCodesTable).values({
      employeeId,
      code: otp,
      expiresAt,
    });

    req.log.info({ employeeId, phone, otp }, "OTP generated (dev: shown in log)");

    res.json({
      message: "OTP sent to your mobile number",
      maskedPhone: maskPhone(phone),
      otp,
    });
  } catch (err) {
    logger.error({ err }, "request-otp error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/auth/verify-otp", async (req, res) => {
  try {
    const parsed = VerifyOtpBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid request" });
      return;
    }
    const { employeeId, otp } = parsed.data;

    const now = new Date();
    const [otpRecord] = await db
      .select()
      .from(otpCodesTable)
      .where(
        and(
          eq(otpCodesTable.employeeId, employeeId),
          eq(otpCodesTable.code, otp),
          gt(otpCodesTable.expiresAt, now),
          isNull(otpCodesTable.usedAt)
        )
      )
      .orderBy(otpCodesTable.createdAt)
      .limit(1);

    if (!otpRecord) {
      res.status(400).json({ error: "Invalid or expired OTP" });
      return;
    }

    await db
      .update(otpCodesTable)
      .set({ usedAt: now })
      .where(eq(otpCodesTable.id, otpRecord.id));

    const [employee] = await db
      .select({
        id: employeesTable.id,
        employeeId: employeesTable.employeeId,
        name: employeesTable.name,
        role: employeesTable.role,
        email: employeesTable.email,
        phone: employeesTable.phone,
        departmentId: employeesTable.departmentId,
        batchName: employeesTable.batchName,
        joiningDate: employeesTable.joiningDate,
        avatarUrl: employeesTable.avatarUrl,
        createdAt: employeesTable.createdAt,
      })
      .from(employeesTable)
      .where(eq(employeesTable.employeeId, employeeId))
      .limit(1);

    if (!employee) {
      res.status(404).json({ error: "Employee not found" });
      return;
    }

    const [dept] = employee.departmentId
      ? await db
          .select({ name: departmentsTable.name })
          .from(departmentsTable)
          .where(eq(departmentsTable.id, employee.departmentId))
          .limit(1)
      : [null];

    const token = signToken({ employeeId: employee.id, role: employee.role });

    res.json({
      token,
      employee: {
        ...employee,
        departmentName: dept?.name ?? null,
        trainerName: null,
        createdAt: employee.createdAt.toISOString(),
      },
    });
  } catch (err) {
    logger.error({ err }, "verify-otp error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/auth/me", requireAuth, async (req: AuthRequest, res) => {
  try {
    const emp = req.employee!;
    const [employee] = await db
      .select()
      .from(employeesTable)
      .where(eq(employeesTable.id, emp.id))
      .limit(1);

    if (!employee) {
      res.status(404).json({ error: "Employee not found" });
      return;
    }

    const [dept] = employee.departmentId
      ? await db
          .select({ name: departmentsTable.name })
          .from(departmentsTable)
          .where(eq(departmentsTable.id, employee.departmentId))
          .limit(1)
      : [null];

    res.json({
      ...employee,
      departmentName: dept?.name ?? null,
      trainerName: null,
      createdAt: employee.createdAt.toISOString(),
    });
  } catch (err) {
    logger.error({ err }, "get-me error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/auth/logout", requireAuth, async (_req, res) => {
  res.json({ message: "Logged out successfully" });
});

export default router;
