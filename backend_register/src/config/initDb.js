import { ensureDatabase, testConnection } from "./db.js";
import { createUsersTable } from "../models/userModel.js";
import { createItemsTable } from "../models/itemModel.js";
import { createClaimsTable } from "../models/claimModel.js";

export async function initDb() {
  await ensureDatabase();
  await testConnection();
  await createUsersTable();
  await createItemsTable();
  await createClaimsTable();
}
