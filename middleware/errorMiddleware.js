export function notFoundMiddleware(req, res, next) {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
}

export function errorMiddleware(err, req, res, _next) {
  console.error(err);
  const status = err.statusCode || err.status || 500;
  const message = [err.message, err.error?.description, err.description]
    .find(value => typeof value === "string" && value.trim()) || "Internal server error";
  res.status(status).json({
    success: false,
    message,
    ...(process.env.NODE_ENV !== "production" && { stack: err.stack })
  });
}
