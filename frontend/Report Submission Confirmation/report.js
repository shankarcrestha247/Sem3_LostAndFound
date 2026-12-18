
document.addEventListener("DOMContentLoaded", async function () {

    const API_URL = "http://localhost:5000/api/reports";

    const urlParams = new URLSearchParams(window.location.search);

    const savedReport = JSON.parse(
        sessionStorage.getItem("submittedReport") || "null"
    );

    const reportId = urlParams.get("id") || savedReport?.id;

    const errorMessage = document.getElementById("errorMessage");

    async function displayReportDetails() {

        if (!reportId) {
            errorMessage.textContent =
                "Report ID is missing. Please access this page after submitting a report.";
            return;
        }

        try {
            const response = await fetch(`${API_URL}/${reportId}`);
            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || "Report not found");
            }

            const report = result.data;

            document.getElementById("referenceNumber").textContent =
                report.referenceNumber;

            document.getElementById("itemName").textContent =
                report.itemName;

            document.getElementById("reportType").textContent =
                report.reportType;

            document.getElementById("submissionDate").textContent =
                new Date(report.submissionDate).toLocaleDateString("en-GB", {
                    day: "2-digit",
                    month: "long",
                    year: "numeric"
                });

            document.querySelector(".status").textContent =
                report.status;

            sessionStorage.setItem(
                "submittedReport",
                JSON.stringify(report)
            );

            errorMessage.textContent = "";

        } catch (error) {
            console.error("Confirmation error:", error);

            errorMessage.textContent =
                "Unable to load confirmation details. Please try again.";
        }
    }

    await displayReportDetails();

});
