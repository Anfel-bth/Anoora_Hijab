router.get("/admin/all", requireAdmin, getAdminOrders);
router.get("/admin/stats", requireAdmin, getAdminOrderStats);
router.patch("/:id/confirm", requireAdmin, confirmOrder);
router.patch("/:id/cancel", requireAdmin, cancelOrder);
