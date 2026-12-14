import { Router } from "express";
import rateLimit from "express-rate-limit";
import {
  createOrder,
  getAdminOrders,
  getAdminOrderStats,
  confirmOrder,
  cancelOrder,
} from "../controllers/orderController.js";
import { requireAdmin } from "../middleware/auth.js";

const router = Router();

// Max 20 orders per IP per hour
const orderLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Too many orders from this connection. Try again later.",
  },
});

// Public: a customer placing an order
router.post("/", orderLimiter, createOrder);

// Admin only
router.get("/admin/all", requireAdmin, getAdminOrders);
router.get("/admin/stats", requireAdmin, getAdminOrderStats);
router.patch("/:id/confirm", requireAdmin, confirmOrder);
router.patch("/:id/cancel", requireAdmin, cancelOrder);

export default router;
