import "dotenv/config";
import readline from "readline/promises";
import bcrypt from "bcrypt";
import pool from "../config/db.js";

async function createAdmin() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  try {
    const name = (await rl.question("Name: ")).trim();
    const email = (await rl.question("Email: ")).trim().toLowerCase();
    const password = await rl.question("Password (min 8 characters): ");

    if (!name || !email.includes("@")) {
      throw new Error("Please enter a name and a valid email");
    }
    if (password.length < 8) {
      throw new Error("Password must be at least 8 characters");
    }

    // 12 = cost factor: how slow (and therefore how hard to brute-force) the hash is
    const hash = await bcrypt.hash(password, 12);

    await pool.query(
      `INSERT INTO admins (name, email, password_hash)
       VALUES ($1, $2, $3)
       ON CONFLICT (email)
       DO UPDATE SET name = EXCLUDED.name, password_hash = EXCLUDED.password_hash`,
      [name, email, hash],
    );

    console.log(`\nAdmin saved: ${email}`);
  } catch (err) {
    console.error("Failed:", err.message);
    process.exitCode = 1;
  } finally {
    rl.close();
    await pool.end();
  }
}

createAdmin();
