export function errorHandler(err, req, res, next) {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Invalid JSON in request body" });
  }
  if (err.code === "23505") {
    return res.status(409).json({ message: "Email already registered" });
  }

  const statusCode = err.statusCode || 500;
  if (!err.isOperational) {
    console.error(err);
  }
  res.status(statusCode).json({
    message: err.isOperational ? err.message : "Something went wrong",
  });
}
