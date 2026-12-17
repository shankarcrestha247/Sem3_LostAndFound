
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const itemRoutes = require("./features/item-listing/itemRoutes");
const reportRoutes = require("./features/report-submission/reportRoutes");

const app = express();
const PORT = process.env.PORT || 5000;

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

// Handle unknown routes
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "API route not found"
    });
});

app.listen(PORT, () => {
    console.log(`Lost and Found server running at http://localhost:${PORT}`);
});
