// Runs when no route matched the URL
export function notFound(req, res, next) {
  res.status(404).json({ message: `Route not found: ${req.originalUrl}` });
}

// Runs when any route throws an error (4 arguments = error handler)
export function errorHandler(err, req, res, next) {
  console.error(err);
  const status = err.status || 500;
  res.status(status).json({
    message: err.message || "Something went wrong on the server",
  });
}
