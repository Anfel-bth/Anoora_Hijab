import pool from "../config/db.js";

// GET /api/delivery
// Everything the checkout needs: wilayas with fees + the free-delivery threshold
export async function getDeliveryInfo(req, res, next) {
  try {
    const ratesResult = await pool.query(
      `SELECT wilaya_code AS code, wilaya_name AS name, home_fee, desk_fee
       FROM delivery_rates
       ORDER BY wilaya_code`,
    );

    const settingResult = await pool.query(
      "SELECT value FROM settings WHERE key = 'free_delivery_threshold'",
    );
    const threshold = parseInt(settingResult.rows[0]?.value, 10);

    res.json({
      freeDeliveryThreshold: Number.isNaN(threshold) ? 0 : threshold,
      wilayas: ratesResult.rows,
    });
  } catch (err) {
    next(err);
  }
}
