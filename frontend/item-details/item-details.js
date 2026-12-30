async function loadItemDetails() {
  const message = document.getElementById("detailMessage");
  const id = new URLSearchParams(location.search).get("id");
  if (!/^\d{1,9}$/.test(id || "")) {
    message.textContent = "Open this page with a valid report ID, for example ?id=12.";
    return;
  }

  try {
    const response = await fetch(`/api/reports/${encodeURIComponent(id)}`);
    const report = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(report.message || "Could not load this report.");
    message.textContent = "Report loaded. Choose an action in the details dialog.";
    document.title = `${report.itemName} | Lost & Found`;
    openDetails(report, report.type);
  } catch (error) {
    message.textContent = error.message === "Failed to fetch"
      ? "Could not reach the server. Make sure the app is running."
      : error.message;
  }
}

loadItemDetails();
