import { Router } from "express";
import {
  getCategories,
  getAdminCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from "../controllers/categoryController.js";
import { requireAdmin } from "../middleware/auth.js";
import upload from "../middleware/upload.js";

const router = Router();

// Public
router.get("/", getCategories);

// Admin only. requireAdmin runs BEFORE upload, so strangers can't upload files.
router.get("/admin/all", requireAdmin, getAdminCategories);
router.post("/", requireAdmin, upload.single("image"), createCategory);
router.put("/:id", requireAdmin, upload.single("image"), updateCategory);
router.delete("/:id", requireAdmin, deleteCategory);

export default router;
