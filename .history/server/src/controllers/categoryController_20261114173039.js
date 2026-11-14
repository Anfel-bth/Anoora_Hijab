import pool from "../config/db.js";

// GET /api/categories
// Active categories, each with the number of active products inside
export async function getCategories(req, res, next) {
  try {
    const { rows } = await pool.query(`
      SELECT
        c.id,
        c.name,
        c.slug,
        c.description,
        c.image_url,
        COUNT(p.id) FILTER (WHERE p.status = 'active')::int AS product_count
      FROM categories c
      LEFT JOIN products p ON p.category_id = c.id
      WHERE c.is_active = TRUE
      GROUP BY c.id
      ORDER BY c.id
    `);
    res.json(rows);
  } catch (err) {
    next(err);
  }
}
