import pool from "../config/db.js";

// Table names go into the SQL text, so only allow known ones
const TABLES = new Set(["categories", "products"]);

// "Chiffon Hijabs!" -> "chiffon-hijabs"   ("Été" -> "ete")
export function slugify(text, fallback = "item") {
  return (
    String(text)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || fallback
  );
}

// Adds -2, -3 ... until the slug is free in that table
export async function uniqueSlug(table, base, excludeId = null) {
  if (!TABLES.has(table)) throw new Error("Invalid table for slug");

  let slug = base;
  let n = 2;
  while (true) {
    const { rows } = await pool.query(
      `SELECT 1 FROM ${table} WHERE slug = $1 AND ($2::int IS NULL OR id <> $2)`,
      [slug, excludeId],
    );
    if (rows.length === 0) return slug;
    slug = `${base}-${n++}`;
  }
}
