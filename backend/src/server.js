
const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();

// =====================================
// IMPORT ROUTES
// =====================================

const lostFoundRoutes = require("./routes/lostFoundRoutes");
const verificationRoutes = require("./routes/verificationRoutes");
const passwordResetRoutes = require("./routes/passwordResetRoutes");
const downloadRoutes = require("./routes/downloadRoutes");

// =====================================
// IMPORT MIDDLEWARE
// =====================================

const notFound = require("./middleware/notFound");
const errorHandler = require("./middleware/errorHandler");
const { UPLOAD_DIR } = require("./middleware/upload");

// =====================================
// INITIALIZE EXPRESS
// =====================================

const app = express();
app.use('/manage-users', express.static(require('path').join(__dirname, '../../frontend/manage-users')));
app.use('/api/admin/users', require('./routes/userRoutes'));
const PORT = process.env.PORT || 5000;

// =====================================
// GLOBAL MIDDLEWARE
// =====================================

// The download page reads these headers to name the saved file
app.use(cors({ exposedHeaders: ["Content-Disposition", "X-Row-Count"] }));
app.use(express.json());

// Uploaded photos and the frontend pages (so http://localhost:5000/lost-found/index.html works)
app.use("/uploads", express.static(UPLOAD_DIR));
app.use(express.static(path.join(__dirname, "..", "..", "frontend")));

// =====================================
// HOME ROUTE
// =====================================

app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Lost and Found Backend is Running!"
    });
});

// =====================================
// API ROUTES
// =====================================

// Lost and found report submission + listings
app.use("/api/lost-found", lostFoundRoutes);

// Private ownership verification (question + claim)
app.use("/api/verification", verificationRoutes);

// Forgot password (login's own routes share the /api/auth prefix)
app.use("/api/auth", passwordResetRoutes);

// Download reports
app.use("/api/downloads", downloadRoutes);

// =====================================
// ERROR-HANDLING MIDDLEWARE
// =====================================

app.use(notFound);
app.use(errorHandler);

// =====================================
// START SERVER
// =====================================

if (require.main === module) {
    app.listen(PORT, () => {
        console.log(
            `Lost and Found server running at http://localhost:${PORT}`
        );
    });
}

module.exports = app;
