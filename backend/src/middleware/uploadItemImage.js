import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import multer from "multer";
import { AppError } from "../utils/AppError.js";

const uploadDirectory = fileURLToPath(new URL("../../uploads/items/", import.meta.url));
fs.mkdirSync(uploadDirectory, { recursive: true });

const extensions = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => callback(null, uploadDirectory),
  filename: (_req, file, callback) => callback(null, `${randomUUID()}${extensions[file.mimetype]}`),
});

export const uploadItemImage = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (!extensions[file.mimetype]) {
      callback(new AppError("Choose a JPG, PNG or WEBP image", 400));
      return;
    }
    callback(null, true);
  },
}).single("image");

export async function removeUploadedImage(imagePath) {
  if (typeof imagePath !== "string" || !imagePath.startsWith("/uploads/items/")) return;
  const filePath = path.join(uploadDirectory, path.basename(imagePath));
  try {
    await fs.promises.unlink(filePath);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}
