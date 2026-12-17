
const { getReportByReference } = require("./reportModel");

// Get report confirmation details
const getReportConfirmation = async (req, res) => {
    try {
        const { id } = req.params;

        if (!/^\d+$/.test(id) || Number(id) < 1) {
            return res.status(400).json({
                success: false,
                message: "Invalid report ID"
            });
        }

        const report = await getReportByReference(id);

        if (!report) {
            return res.status(404).json({
                success: false,
                message: "Report not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Report confirmation retrieved successfully",
            data: {
                referenceNumber: report.reference_number,
                itemName: report.item_name,
                reportType: report.report_type,
                submissionDate: report.submission_date,
                status: report.status
            }
        });

    } catch (error) {
        console.error("Report confirmation error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve report confirmation"
        });
    }
};

module.exports = {
    getReportConfirmation
};
