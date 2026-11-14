import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";

import categoryRoutes from "./routes/categoryRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import upload from "./middleware/upload.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();

// Middleware: runs on every request, in this order
app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());

// Serve uploaded images: /uploads/abc.jpg -> server/uploads/abc.jpg
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

// Routes
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "Anóora API is running" });
});

app.use("/api/categories", categoryRoutes);
app.use("/api/products", productRoutes);

// TEMPORARY: lets us test uploads before admin login exists.
// It is UNPROTECTED, so we delete it in Step 11.
app.post("/api/upload-test", upload.single("image"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: "No image received" });
  }
  res.json({ url: `/uploads/${req.file.filename}`, size: req.file.size });
});

// Must come after all routes
app.use(notFound);
app.use(errorHandler);

export default app;
