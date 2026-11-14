import pool from "../config/db.js";

// Fields shared by every product card (list + related products)
const CARD_FIELDS = `
  p.id,
  p.name,
  p.slug,
  p.price,
  p.is_new,
  p.is_best_seller,
  c.name AS category_name,
  c.slug AS category_slug,
  (SELECT image_url FROM product_images
    WHERE product_id = p.id ORDER BY position LIMIT 1) AS image_url,
  (SELECT COALESCE(json_agg(json_build_object('name', v.color_name, 'hex', v.color_hex)
                            ORDER BY v.color_name), '[]'::json)
     FROM (SELECT DISTINCT color_name, color_hex
             FROM product_variants WHERE product_id = p.id) v) AS colors
`;

// Only these sort options are allowed (never put user text into ORDER BY)
const SORT_OPTIONS = {
  newest: "p.created_at DESC, p.id DESC",
  price_asc: "p.price ASC, p.id ASC",
  price_desc: "p.price DESC, p.id DESC",
  popular: "p.is_best_seller DESC, p.created_at DESC",
};

// Turns "abc", "", undefined into a fallback instead of NaN
function toInt(value, fallback) {
  const n = parseInt(value, 10);
  return Number.isNaN(n) ? fallback : n;
}

// GET /api/products
// Query: search, category (slug), minPrice, maxPrice, size, tag (new|best),
//        sort, page, limit
export async function getProducts(req, res, next) {
  try {
    const { search, category, minPrice, maxPrice, size, tag, sort } = req.query;

    const page = Math.max(toInt(req.query.page, 1), 1);
    const limit = Math.min(Math.max(toInt(req.query.limit, 12), 1), 50);
    const offset = (page - 1) * limit;

    // Build the WHERE clause step by step. Values always go in `params`,
    // and the SQL only ever contains $1, $2, ... placeholders.
    const conditions = ["p.status = 'active'"];
    const params = [];
    const add = (value) => {
      params.push(value);
      return `$${params.length}`;
    };

    if (search && search.trim()) {
      conditions.push(`p.name ILIKE ${add(`%${search.trim()}%`)}`);
    }
    if (category) {
      conditions.push(`c.slug = ${add(category)}`);
    }
    if (toInt(minPrice, null) !== null) {
      conditions.push(`p.price >= ${add(toInt(minPrice))}`);
    }
    if (toInt(maxPrice, null) !== null) {
      conditions.push(`p.price <= ${add(toInt(maxPrice))}`);
    }
    if (size) {
      conditions.push(`EXISTS (
        SELECT 1 FROM product_variants v
        WHERE v.product_id = p.id AND v.size = ${add(size)} AND v.stock > 0
      )`);
    }
    if (tag === "new") conditions.push("p.is_new = TRUE");
    if (tag === "best") conditions.push("p.is_best_seller = TRUE");

    const where = conditions.join(" AND ");
    const orderBy = SORT_OPTIONS[sort] || SORT_OPTIONS.newest;

    const from = `
      FROM products p
      LEFT JOIN categories c ON c.id = p.category_id
      WHERE ${where}
    `;

    // 1. Total number of matches (for the page numbers)
    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total ${from}`,
      params,
    );
    const total = countResult.rows[0].total;

    // 2. Only the rows for the current page
    const { rows } = await pool.query(
      `SELECT ${CARD_FIELDS} ${from}
       ORDER BY ${orderBy}
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset],
    );

    res.json({
      products: rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/products/:slug
export async function getProductBySlug(req, res, next) {
  try {
    const { slug } = req.params;

    const productResult = await pool.query(
      `SELECT
         p.id, p.category_id, p.name, p.slug, p.description, p.price,
         p.status, p.is_new, p.is_best_seller,
         c.name AS category_name,
         c.slug AS category_slug
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.slug = $1 AND p.status IN ('active', 'out_of_stock')`,
      [slug],
    );

    if (productResult.rows.length === 0) {
      const error = new Error("Product not found");
      error.status = 404;
      return next(error);
    }

    const product = productResult.rows[0];

    const imagesResult = await pool.query(
      `SELECT id, image_url FROM product_images
       WHERE product_id = $1 ORDER BY position`,
      [product.id],
    );

    const variantsResult = await pool.query(
      `SELECT id, color_name, color_hex, size, stock
       FROM product_variants
       WHERE product_id = $1
       ORDER BY color_name, size`,
      [product.id],
    );

    // "You may also like": same category first, then others
    const relatedResult = await pool.query(
      `SELECT ${CARD_FIELDS}
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.status = 'active' AND p.id <> $1
       ORDER BY COALESCE(p.category_id = $2, FALSE) DESC, p.created_at DESC
       LIMIT 4`,
      [product.id, product.category_id],
    );

    res.json({
      ...product,
      images: imagesResult.rows,
      variants: variantsResult.rows,
      related: relatedResult.rows,
    });
  } catch (err) {
    next(err);
  }
}
