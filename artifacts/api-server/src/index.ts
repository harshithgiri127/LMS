import app from "./app";
import { logger } from "./lib/logger";
import { ensureCxLoginAccounts } from "./lib/bootstrap-cx-accounts";
import { ensureBulkAccounts } from "./lib/bootstrap-bulk-accounts";
import { ensureStaffAccounts } from "./lib/bootstrap-staff-accounts";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

async function start(): Promise<void> {
  try {
    const createdAccounts = await ensureCxLoginAccounts();
    if (createdAccounts > 0) {
      logger.info({ createdAccounts }, "Bootstrapped CX login accounts");
    }

    const createdBulkAccounts = await ensureBulkAccounts();
    if (createdBulkAccounts > 0) {
      logger.info({ createdBulkAccounts }, "Bootstrapped bulk advisor/trainer accounts");
    }

    const createdStaff = await ensureStaffAccounts();
    if (createdStaff > 0) {
      logger.info({ createdStaff }, "Bootstrapped trainer accounts");
    }

    app.listen(port, (err) => {
      if (err) {
        logger.error({ err }, "Error listening on port");
        process.exit(1);
      }

      logger.info({ port }, "Server listening");
    });
  } catch (err) {
    logger.error({ err }, "Unable to bootstrap CX login accounts");
    process.exit(1);
  }
}

void start();
