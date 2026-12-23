
const {
    getItemDetailsById
} = require("../models/detailsModel");

// =====================================
// GET ITEM DETAILS BY ID
// =====================================

const getItemDetails = async (req, res) => {
    try {
        const { id } = req.params;

        // Validate item ID
        if (!/^\d+$/.test(id) || Number(id) < 1) {
            return res.status(400).json({
                success: false,
                message: "Invalid item ID"
            });
        }

        // Retrieve item from database
        const item = await getItemDetailsById(id);

        // Check if item exists
        if (!item) {
            return res.status(404).json({
                success: false,
                message: "Item not found"
            });
        }

        // Send item details
        return res.status(200).json({
            success: true,
            message: "Item details retrieved successfully",
            data: item
        });

    } catch (error) {
        console.error("Get item details error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve item details"
        });
    }
};

// =====================================
// EXPORT CONTROLLER
// =====================================

module.exports = {
    getItemDetails
};
