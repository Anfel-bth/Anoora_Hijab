import pool from "../config/db.js";
import { deleteUpload } from "../utils/files.js";

function fail(status, message, errors) {
  const error = new Error(message);
  error.status = status;
  if (errors) error.errors = errors;
  return error;
}

// "Chiffon Hijabs!" -> "chiffon-hijabs"   ("Été" -> "ete")
function slugify(text) {
  return (
    String(text)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "category"
  );
}

// Adds -2, -3 ... until the slug is free
async function uniqueSlug(base, excludeId = null) {
  let slug = base;
  let n = 2;
  while (true) {
    const { rows } = await pool.query(
      "SELECT 1 FROM categories WHERE slug = $1 AND ($2::int IS NULL OR id <> $2)",
      [slug, excludeId],
    );
    if (rows.length === 0) return slug;
    slug = `${base}-${n++}`;
  }
}

// Validates the fields (they arrive as JSON or as multipart form text)
function readFields(body = {}) {
  const name = String(body.name || "").trim();
  if (name.length < 1 || name.length > 100) {
    throw fail(400, "Please check the highlighted fields", {
      name: "Category name is required (max 100 characters)",
    });
  }
  const description =
    String(body.description || "")
      .trim()
      .slice(0, 500) || null;

  let isActive;
  if (body.is_active !== undefined) {
    isActive = body.is_active === true || body.is_active === "true";
  }
  return { name, description, isActive };
}

const uploadedUrl = (req) =>
  req.file ? `/uploads/${req.file.filename}` : null;

// GET /api/categories  (public: active categories + active product count)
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

// GET /api/categories/admin/all  (admin: every category, every product)
export async function getAdminCategories(req, res, next) {
  try {
    const { rows } = await pool.query(`
      SELECT
        c.id, c.name, c.slug, c.description, c.image_url, c.is_active,
        COUNT(p.id)::int AS product_count
      FROM categories c
      LEFT JOIN products p ON p.category_id = c.id
      GROUP BY c.id
      ORDER BY c.id
    `);
    res.json(rows);
  } catch (err) {
    next(err);
  }
}

// POST /api/categories  (admin)  multipart: name, description, image
export async function createCategory(req, res, next) {
  try {
    const { name, description, isActive } = readFields(req.body);
    const slug = await uniqueSlug(slugify(name));

    const { rows } = await pool.query(
      `INSERT INTO categories (name, slug, description, image_url, is_active)
       VALUES ($1, $2, $3, $4, COALESCE($5, TRUE))
       RETURNING id, name, slug, description, image_url, is_active`,
      [name, slug, description, uploadedUrl(req), isActive],
    );
    res.status(201).json({ ...rows[0], product_count: 0 });
  } catch (err) {
    deleteUpload(uploadedUrl(req)); // don't keep an image for a failed request
    next(err);
  }
}

// PUT /api/categories/:id  (admin)
// multipart: name, description, is_active, image (new), removeImage ("true")
export async function updateCategory(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isInteger(id)) throw fail(400, "Invalid category id");

    const { name, description, isActive } = readFields(req.body);

    const existing = await pool.query(
      "SELECT image_url FROM categories WHERE id = $1",
      [id],
    );
    if (existing.rows.length === 0) throw fail(404, "Category not found");
    const oldImage = existing.rows[0].image_url;

    let image = oldImage;
    if (req.file) image = uploadedUrl(req);
    else if (req.body?.removeImage === "true") image = null;

    const { rows } = await pool.query(
      `UPDATE categories
       SET name = $1, description = $2, image_url = $3,
           is_active = COALESCE($4, is_active)
       WHERE id = $5
       RETURNING id, name, slug, description, image_url, is_active`,
      [name, description, image, isActive, id],
    );

    if (image !== oldImage) deleteUpload(oldImage); // only after the DB succeeded
    res.json(rows[0]);
  } catch (err) {
    deleteUpload(uploadedUrl(req));
    next(err);
  }
}

// DELETE /api/categories/:id  (admin)
export async function deleteCategory(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isInteger(id)) throw fail(400, "Invalid category id");

    const { rows } = await pool.query(
      "DELETE FROM categories WHERE id = $1 RETURNING image_url",
      [id],
    );
    if (rows.length === 0) throw fail(404, "Category not found");

    deleteUpload(rows[0].image_url);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
}
