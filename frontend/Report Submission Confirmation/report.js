
document.addEventListener("DOMContentLoaded", async function () {

    const API_URL = "http://localhost:5000/api/reports";

    // Get submitted report information from session storage
    const savedReport = JSON.parse(
        sessionStorage.getItem("submittedReport") || "null"
    );

    // Get database ID of the submitted item
    const reportId = savedReport?.id;

    // Display report information
    async function displayReportDetails() {

        if (!reportId) {
            console.error("Report ID not found in session storage.");
            return;
        }

        try {
            const response = await fetch(`${API_URL}/${reportId}`);
            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || "Unable to retrieve report");
            }

            const report = result.data;

            document.getElementById("referenceNumber").textContent =
                report.referenceNumber;

            document.getElementById("itemName").textContent =
                report.itemName || "Not provided";

            document.getElementById("reportType").textContent =
                savedReport.reportType || report.reportType || "Not available";

            const submissionDate = new Date(report.submissionDate);

            document.getElementById("submissionDate").textContent =
                submissionDate.toLocaleDateString("en-GB", {
                    day: "2-digit",
                    month: "long",
                    year: "numeric"
                });

            document.querySelector(".status").textContent =
                report.status || "Pending";

        } catch (error) {
            console.error("Confirmation error:", error);
            alert("Unable to load report confirmation details.");
        }
    }

    await displayReportDetails();

});
