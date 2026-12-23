
const express = require("express");
const cors = require("cors");
require("dotenv").config();

// =====================================
// IMPORT ROUTES
// =====================================

const itemRoutes = require("./routes/itemRoutes");
const itemDetailsRoutes = require("./routes/detailsRoutes");
const reportRoutes = require("./routes/reportRoutes");
const claimRoutes = require("./routes/claimRoutes");
const adminClaimsRoutes = require("./routes/adminClaimsRoutes");

// =====================================
// IMPORT MIDDLEWARE
// =====================================

const notFound = require("./middleware/notFound");
const errorHandler = require("./middleware/errorHandler");

// =====================================
// INITIALIZE EXPRESS
// =====================================

const app = express();
const PORT = process.env.PORT || 5000;

// =====================================
// GLOBAL MIDDLEWARE
// =====================================

app.use(cors());
app.use(express.json());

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

// Item Listing
app.use("/api/items", itemRoutes);

// Item Details
app.use("/api/item-details", itemDetailsRoutes);

// Report Submission
app.use("/api/reports", reportRoutes);

// Existing Item and Claim Status Management
app.use("/api/claims", claimRoutes);

// Separate Admin Claims Page
app.use("/api/admin/claims", adminClaimsRoutes);

// =====================================
// ERROR-HANDLING MIDDLEWARE
// =====================================

app.use(notFound);
app.use(errorHandler);

// =====================================
// START SERVER
// =====================================

app.listen(PORT, () => {
    console.log(
        `Lost and Found server running at http://localhost:${PORT}`
    );
});
