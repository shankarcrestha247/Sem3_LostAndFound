import { ensureDatabase, testConnection } from "./db.js";
import { createUsersTable } from "../models/userModel.js";

export async function initDb() {
  await ensureDatabase();
  await testConnection();
  await createUsersTable();
}
