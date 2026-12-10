import express from "express";
import studentsRoutes from "./src/routes/studentRoute.js";
import { logger } from "./src/middleware/logger.js";
import { notFound } from "./src/middleware/notFound.js";
import { errorHandler } from "./src/middleware/errorHandler.js";
import { ensureDatabase, testConnection } from "./src/config/db.js";
import { initDb } from "./src/config/initDb.js";
import cookieParser from "cookie-parser";
import authRoutes from "./src/routes/authRoutes.js"

import cors from "cors";

import { protect } from "./src/middleware/authMiddleware.js";

const app = express();
const PORT = 8000;

app.use(
  cors({
    origin: process.env.CLIENT_URL, 
    //origin: *
    credentials: true,
  })
);

app.use(express.json());
app.use(cookieParser());
app.use(logger);


app.get("/", (req, res) => {
  res.send("backend says hello");
});

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    message: "Server is healthy",
  });
});

// app.use("/api/students", studentsRoutes);
app.use("/api/students", protect, studentsRoutes);
app.use("/api/auth", authRoutes);


app.get("/api/about", (req, res) => {
  res.json({
    project: "class",
    version: "v1.1.0",
  });
});

app.use(notFound);
app.use(errorHandler);

// app.listen(PORT, () => {
//   console.log(`Server started on ${PORT}`);
// });

async function start(){
  try{
    await initDb();
    app.listen(PORT, () => {
      console.log(`Server running on ${PORT}`);
    });
  }catch(error){
    console.error("Could not start the server", error.message);
  }
}
start();
