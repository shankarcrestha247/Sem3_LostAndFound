// Image upload (multer). Files go to backend/uploads and are served at /uploads
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(__dirname, "..", "..", "uploads");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const upload = multer({
    storage: multer.diskStorage({
        destination: UPLOAD_DIR,
        filename: (req, file, cb) =>
            cb(null, Date.now() + "-" + crypto.randomBytes(4).toString("hex") + path.extname(file.originalname).toLowerCase())
    }),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) =>
        /^image\/(jpeg|png|webp|gif)$/.test(file.mimetype)
            ? cb(null, true)
            : cb(new Error("Only JPG, PNG, WEBP or GIF images are allowed"))
});

// Same as upload.single(field) but answers upload problems with a 400 in our JSON format
const singleImage = (field = "image") => (req, res, next) => {
    upload.single(field)(req, res, (error) => {
        if (!error) return next();
        const message = error.code === "LIMIT_FILE_SIZE" ? "Image must be under 5 MB" : error.message;
        return res.status(400).json({ success: false, errors: { image: message } });
    });
};

const removeFile = (file) => { if (file) fs.unlink(file.path, () => {}); };

module.exports = { UPLOAD_DIR, singleImage, removeFile };
