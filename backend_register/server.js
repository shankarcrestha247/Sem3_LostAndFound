import "dotenv/config";
import express from "express";
import cors from "cors";
import path from "node:path";
import { fileURLToPath } from "node:url";
import authRoutes from "./src/routes/authRoutes.js";
import itemRoutes from "./src/routes/itemRoutes.js";
import appRoutes from "./src/routes/appRoutes.js";
import pool from "./src/config/db.js";
import { notFound } from "./src/middleware/notFound.js";
import { errorHandler } from "./src/middleware/errorHandler.js";
import { initDb } from "./src/config/initDb.js";

const app = express();
const PORT = Number(process.env.WEB_PORT) || 5000;
const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

app.use(cors());
app.use(express.json());
app.use("/uploads", express.static(path.join(path.dirname(fileURLToPath(import.meta.url)), "uploads")));
app.use(express.static(path.join(projectRoot, "frontend"), { index: false }));
app.use("/register", express.static(path.join(projectRoot, "register")));
app.use("/found", express.static(path.join(projectRoot, "found")));
app.use("/my_listing", express.static(path.join(projectRoot, "my_listing")));

app.get("/", (_req, res) => res.redirect("/login/login.html"));

app.get("/api/health", async (_req, res) => {
  await pool.query("SELECT 1");
  res.json({ status: "ok", message: "Server and PostgreSQL are healthy" });
});

app.use("/api/auth", authRoutes);
app.use("/api", appRoutes);
app.use("/api/items", itemRoutes);

app.use(notFound);
app.use(errorHandler);

async function start() {
  try {
    await initDb(); // creates the database + tables if missing
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Could not start the server:", error.message);
    process.exitCode = 1;
    await pool.end();
  }
}
start();
