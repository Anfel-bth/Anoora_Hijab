import { Router } from "express";
import { getDeliveryInfo } from "../controllers/deliveryController.js";

const router = Router();

router.get("/", getDeliveryInfo);

export default router;
