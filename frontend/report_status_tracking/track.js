const form = document.getElementById("trackForm");
const errorMessage = document.getElementById("error");
const resultSection = document.getElementById("trackResult");
const statuses = ["Open", "Pending", "Claimed"];

function showReport(report) {
  document.getElementById("rRef").textContent = report.id;
  document.getElementById("rItem").textContent = report.itemName;
  document.getElementById("rType").textContent = report.type === "found" ? "Found Item" : "Lost Item";
  document.getElementById("rDate").textContent = report.createdAt
    ? new Date(report.createdAt).toLocaleDateString()
    : "Date unavailable";

  const status = statuses.includes(report.status) ? report.status : "Open";
  const statusElement = document.getElementById("rStatus");
  statusElement.textContent = status;
  statusElement.className = `pill ${status === "Pending" ? "review" : status === "Claimed" ? "done" : ""}`;
  const level = statuses.indexOf(status);
  [...document.getElementById("steps").children].forEach((step, index) => {
    step.classList.toggle("active", index <= level);
  });
  resultSection.hidden = false;
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  errorMessage.textContent = "";
  resultSection.hidden = true;
  const reportId = document.getElementById("ref").value.trim();
  if (!/^\d{1,9}$/.test(reportId)) {
    errorMessage.textContent = "Enter the numeric report ID shown on your confirmation.";
    return;
  }

  try {
    const response = await fetch(`/api/reports/${encodeURIComponent(reportId)}`);
    const report = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(report.message || "Could not find that report.");
    showReport(report);
  } catch (error) {
    errorMessage.textContent = error.message === "Failed to fetch"
      ? "Could not reach the server. Make sure the app is running."
      : error.message;
  }
});
