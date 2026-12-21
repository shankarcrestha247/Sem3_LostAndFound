import "dotenv/config";
import express from "express";
import cors from "cors";
import { fileURLToPath } from "node:url";
import authRoutes from "./src/routes/authRoutes.js";
import itemRoutes from "./src/routes/itemRoutes.js";
import { notFound } from "./src/middleware/notFound.js";
import { errorHandler } from "./src/middleware/errorHandler.js";
import { initDb } from "./src/config/initDb.js";

const app = express();
const PORT = process.env.PORT || 8000;

app.use(cors());                      
app.use(express.json());
app.use("/uploads", express.static(fileURLToPath(new URL("./uploads/", import.meta.url))));

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "Server is healthy" });
});

app.use("/api/auth", authRoutes);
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
  }
}
start();
