
const {
    createReport,
    getReportByReference
} = require("../models/reportModel");

// Submit a new report
const submitReport = async (req, res) => {
    try {
        const { itemName, reportType, submittedBy } = req.body;

        if (
            typeof itemName !== "string" ||
            !itemName.trim() ||
            !["Lost Item", "Found Item"].includes(reportType)
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid item name and report type are required"
            });
        }

        if (itemName.trim().length > 150) {
            return res.status(400).json({
                success: false,
                message: "Item name must not exceed 150 characters"
            });
        }

        const year = new Date().getFullYear();
        const referenceNumber = `LF-${year}-${Date.now()}`;

        const report = await createReport({
            referenceNumber,
            itemName: itemName.trim(),
            reportType,
            submittedBy
        });

        return res.status(201).json({
            success: true,
            message: "Report submitted successfully",
            data: {
                id: report.id,
                referenceNumber: report.reference_number,
                itemName: report.item_name,
                reportType: report.report_type,
                submissionDate: report.submission_date,
                status: report.status,
                submittedBy: report.submitted_by
            }
        });

    } catch (error) {
        console.error("Submit report error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to submit report"
        });
    }
};

// Get report confirmation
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
                id: report.id,
                referenceNumber: report.reference_number,
                itemName: report.item_name,
                reportType: report.report_type,
                submissionDate: report.submission_date,
                status: report.status,
                submittedBy: report.submitted_by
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
    submitReport,
    getReportConfirmation
};
