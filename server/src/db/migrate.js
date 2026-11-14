import "dotenv/config";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import pool from "../config/db.js";

// ES modules have no __dirname, so we rebuild it
const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function migrate() {
  try {
    const sql = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8");

    console.log("Running schema.sql ...");
    await pool.query(sql);
    console.log("Schema applied.");

    const { rows } = await pool.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
      ORDER BY table_name
    `);
    console.log("\nTables in database:");
    rows.forEach((r) => console.log(" -", r.table_name));
  } catch (err) {
    console.error("Migration failed:", err.message);
    process.exitCode = 1;
  } finally {
    await pool.end(); // close connections so the script can exit
  }
}

migrate();
