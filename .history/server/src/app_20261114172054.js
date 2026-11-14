import express from "express";
import cors from "cors";

import pool from "./config/db.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";

const app = express();

// Middleware: runs on every request, in this order
app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());

// Routes
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "Anóora API is running" });
});

// TEMPORARY: proves the database connection works (we remove it later)
app.get("/api/db-test", async (req, res, next) => {
  try {
    const result = await pool.query(
      "SELECT NOW() AS server_time, current_database() AS database",
    );
    res.json({ status: "ok", ...result.rows[0] });
  } catch (err) {
    next(err);
  }
});

// Must come after all routes
app.use(notFound);
app.use(errorHandler);

export default app;
