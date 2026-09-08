import { strict as assert } from "node:assert";
import { randomUUID } from "node:crypto";
import type { AddressInfo } from "node:net";
import { once } from "node:events";
import { test } from "node:test";

import { db, employeesTable, attendanceTable, pool } from "@workspace/db";
import { eq } from "drizzle-orm";

import app from "../app";
import { hashPassword, verifyPassword } from "../lib/password";

test("CX sign-in authenticates employees with database-backed password hashes", async () => {
  const server = app.listen(0);
  await once(server, "listening");

  const address = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${address.port}`;
  const employeeId = `AUTH_TEST_${randomUUID().replaceAll("-", "").slice(0, 20).toUpperCase()}`;
  const email = `${employeeId.toLowerCase()}@example.test`;
  const password = "known-test-password";

  let insertedEmployeeId: number | undefined;

  try {
    const [employee] = await db
      .insert(employeesTable)
      .values({
        employeeId,
        name: "CX sign-in integration test",
        email,
        phone: "9999999999",
        role: "employee",
        joiningDate: "2026-01-01",
        passwordHash: hashPassword(password),
      })
      .returning({ id: employeesTable.id });

    assert.ok(employee, "test employee should be created in the development database");
    insertedEmployeeId = employee.id;

    const [storedEmployee] = await db
      .select({ passwordHash: employeesTable.passwordHash })
      .from(employeesTable)
      .where(eq(employeesTable.id, insertedEmployeeId));
    assert.equal(verifyPassword(password, storedEmployee?.passwordHash ?? ""), true);

    const validResponse = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ employeeId, password }),
    });
    const validBody = (await validResponse.json()) as {
      token?: unknown;
      employee?: Record<string, unknown>;
      error?: unknown;
    };

    assert.equal(validResponse.status, 200, JSON.stringify(validBody));
    assert.equal(typeof validBody.token, "string");
    assert.equal(validBody.employee?.employeeId, employeeId);
    assert.equal("passwordHash" in (validBody.employee ?? {}), false);
    assert.equal("password_hash" in (validBody.employee ?? {}), false);
    assert.equal(validBody.error, undefined);

    const invalidResponse = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ employeeId, password: `${password}-wrong` }),
    });
    const invalidBody = (await invalidResponse.json()) as { error?: unknown };

    assert.equal(invalidResponse.status, 401);
    assert.deepEqual(invalidBody, { error: "Invalid user ID or password." });
  } finally {
    server.close();
    await once(server, "close");

    try {
      if (insertedEmployeeId !== undefined) {
        await db.delete(attendanceTable).where(eq(attendanceTable.employeeId, insertedEmployeeId));
        await db.delete(employeesTable).where(eq(employeesTable.id, insertedEmployeeId));
      }
    } finally {
      await pool.end();
    }
  }
});