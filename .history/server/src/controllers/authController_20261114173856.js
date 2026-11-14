import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import pool from "../config/db.js";

// POST /api/auth/login   body: { email, password }
export async function login(req, res, next) {
  try {
    const email = String(req.body.email || "")
      .trim()
      .toLowerCase();
    const password = String(req.body.password || "");

    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "Email and password are required" });
    }

    const { rows } = await pool.query(
      "SELECT id, name, email, password_hash FROM admins WHERE email = $1",
      [email],
    );
    const admin = rows[0];

    // Same message for "no such email" and "wrong password",
    // so attackers can't learn which emails exist
    const valid =
      admin && (await bcrypt.compare(password, admin.password_hash));
    if (!valid) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const token = jwt.sign({ id: admin.id }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || "8h",
    });

    res.json({
      token,
      admin: { id: admin.id, name: admin.name, email: admin.email },
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/auth/me   (protected) returns the logged-in admin
export async function getMe(req, res, next) {
  try {
    const { rows } = await pool.query(
      "SELECT id, name, email FROM admins WHERE id = $1",
      [req.admin.id],
    );
    if (rows.length === 0) {
      return res.status(401).json({ message: "Admin no longer exists" });
    }
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
}
