import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
import pg from "pg";

// This backend lives one directory below backend/.env. Resolve the file from
// this module so `npm run dev` works from the nested backend directory too.
dotenv.config({ path: fileURLToPath(new URL("../../../.env", import.meta.url)) });

const { Pool, Client } = pg;

const DB_NAME = process.env.DB_NAME;

const serverConfig = {
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 5432,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
};

const pool = new Pool({ ...serverConfig, database: DB_NAME });

pool.on("error", (err) => {
  console.error("Unexpected database error", err);
});

// Creates the database (e.g. lost_found) if it doesn't exist yet
export async function ensureDatabase() {
  if (!/^[A-Za-z0-9_]+$/.test(DB_NAME ?? "")) {
    throw new Error("DB_NAME must contain only letters, numbers, and underscores");
  }

  const client = new Client({ ...serverConfig, database: "postgres" });
  await client.connect();

  try {
    const result = await client.query(
      "SELECT 1 FROM pg_database WHERE datname = $1",
      [DB_NAME],
    );
    if (result.rowCount === 0) {
      await client.query(`CREATE DATABASE ${DB_NAME}`);
      console.log(`Database ${DB_NAME} created`);
    }
  } finally {
    await client.end();
  }
}

export async function testConnection() {
  const result = await pool.query("SELECT NOW() AS now");
  console.log("Database connected at", result.rows[0].now);
}

export default pool;
