const reports = JSON.parse(localStorage.getItem("reports")) || [
  { ref: "LF-2026-1234", item: "Black Bag", type: "Lost Item", date: "15 January 2026", status: "Pending" },
  { ref: "LF-2026-1235", item: "Blue Wallet", type: "Found Item", date: "20 January 2026", status: "Under Review" },
  { ref: "LF-2026-1236", item: "House Keys", type: "Lost Item", date: "2 February 2026", status: "Resolved" }
];
localStorage.setItem("reports", JSON.stringify(reports));

const $ = id => document.getElementById(id);
const stages = ["Pending", "Under Review", "Resolved"];

function showReport(report) {
  $("rRef").textContent = report.ref;
  $("rItem").textContent = report.item;
  $("rType").textContent = report.type;
  $("rDate").textContent = report.date;
  $("rStatus").textContent = report.status;
  $("rStatus").className = "pill " + (report.status === "Under Review" ? "review" : report.status === "Resolved" ? "done" : "");
  // Steps up to the current stage are highlighted
  const level = stages.indexOf(report.status);
  [...$("steps").children].forEach((step, i) => step.classList.toggle("active", i <= level));
}

$("trackForm").onsubmit = event => {
  event.preventDefault();
  const ref = $("ref").value.trim().toUpperCase();
  const report = reports.find(r => r.ref === ref);
  $("error").textContent = report ? "" : "No report found with that reference number.";
  if (report) showReport(report);
};

showReport(reports[0]);