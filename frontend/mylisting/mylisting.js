let allReports = [];
const cards = document.getElementById("cards");
const message = document.getElementById("listMessage");
const filter = document.getElementById("filter");
const placeholderImage = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='640' height='360' viewBox='0 0 640 360'%3E%3Crect width='640' height='360' fill='%23edf2f8'/%3E%3Cpath d='M230 220l55-60 42 44 35-35 58 65H220z' fill='%23c8d5e4'/%3E%3Ccircle cx='380' cy='115' r='24' fill='%23c8d5e4'/%3E%3C/svg%3E";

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
    const image = document.createElement("img");
    image.src = report.image || placeholderImage;
    image.alt = report.image ? `Photo of ${report.itemName}` : "No photo available";
    image.loading = "lazy";
    image.addEventListener("error", () => {
      image.src = placeholderImage;
    }, { once: true });
    const content = document.createElement("div");
    content.className = "listing-card-content";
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
    content.append(badge, title, description, info, actions);
    card.append(image, content);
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
