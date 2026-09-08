import { db, employeesTable } from "@workspace/db";
import { eq } from "drizzle-orm";

type SeedCredential = {
  employeeId: string;
  name: string;
  passwordHash: string;
};

// These credentials are intentionally stored as one-way hashes. They bootstrap
// the approved CX login list into a newly provisioned deployment database.
const CX_CREDENTIALS: SeedCredential[] = [
  { employeeId: "CX-DUVRMPN4", name: "CX Learner 01", passwordHash: "scrypt$ab403d4d3308939b72d58d6456d5f11f$24d3df85ef0fda10d0cb1582114893f70a7d58e5f306591bd63e3b0e250840cb54f86c1f199df6cd33a8de8ff6d299d32c0422e671fda7d6fd77a02fe8ed9a8a" },
  { employeeId: "CX-EX36XCR9", name: "CX Learner 02", passwordHash: "scrypt$d502ebe0e4c6b78ce7016f3f6c1c5e1d$9e694912de3cf90357a61b81a7697c1f8f56a75c39f0e3d87d22187ca617d0a0d329e4b1baaca6d15fc197f3b5e855feb4e14cf05c74e68973b201a1b38ceda2" },
  { employeeId: "CX-85G5THMQ", name: "CX Learner 03", passwordHash: "scrypt$5f4d25ce80c45d16307f4b0c9629a648$3f2dfdef81724232fb566a4791561a9960e93eff8c0e08a0f42125e341ff1b564af39a413a9da48f59790c52e19c926bb3b73aee717d051a57692a546fab5900" },
  { employeeId: "CX-Y7WZ7HKM", name: "CX Learner 04", passwordHash: "scrypt$ee3cc1dc49174ec3956cbc2be99aa889$6c78cccefb57b4aad0838f695266049d875339869ebcbffc728ec31ed1783f2c1aebd291120d7a877bb5eba5dec8f54e70917670347adcce3d3871736641cf0b" },
  { employeeId: "CX-NPMMX4DH", name: "CX Learner 05", passwordHash: "scrypt$cf42279ef218571e78df06b0642de28c$338019992becaf4ea43fa18d934426aa72b4a4d7a2b2e33430e69785947a27e9075582bff73f84423cf32c167bcced844c8c9fca4ddd300b60010e3c067a59de" },
  { employeeId: "CX-QPMML44T", name: "CX Learner 06", passwordHash: "scrypt$53a8fae8f3179acd2cc80743b01a0139$ae9e7966dcf0a6f222d04260e15425df202acbd686668ac1449826d9a4d5b26f0f037d27bb0387619d530e92d8095ab7aa1a37285968d7333e4fe2bc9615d377" },
  { employeeId: "CX-XB658SGF", name: "CX Learner 07", passwordHash: "scrypt$7280558c1549de991b6cf9baff9de7c3$0d9a824cd5da266ab47fc05783417bca58a45a10bfab6ccc7843a4dbb9a9bddee9cd0eaeb0da2db49dcf56d8e0d5e22d67cf7582254da73e6586f9ac8f981795" },
  { employeeId: "CX-9JQC6SNA", name: "CX Learner 08", passwordHash: "scrypt$301a2c27d775230eac364af2b1232f53$f4e40112d0f8d28ed2e9d8a668d9ab0515d4aca425c12c94a6f1646c31c1ad5e249f01d93f33966527abdc8e3d2c1ff9fb4ef84c89d6817650a23b7e686a6ee9" },
  { employeeId: "CX-7BPX7WL4", name: "CX Learner 09", passwordHash: "scrypt$e6c2b4c173ce8e1326a86b0fb35e4e8e$d92e3106dfe94237d0c2083644be54831719eb6cf7c0b250cda9d549750e07d779623b390ce00ea1a057d27a62901125b8440141a3ad4cc2d3fa39bd58510261" },
  { employeeId: "CX-VEA57VQH", name: "CX Learner 10", passwordHash: "scrypt$155cc6e78e51e751b9e26145759c025c$ce87c5118519c6ab50f277268250856d92bc9a61d5f2a83da21129763fe69af1d25a4f3cbc158141c1f905db15182c930d08680236f7bcffbf928e3e631f1cb0" },
  { employeeId: "CX-Y4K639H4", name: "CX Learner 11", passwordHash: "scrypt$d1d35a8482fc2f6f305e4c8085e7e4e7$db6efdf373bfdac7bf1eb2792fb301f880023aa467e394b9ff311ce3b5d0cc6abdbc606a45f5b3af5bc141ad7e55b88c5161af3bdd18f5955d5be1864279eead" },
  { employeeId: "CX-XD29GTX6", name: "CX Learner 12", passwordHash: "scrypt$9f36f0de3c9d0b800486d5111c4cf566$fac4b9860a6e3e7d83a68797b666711af20313abad3a2eca9865b0bf4bc6379d212c2ca74f86d597f0ce21c8c2df96e88e10949fb14b48363d2ab156c40b68eb" },
  { employeeId: "CX-KULAU5SJ", name: "CX Learner 13", passwordHash: "scrypt$8ae6fead715ee798fa35e9288dc8f713$2c85fec71df2417048b4c7c608a46c0c6f47837d30547e68eb1b415cc26da0f41f30bb102cc6e58ecfd5f36faa056a49bb32e0d4c81036634edd77a03fe96cfd" },
  { employeeId: "CX-C2DRGYQ4", name: "CX Learner 14", passwordHash: "scrypt$0a6c194b0b7ff1fa31e5f980db2b543a$c2f2a8aed55258db945730bdadf3fca27e3d633e551c753eed6332f61f9fced032478fb9b513ce30c94140ab0f52f11c6b75ac00067f40de8c012c32478e4646" },
  { employeeId: "CX-BM7ZVPAE", name: "CX Learner 15", passwordHash: "scrypt$9e847823e5482f3a8a16e903572defe8$210248c2ee5280a0bb06207d434c7f15e104c2670f1a9cb49e5be0e964241768d90313be21858f9889e037cb312852899aef40ae2e3047851a2947886326c643" },
];

export async function ensureCxLoginAccounts(): Promise<number> {
  const joiningDate = new Date().toISOString().slice(0, 10);
  let created = 0;

  for (const credential of CX_CREDENTIALS) {
    const [existing] = await db
      .select({ id: employeesTable.id })
      .from(employeesTable)
      .where(eq(employeesTable.employeeId, credential.employeeId))
      .limit(1);

    if (existing) continue;

    const inserted = await db
      .insert(employeesTable)
      .values({
        employeeId: credential.employeeId,
        name: credential.name,
        email: `${credential.employeeId.toLowerCase()}@snapdeal.local`,
        phone: "0000000000",
        joiningDate,
        role: "employee",
        passwordHash: credential.passwordHash,
      })
      .onConflictDoNothing()
      .returning({ id: employeesTable.id });

    if (inserted.length > 0) created += 1;
  }

  return created;
}