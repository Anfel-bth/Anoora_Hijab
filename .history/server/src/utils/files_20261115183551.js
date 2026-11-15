import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOAD_DIR = path.join(__dirname, "../../uploads");

// '/uploads/abc.jpg' -> deletes server/uploads/abc.jpg
export function deleteUpload(url) {
  if (!url || !url.startsWith("/uploads/")) return;
  // basename strips any folders, so '/uploads/../.env' can never escape
  const file = path.join(UPLOAD_DIR, path.basename(url));
  fs.unlink(file, () => {}); // ignore "file not found"
}
