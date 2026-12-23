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

app.use("/api/items", itemRoutes);
app.use("/api/item-details", itemDetailsRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/claims", claimRoutes);

// =====================================
// ERROR-HANDLING MIDDLEWARE
// Keep these AFTER all routes
// =====================================

app.use(notFound);
app.use(errorHandler);

// =====================================
// START SERVER
// =====================================

app.listen(PORT, () => {
    console.log(`Lost and Found server running at http://localhost:${PORT}`);
});
