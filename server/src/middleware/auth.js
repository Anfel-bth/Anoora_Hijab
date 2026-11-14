import jwt from "jsonwebtoken";

// Put this before any route that only admins may use
export function requireAdmin(req, res, next) {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ message: "Login required" });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.admin = { id: payload.id }; // routes after this can read req.admin
    next();
  } catch (err) {
    // Wrong signature, tampered, or expired
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}
