
const express = require("express");
const cors = require("cors");
require("dotenv").config();

// =====================================
// IMPORT ROUTES
// =====================================

const itemRoutes = require("./features/item-listing/itemRoutes");

const itemDetailsRoutes = require("./item details/detailsRoutes");

const reportRoutes = require("./features/report-submission/reportRoutes");

const claimRoutes = require("./item and claim status management/claimRoutes");

// =====================================
// INITIALIZE EXPRESS
// =====================================

const app = express();
const PORT = process.env.PORT || 5000;

// =====================================
// MIDDLEWARE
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

// Item Listing API
app.use("/api/items", itemRoutes);

// Item Details API
app.use("/api/item-details", itemDetailsRoutes);

// Report Submission API
app.use("/api/reports", reportRoutes);

// Item and Claim Status Management API
app.use("/api/claims", claimRoutes);

// =====================================
// HANDLE UNKNOWN ROUTES
// =====================================

app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "API route not found"
    });
});

// =====================================
// START SERVER
// =====================================

app.listen(PORT, () => {
    console.log(
        `Lost and Found server running at http://localhost:${PORT}`
    );
});
