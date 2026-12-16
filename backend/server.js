
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const itemRoutes = require("./routes/itemRoutes");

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

// Item API routes
app.use("/api/items", itemRoutes);

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "API route not found"
    });
});

// Start server
app.listen(PORT, () => {
    console.log(
        `Lost and Found server running at http://localhost:${PORT}`
    );
});
