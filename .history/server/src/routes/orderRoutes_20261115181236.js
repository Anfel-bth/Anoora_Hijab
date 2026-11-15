import { Router } from "express";
import rateLimit from "express-rate-limit";
import { createOrder } from "../controllers/orderController.js";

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

router.post("/", orderLimiter, createOrder);

export default router;
