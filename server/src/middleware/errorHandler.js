// Runs when no route matched the URL
export function notFound(req, res, next) {
  res.status(404).json({ message: `Route not found: ${req.originalUrl}` });
}

// Runs when any route throws an error (4 arguments = error handler)
export function errorHandler(err, req, res, next) {
  console.error(err);

  // Multer errors are the user's fault (400), not the server's (500)
  if (err.name === "MulterError") {
    const message =
      err.code === "LIMIT_FILE_SIZE"
        ? "Image is too large (maximum 5 MB)"
        : err.message;
    return res.status(400).json({ message });
  }

  const status = err.status || 500;
  res.status(status).json({
    message: err.message || "Something went wrong on the server",
    // Optional per-field messages, used by the checkout form
    ...(err.errors && { errors: err.errors }),
  });
}
