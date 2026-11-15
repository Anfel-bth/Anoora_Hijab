import { Router } from "express";
import {
  getProducts,
  getProductBySlug,
  getAdminProducts,
  getAdminProduct,
  createProduct,
  updateProduct,
  deleteProduct,
} from "../controllers/productController.js";
import { requireAdmin } from "../middleware/auth.js";
import upload from "../middleware/upload.js";

const router = Router();

// Admin reads. These have two path segments, so `/:slug` below never catches them.
router.get("/admin/all", requireAdmin, getAdminProducts);
router.get("/admin/:id", requireAdmin, getAdminProduct);

// Public
router.get("/", getProducts);
router.get("/:slug", getProductBySlug);

// Admin writes. requireAdmin runs BEFORE upload.
router.post("/", requireAdmin, upload.array("images", 8), createProduct);
router.put("/:id", requireAdmin, upload.array("images", 8), updateProduct);
router.delete("/:id", requireAdmin, deleteProduct);

export default router;
