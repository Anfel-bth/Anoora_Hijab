import "dotenv/config";
import pool from "../config/db.js";

const categories = [
  {
    name: "Chiffon hijabs",
    slug: "chiffon-hijabs",
    description: "Light, flowing and soft.",
  },
  {
    name: "Jersey hijabs",
    slug: "jersey-hijabs",
    description: "Stretchy and easy for every day.",
  },
  {
    name: "Cotton hijabs",
    slug: "cotton-hijabs",
    description: "Breathable and gentle on the skin.",
  },
  {
    name: "Satin hijabs",
    slug: "satin-hijabs",
    description: "A smooth, elegant shine.",
  },
];

const colors = [
  { name: "Blush", hex: "#e8a0a8" },
  { name: "Sand", hex: "#d9c4a0" },
  { name: "Sage", hex: "#b8c9b5" },
];

const sizes = ["S", "M", "L"];

const products = [
  {
    name: "Silk Chiffon Hijab",
    slug: "silk-chiffon-hijab",
    category: "chiffon-hijabs",
    price: 1800,
    status: "active",
    is_new: true,
    is_best_seller: false,
  },
  {
    name: "Pleated Chiffon Hijab",
    slug: "pleated-chiffon-hijab",
    category: "chiffon-hijabs",
    price: 2200,
    status: "active",
    is_new: false,
    is_best_seller: true,
  },
  {
    name: "Everyday Jersey Hijab",
    slug: "everyday-jersey-hijab",
    category: "jersey-hijabs",
    price: 1500,
    status: "active",
    is_new: true,
    is_best_seller: false,
  },
  {
    name: "Instant Jersey Hijab",
    slug: "instant-jersey-hijab",
    category: "jersey-hijabs",
    price: 1700,
    status: "draft",
    is_new: false,
    is_best_seller: false,
  },
  {
    name: "Soft Cotton Hijab",
    slug: "soft-cotton-hijab",
    category: "cotton-hijabs",
    price: 1400,
    status: "active",
    is_new: true,
    is_best_seller: false,
  },
  {
    name: "Printed Cotton Hijab",
    slug: "printed-cotton-hijab",
    category: "cotton-hijabs",
    price: 1600,
    status: "out_of_stock",
    is_new: false,
    is_best_seller: false,
  },
  {
    name: "Satin Silk Hijab",
    slug: "satin-silk-hijab",
    category: "satin-hijabs",
    price: 2400,
    status: "active",
    is_new: false,
    is_best_seller: true,
  },
  {
    name: "Modal Satin Hijab",
    slug: "modal-satin-hijab",
    category: "satin-hijabs",
    price: 2000,
    status: "active",
    is_new: true,
    is_best_seller: false,
  },
];

async function seed() {
  try {
    // 1. Categories (upsert: insert, or update if the slug already exists)
    const categoryIds = {};
    for (const c of categories) {
      const { rows } = await pool.query(
        `INSERT INTO categories (name, slug, description)
         VALUES ($1, $2, $3)
         ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name
         RETURNING id`,
        [c.name, c.slug, c.description],
      );
      categoryIds[c.slug] = rows[0].id;
    }

    // 2. Products and their variants
    for (const p of products) {
      const { rows } = await pool.query(
        `INSERT INTO products
           (category_id, name, slug, description, price, status, is_new, is_best_seller)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name
         RETURNING id`,
        [
          categoryIds[p.category],
          p.name,
          p.slug,
          `${p.name}: a soft, modest hijab made for every day.`,
          p.price,
          p.status,
          p.is_new,
          p.is_best_seller,
        ],
      );
      const productId = rows[0].id;
      const stock = p.status === "out_of_stock" ? 0 : 10;

      for (const color of colors) {
        for (const size of sizes) {
          await pool.query(
            `INSERT INTO product_variants (product_id, color_name, color_hex, size, stock)
             VALUES ($1, $2, $3, $4, $5)
             ON CONFLICT (product_id, color_name, size) DO NOTHING`,
            [productId, color.name, color.hex, size, stock],
          );
        }
      }
    }

    const counts = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM categories)       AS categories,
        (SELECT COUNT(*) FROM products)         AS products,
        (SELECT COUNT(*) FROM product_variants) AS variants
    `);
    console.log("Seed complete:", counts.rows[0]);
  } catch (err) {
    console.error("Seed failed:", err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

seed();
