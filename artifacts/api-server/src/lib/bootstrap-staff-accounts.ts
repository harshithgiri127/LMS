import { db, employeesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { setBatchCategories, VIDEO_CATEGORIES } from "./video-access";

// Trainer logins (and a practice advisor login for three of them so they can see what advisors
// see). Only one-way password hashes live here. Existing accounts are never touched, so a
// password changed later is not overwritten on restart.
const STAFF: { employeeId: string; name: string; email: string; role: "trainer" | "employee"; passwordHash: string }[] = [
  { employeeId: "TR-TAMANNA", name: "Tamanna Verma", email: "tamanna.verma@ileads.email", role: "trainer", passwordHash: "scrypt$e5b331c48f9c6ec9f96be550964fb9a3$c5b5b08b213b56fbeca89a0cc99bf7478f3eb94c5629ee4ce349c0b0a424b8a2dcb29134bad32ec57f8d71db69011c8a0d57282d5f3aa5916b9675be4d28bb3e" },
  { employeeId: "TR-PARAS", name: "Paras Verma", email: "paras.verma@snapdeal.com", role: "trainer", passwordHash: "scrypt$a4b40a2fce10dd90af7930a9702231f5$09cd65ec231547f560bc2ca939a0483838bc86139329a237dc76f33e2851f5348abbf73bde382ffd6ef41498d3ce81c179ea6431f625ac22a21c0ebbf13f0a76" },
  { employeeId: "TR-ARCHIT", name: "Archit Verma", email: "archit.verma.cn@snapdeal.com", role: "trainer", passwordHash: "scrypt$b9c41c91073a9a2e5237d5c613db6e43$0fde0835783909afb1c006054883e0b3822efc6aea7a619c40b4cf589566e40a11d5d1d29d912a95c408cc0d62f49fcea168596ee221c62793b1373013956235" },
  { employeeId: "TR-DEEPAK", name: "Deepak Kumar", email: "deepak.kumar12@snapdeal.com", role: "trainer", passwordHash: "scrypt$b4e5164102be82128dac0cce0b608aa6$2c4772536e9a44129881df95ba2a3a573cc4e146f1a0beea6d08a49401840f81b1bdcebbd5605ac8a3f9ebea49f1e4591e8f0370813184441bad71fb089d8238" },
  { employeeId: "TR-SHUBHAM", name: "Shubham Tyagi", email: "shubham.tyagi@snapdeal.com", role: "trainer", passwordHash: "scrypt$67ef50b10216d97b12f9ff83bee6b97c$66bc2f50e5e70c8a27005133ed8c1234e70898fe81ddb44c33cfc83494c91d3717b0f46fd9922f1c32b47789e95780c63c5dbbe4ec115c5889c01d7889f98d9f" },
  { employeeId: "TR-SOURAV", name: "Sourav Chakraborty", email: "sourav.chakraborty@snapdeal.com", role: "trainer", passwordHash: "scrypt$96edf63be9e525473bfaa26f8d3c039d$6a614b147b51185fa4723c0f19007a9c0e6e34940b4245a3671658354c072b5493d88c77d0ad44c27c63d6dea3b85e09112e8ecddb274dc0dc268448c58ebd75" },
  { employeeId: "TR-SHREYA", name: "Shreya Jaiswal", email: "shreya.jaiswal@snapdeal.com", role: "trainer", passwordHash: "scrypt$2cc1914f308a0756ae4f022da0f5300d$60c76e39b98274c28c51d189ba47118d44746f38ddbaeb3bb9e1b40009a7704e1d6a863fedfac3498f0aca6e74b83af36e06d5ea4bb443f1268ca81cfa5f9dea" },
  { employeeId: "TR-PRADEEP", name: "Pradeep Singh", email: "singh.pradeep@snapdeal.com", role: "trainer", passwordHash: "scrypt$7dc4f56581783e5fd77d91db3fea76a4$2499eef345d68f4a1a864b7538d5f5e6bb863135118e591c42fb3904480228c74f4eb9593a8996b15c8f040365dd34551fcf1f85919b7ce663e972832be6f796" },
  { employeeId: "CX-SOURAV", name: "Sourav Chakraborty", email: "cx-sourav@snapdeal.local", role: "employee", passwordHash: "scrypt$ace238f3760bb9a58e9b69a306b675b2$70604e31ba9d46268ec2b59820802e250b7f09fdc8367ccb35a3fd80999133a027e95cfec21a0dd54d54cdf975aa9d55a9c17e00002d1dc0d6dc14641bf0bf3b" },
  { employeeId: "CX-SHREYA", name: "Shreya Jaiswal", email: "cx-shreya@snapdeal.local", role: "employee", passwordHash: "scrypt$e20c011e8858a9da9da615fc5f410161$422d76e221b253a7d2ec0865d5629485b589d6c120becb1fe80681582c6f4e068adfc174624b06775d62a0c62aecc6d9e865bf386421e8b4f406a340853c60ac" },
  { employeeId: "CX-PRADEEP", name: "Pradeep Singh", email: "cx-pradeep@snapdeal.local", role: "employee", passwordHash: "scrypt$3df960104d68d6cabc8f9f0a16d62ba3$961da7cfd43827d6aa1f288d19879eb8aecee4c0d0ea998d2a7c6bf83c36088e36d2165cc7dbc23036231ef01891ebfeca8e98851123b1724687bada5f4d121e" },];

export const STAFF_PRACTICE_BATCH = "Trainer Practice";

export async function ensureStaffAccounts(): Promise<number> {
  const joiningDate = new Date().toISOString().slice(0, 10);
  let created = 0;
  for (const s of STAFF) {
    const [existing] = await db.select({ id: employeesTable.id }).from(employeesTable).where(eq(employeesTable.employeeId, s.employeeId)).limit(1);
    if (existing) continue;
    const inserted = await db
      .insert(employeesTable)
      .values({
        employeeId: s.employeeId,
        name: s.name,
        email: s.email,
        phone: "0000000000",
        joiningDate,
        role: s.role,
        batchName: s.role === "employee" ? STAFF_PRACTICE_BATCH : null,
        passwordHash: s.passwordHash,
      })
      .onConflictDoNothing()
      .returning({ id: employeesTable.id });
    if (inserted.length > 0) created += 1;
  }
  // The practice batch sees every section with quizzes on, exactly like a new advisor batch.
  if (created > 0) await setBatchCategories(STAFF_PRACTICE_BATCH, [...VIDEO_CATEGORIES], true);
  return created;
}
