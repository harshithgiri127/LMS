import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { db } from "@workspace/db";
import { employeesTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const JWT_SECRET = process.env.SESSION_SECRET ?? "snapdeal-lms-dev-secret-change-in-prod";

export interface AuthPayload {
  employeeId: number;
  role: string;
}

export interface AuthRequest extends Request {
  employee?: {
    id: number;
    employeeId: string;
    name: string;
    role: string;
    departmentId: number | null;
  };
}

export function signToken(payload: AuthPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "7d" });
}

export function verifyToken(token: string): AuthPayload {
  return jwt.verify(token, JWT_SECRET) as AuthPayload;
}

export async function requireAuth(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;

    if (!token) {
      res.status(401).json({ error: "No token provided" });
      return;
    }

    const payload = verifyToken(token);
    const [employee] = await db
      .select({
        id: employeesTable.id,
        employeeId: employeesTable.employeeId,
        name: employeesTable.name,
        role: employeesTable.role,
        departmentId: employeesTable.departmentId,
      })
      .from(employeesTable)
      .where(eq(employeesTable.id, payload.employeeId))
      .limit(1);

    if (!employee) {
      res.status(401).json({ error: "Employee not found" });
      return;
    }

    req.employee = employee;
    next();
  } catch {
    res.status(401).json({ error: "Invalid or expired token" });
  }
}

export function requireRole(...roles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.employee || !roles.includes(req.employee.role)) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }
    next();
  };
}
