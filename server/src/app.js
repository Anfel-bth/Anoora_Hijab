import express from "express";
import cors from "cors";

import categoryRoutes from "./routes/categoryRoutes.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";

const app = express();

// Middleware: runs on every request, in this order
app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());

// Routes
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "Anóora API is running" });
});

app.use("/api/categories", categoryRoutes);

// Must come after all routes
app.use(notFound);
app.use(errorHandler);

export default app;
