export function errorHandler(err, req, res, next) {
  if (err.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({ message: "Image must be 2 MB or smaller" });
  }
  if (err.code === "LIMIT_FILE_COUNT" || err.code === "LIMIT_UNEXPECTED_FILE") {
    return res.status(400).json({ message: "Upload one image using the image field" });
  }
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Invalid JSON in request body" });
  }
  if (err.type === "entity.too.large") {
    return res.status(413).json({ message: "Request is too large. Use a photo under 2 MB." });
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
