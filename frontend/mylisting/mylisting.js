let allReports = [];
const cards = document.getElementById("cards");
const message = document.getElementById("listMessage");
const filter = document.getElementById("filter");

function renderReports() {
  const visible = allReports.filter((report) => !filter.value || report.type === filter.value);
  cards.replaceChildren();
  if (!visible.length) {
    message.textContent = allReports.length
      ? "There are no reports in this filter. Choose another option to see your other reports."
      : "You haven’t submitted any reports yet. Use Report Item when you need to add one.";
    message.hidden = false;
    return;
  }
  message.hidden = true;
  visible.forEach((report) => {
    const card = document.createElement("article");
    card.className = "listing-card";
    const badge = document.createElement("span");
    badge.className = `listing-badge ${report.type}`;
    badge.textContent = `${report.type} · ${report.status}`;
    const title = document.createElement("h2");
    title.textContent = report.itemName;
    const description = document.createElement("p");
    description.textContent = report.description;
    const info = document.createElement("dl");
    [["Category", report.category], ["Location", report.location], ["Date", report.date], ["Reference", report.id]].forEach(([label, value]) => {
      const row = document.createElement("div");
      const dt = document.createElement("dt"); dt.textContent = label;
      const dd = document.createElement("dd"); dd.textContent = value || "—";
      row.append(dt, dd); info.append(row);
    });
    const actions = document.createElement("div");
    actions.className = "listing-actions";
    const viewClaims = document.createElement("a");
    viewClaims.href = `../claims/claims.html?itemId=${encodeURIComponent(report.id)}`;
    viewClaims.className = "listing-claims-link";
    viewClaims.textContent = "View claims";
    actions.append(viewClaims);
    card.append(badge, title, description, info, actions);
    cards.append(card);
  });
}

filter.addEventListener("change", renderReports);

(async function initListings() {
  const user = await LFSession.requireUser();
  if (!user) return;
  try {
    const response = await fetch("/api/my/reports", { headers: LFSession.authHeaders() });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || "Could not load your reports.");
    allReports = data;
    renderReports();
  } catch (error) {
    message.textContent = error.message === "Failed to fetch"
      ? "Could not reach the server. Make sure the app is running and try again."
      : error.message;
  }
})();
