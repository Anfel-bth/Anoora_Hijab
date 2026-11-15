
import pool from "../config/db.js";
import { deleteUpload } from "../utils/files.js";
import { slugify, uniqueSlug } from "../utils/slug.js";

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

// Only these sort options are allowed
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

    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total ${from}`,
      params,
    );
    const total = countResult.rows[0].total;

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

// =====================================================================
// ADMIN
// =====================================================================

const MAX_IMAGES = 8;
const STATUSES = ["active", "draft", "out_of_stock"];

function fail(status, message, errors) {
  const error = new Error(message);
  error.status = status;
  if (errors) error.errors = errors;
  return error;
}

const urlsOf = (req) =>
  (req.files || []).map((f) => `/uploads/${f.filename}`);

const isTrue = (v) => v === true || v === "true";

// Validates the fields
function readProduct(body = {}) {
  const errors = {};

  const name = String(body.name || "").trim();
  if (name.length < 1 || name.length > 150) {
    errors.name = "Product name is required (max 150 characters)";
  }

  const description =
    String(body.description || "").trim().slice(0, 2000) || null;

  const rawPrice = String(body.price ?? "").trim();
  let price = 0;

  if (!/^\d+$/.test(rawPrice) || parseInt(rawPrice, 10) > 10000000) {
    errors.price = "Enter a valid price in DA";
  } else {
    price = parseInt(rawPrice, 10);
  }

  const rawCategory = String(body.category_id ?? "").trim();
  let categoryId = null;

  if (rawCategory !== "") {
    if (/^\d+$/.test(rawCategory)) {
      categoryId = parseInt(rawCategory, 10);
    } else {
      errors.category_id = "Invalid category";
    }
  }

  const status = body.status || "draft";
  if (!STATUSES.includes(status)) {
    errors.status = "Invalid status";
  }

  // Variants: [{ color_name, color_hex, size, stock }]
  let variants = [];

  try {
    const parsed = JSON.parse(body.variants || "[]");

    if (!Array.isArray(parsed) || parsed.length > 100) {
      throw new Error();
    }

    const seen = new Set();

    for (const v of parsed) {
      const color_name = String(v?.color_name || "").trim();
      const color_hex = String(v?.color_hex || "").trim();
      const size = String(v?.size || "").trim().toUpperCase();
      const rawStock = String(v?.stock ?? "").trim();

      if (
        color_name.length < 1 ||
        color_name.length > 50 ||
        !/^#[0-9a-fA-F]{6}$/.test(color_hex) ||
        size.length < 1 ||
        size.length > 10 ||
        !/^\d+$/.test(rawStock) ||
        parseInt(rawStock, 10) > 100000
      ) {
        throw new Error();
      }

      const key = `${color_name.toLowerCase()}|${size}`;

      if (seen.has(key)) {
        errors.variants =
          "Each color and size combination can only appear once";
        break;
      }

      seen.add(key);

      variants.push({
        color_name,
        color_hex,
        size,
        stock: parseInt(rawStock, 10),
      });
    }

    if (!errors.variants && status === "active" && variants.length === 0) {
      errors.variants =
        "Add at least one color and size before publishing";
    }
  } catch {
    errors.variants = "Check the color, size and stock of every variant";
    variants = [];
  }

  // Edit only: ids of the existing images to keep
  let keepIds = null;

  if (body.keepImageIds !== undefined) {
    try {
      const parsed = JSON.parse(body.keepImageIds);

      if (!Array.isArray(parsed) || !parsed.every(Number.isInteger)) {
        throw new Error();
      }

      keepIds = parsed;
    } catch {
      errors.images = "Invalid image list";
    }
  }

  if (Object.keys(errors).length > 0) {
    throw fail(400, "Please check the highlighted fields", errors);
  }

  return {
    name,
    description,
    price,
    categoryId,
    status,
    isNew: isTrue(body.is_new),
    isBestSeller: isTrue(body.is_best_seller),
    variants,
    keepIds,
  };
}

async function assertCategory(categoryId) {
  if (categoryId === null) return;

  const { rows } = await pool.query(
    "SELECT 1 FROM categories WHERE id = $1",
    [categoryId],
  );

  if (rows.length === 0) {
    throw fail(400, "Please check the highlighted fields", {
      category_id: "This category does not exist",
    });
  }
}

async function insertImages(client, productId, urls, startPosition) {
  for (let i = 0; i < urls.length; i++) {
    await client.query(
      `INSERT INTO product_images (product_id, image_url, position)
       VALUES ($1, $2, $3)`,
      [productId, urls[i], startPosition + i],
    );
  }
}

// Makes the product's variants match the list
async function syncVariants(client, productId, variants) {
  for (const v of variants) {
    await client.query(
      `INSERT INTO product_variants
         (product_id, color_name, color_hex, size, stock)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (product_id, color_name, size)
       DO UPDATE SET color_hex = EXCLUDED.color_hex, stock = EXCLUDED.stock`,
      [productId, v.color_name, v.color_hex, v.size, v.stock],
    );
  }

  const keep = new Set(
    variants.map((v) => `${v.color_name}|${v.size}`),
  );

  const { rows } = await client.query(
    `SELECT id, color_name, size
     FROM product_variants WHERE product_id = $1`,
    [productId],
  );

  const removeIds = rows
    .filter((r) => !keep.has(`${r.color_name}|${r.size}`))
    .map((r) => r.id);

  if (removeIds.length > 0) {
    await client.query(
      "DELETE FROM product_variants WHERE id = ANY($1::int[])",
      [removeIds],
    );
  }
}

async function rollback(client) {
  if (!client) return;

  try {
    await client.query("ROLLBACK");
  } catch {
    // connection already broken
  }
}

// GET /api/products/admin/all?search=&category=&status=
export async function getAdminProducts(req, res, next) {
  try {
    const { search, category, status } = req.query;

    const conditions = [];
    const params = [];

    const add = (value) => {
      params.push(value);
      return `$${params.length}`;
    };

    if (search && search.trim()) {
      conditions.push(`p.name ILIKE ${add(`%${search.trim()}%`)}`);
    }

    if (/^\d+$/.test(category || "")) {
      conditions.push(`p.category_id = ${add(parseInt(category, 10))}`);
    }

    if (STATUSES.includes(status)) {
      conditions.push(`p.status = ${add(status)}`);
    }

    const where = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

    const { rows } = await pool.query(
      `SELECT
         p.id, p.name, p.slug, p.price, p.status, p.is_new, p.is_best_seller,
         p.category_id,
         c.name AS category_name,
         (SELECT image_url FROM product_images
           WHERE product_id = p.id ORDER BY position LIMIT 1) AS image_url,
         COALESCE((SELECT SUM(stock) FROM product_variants
                    WHERE product_id = p.id), 0)::int AS total_stock
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       ${where}
       ORDER BY p.created_at DESC, p.id DESC`,
      params,
    );

    res.json(rows);
  } catch (err) {
    next(err);
  }
}

// GET /api/products/admin/:id
export async function getAdminProduct(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);

    if (!Number.isInteger(id)) {
      throw fail(400, "Invalid product id");
    }

    const productResult = await pool.query(
      `SELECT id, category_id, name, slug, description, price, status,
              is_new, is_best_seller
       FROM products WHERE id = $1`,
      [id],
    );

    if (productResult.rows.length === 0) {
      throw fail(404, "Product not found");
    }

    const images = await pool.query(
      `SELECT id, image_url FROM product_images
       WHERE product_id = $1 ORDER BY position`,
      [id],
    );

    const variants = await pool.query(
      `SELECT id, color_name, color_hex, size, stock
       FROM product_variants WHERE product_id = $1
       ORDER BY color_name, size`,
      [id],
    );

    res.json({
      ...productResult.rows[0],
      images: images.rows,
      variants: variants.rows,
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/products
export async function createProduct(req, res, next) {
  const urls = urlsOf(req);
  let client;

  try {
    const data = readProduct(req.body);
    await assertCategory(data.categoryId);

    const slug = await uniqueSlug(
      "products",
      slugify(data.name, "product"),
    );

    client = await pool.connect();
    await client.query("BEGIN");

    const { rows } = await client.query(
      `INSERT INTO products
         (category_id, name, slug, description, price, status, is_new, is_best_seller)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id`,
      [
        data.categoryId,
        data.name,
        slug,
        data.description,
        data.price,
        data.status,
        data.isNew,
        data.isBestSeller,
      ],
    );

    const productId = rows[0].id;

    await insertImages(client, productId, urls, 0);
    await syncVariants(client, productId, data.variants);

    await client.query("COMMIT");

    res.status(201).json({ id: productId, slug });
  } catch (err) {
    await rollback(client);
    urls.forEach(deleteUpload);
    next(err);
  } finally {
    if (client) client.release();
  }
}

// PUT /api/products/:id
export async function updateProduct(req, res, next) {
  const urls = urlsOf(req);
  let client;

  try {
    const id = parseInt(req.params.id, 10);

    if (!Number.isInteger(id)) {
      throw fail(400, "Invalid product id");
    }

    const data = readProduct(req.body);
    await assertCategory(data.categoryId);

    client = await pool.connect();
    await client.query("BEGIN");

    const found = await client.query(
      "SELECT id FROM products WHERE id = $1 FOR UPDATE",
      [id],
    );

    if (found.rows.length === 0) {
      throw fail(404, "Product not found");
    }

    const { rows: existing } = await client.query(
      `SELECT id, image_url FROM product_images
       WHERE product_id = $1 ORDER BY position`,
      [id],
    );

    // Without keepImageIds we keep every current image
    const wanted = data.keepIds ?? existing.map((i) => i.id);

    const kept = [...new Set(wanted)]
      .map((imageId) => existing.find((i) => i.id === imageId))
      .filter(Boolean);

    const removed = existing.filter((i) => !kept.includes(i));

    if (kept.length + urls.length > MAX_IMAGES) {
      throw fail(400, "Please check the highlighted fields", {
        images: `A product can have at most ${MAX_IMAGES} images`,
      });
    }

    await client.query(
      `UPDATE products
       SET category_id = $1, name = $2, description = $3, price = $4,
           status = $5, is_new = $6, is_best_seller = $7
       WHERE id = $8`,
      [
        data.categoryId,
        data.name,
        data.description,
        data.price,
        data.status,
        data.isNew,
        data.isBestSeller,
        id,
      ],
    );

    if (removed.length > 0) {
      await client.query(
        "DELETE FROM product_images WHERE id = ANY($1::int[])",
        [removed.map((i) => i.id)],
      );
    }

    for (let i = 0; i < kept.length; i++) {
      await client.query(
        "UPDATE product_images SET position = $1 WHERE id = $2",
        [i, kept[i].id],
      );
    }

    await insertImages(client, id, urls, kept.length);
    await syncVariants(client, id, data.variants);

    await client.query("COMMIT");

    // Only after the database succeeded: remove the replaced files
    removed.forEach((i) => deleteUpload(i.image_url));

    res.json({ id });
  } catch (err) {
    await rollback(client);
    urls.forEach(deleteUpload);
    next(err);
  } finally {
    if (client) client.release();
  }
}

// DELETE /api/products/:id
export async function deleteProduct(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);

    if (!Number.isInteger(id)) {
      throw fail(400, "Invalid product id");
    }

    const images = await pool.query(
      "SELECT image_url FROM product_images WHERE product_id = $1",
      [id],
    );

    // Variants and image rows go with it (CASCADE)
    const { rowCount } = await pool.query(
      "DELETE FROM products WHERE id = $1",
      [id],
    );

    if (rowCount === 0) {
      throw fail(404, "Product not found");
    }

    images.rows.forEach((i) => deleteUpload(i.image_url));

    res.status(204).end();
  } catch (err) {
    next(err);
  }
}
