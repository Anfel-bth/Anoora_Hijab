// '/uploads/abc.jpg' -> 'http://localhost:5000/uploads/abc.jpg'
export function imageUrl(path) {
  if (!path) return null;
  if (path.startsWith("http")) return path;
  return `${import.meta.env.VITE_API_URL}${path}`;
}
