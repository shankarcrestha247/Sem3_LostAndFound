
document.addEventListener("DOMContentLoaded", function () {

    // Get report details saved during form submission
    let report = JSON.parse(
        sessionStorage.getItem("submittedReport")
    );

    // Generate a unique reference number
    function generateReferenceNumber() {
        const randomNumber = Math.floor(1000 + Math.random() * 9000);
        return "LF-" + new Date().getFullYear() + "-" + randomNumber;
    }

    // Get today's date
    function getSubmissionDate() {
        const today = new Date();

        return today.toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "long",
            year: "numeric"
        });
    }

    // Display report information
    function displayReportDetails() {

        if (!report) {
            // Demonstration data when no report has been submitted
            report = {
                referenceNumber: generateReferenceNumber(),
                itemName: "Black Bag",
                reportType: "Lost Item",
                submissionDate: getSubmissionDate(),
                status: "Pending"
            };
        }

        // Generate reference number if missing
        if (!report.referenceNumber) {
            report.referenceNumber = generateReferenceNumber();
        }

        document.getElementById("referenceNumber").textContent =
            report.referenceNumber;

        document.getElementById("itemName").textContent =
            report.itemName || "Not provided";

        document.getElementById("reportType").textContent =
            report.reportType || "Not provided";

        document.getElementById("submissionDate").textContent =
            report.submissionDate || getSubmissionDate();

        const statusElement = document.querySelector(".status");

        statusElement.textContent = report.status || "Pending";
    }

    // Display confirmation details
    displayReportDetails();

});
