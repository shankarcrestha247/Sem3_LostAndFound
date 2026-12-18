
const express = require("express");
const cors = require("cors");
require("dotenv").config();

// Import routes
const itemRoutes = require("./features/item-listing/itemRoutes");
const reportRoutes = require("./features/report-submission/reportRoutes");
const claimRoutes = require("./features/item and claim status management/claimRoutes");

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Home route
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Lost and Found Backend is Running!"
    });
});

// Item Listing API
app.use("/api/items", itemRoutes);

// Report Submission Confirmation API
app.use("/api/reports", reportRoutes);

// Item and Claim Status Management API
app.use("/api/claims", claimRoutes);

// Handle unknown routes
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "API route not found"
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`Lost and Found server running at http://localhost:${PORT}`);
});
