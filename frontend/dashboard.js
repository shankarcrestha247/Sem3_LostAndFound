const shelfItems = new Map();

function showShelfMessage(track, title, detail) {
  track.innerHTML = `<div class="shelf-empty"><b>${title}</b>${detail}</div>`;
}

function renderShelf(track, reports, type) {
  if (!reports.length) {
    showShelfMessage(
      track,
      type === "lost" ? "No lost items reported yet" : "No found items reported yet",
      type === "lost" ? "When a community member reports a lost item, it will appear here." : "Newly found items from the community will appear here.",
    );
    return;
  }
  track.innerHTML = reports.map((report) => {
    shelfItems.set(`${type}:${report.id}`, report);
    const image = report.image ? LF_API + report.image : LF_PLACEHOLDER;
    return `<article class="shelf-card">
      <button type="button" data-shelf-item="${lfEsc(report.id)}" data-shelf-type="${type}" aria-label="View ${lfEsc(report.itemName)} details">
        <img src="${lfEsc(image)}" alt="${lfEsc(report.itemName)}">
        <div class="shelf-card-copy">
          <span class="shelf-card-badge ${type}">${type} · ${lfEsc(report.status)}</span>
          <h3 class="shelf-card-title">${lfEsc(report.itemName)}</h3>
          <div class="shelf-card-meta"><span>⌖ ${lfEsc(report.location)}</span><span>${lfEsc(report.date)}</span></div>
        </div>
      </button>
    </article>`;
  }).join("");
}

async function loadShelf(trackId, endpoint, type) {
  const track = document.getElementById(trackId);
  try {
    const response = await fetch(endpoint);
    if (!response.ok) throw new Error("Could not load items");
    const reports = await response.json();
    if (!Array.isArray(reports)) throw new Error("Unexpected items response");
    renderShelf(track, reports, type);
    return reports;
  } catch {
    showShelfMessage(track, "Items are temporarily unavailable", "Check your connection and refresh the dashboard.");
    return null;
  }
}

document.querySelectorAll("[data-scroll-target]").forEach((button) => {
  button.addEventListener("click", () => {
    const track = document.getElementById(button.dataset.scrollTarget);
    if (!track) return;
    const card = track.querySelector(".shelf-card");
    const distance = card ? card.getBoundingClientRect().width + 13 : track.clientWidth * 0.8;
    track.scrollBy({ left: distance * Number(button.dataset.direction), behavior: "smooth" });
  });
});

document.querySelectorAll(".shelf-track").forEach((track) => {
  track.addEventListener("click", (event) => {
    const button = event.target.closest("[data-shelf-item]");
    if (!button) return;
    const type = button.dataset.shelfType;
    const item = shelfItems.get(`${type}:${button.dataset.shelfItem}`);
    if (item) openDetails(item, type);
  });
});

(async function initDashboard() {
  const user = await LFSession.requireUser();
  if (!user) return;
  const [lostReports, foundReports] = await Promise.all([
    loadShelf("lostShelf", "/api/reports?type=lost", "lost"),
    loadShelf("foundShelf", "/api/found", "found"),
  ]);

  if (lostReports) document.getElementById("lostCount").textContent = lostReports.length;
  if (foundReports) document.getElementById("foundCount").textContent = foundReports.length;
  if (lostReports && foundReports) {
    const allReports = [...lostReports, ...foundReports];
    document.getElementById("openCount").textContent = allReports.filter(
      (report) => String(report.status).toLowerCase() === "open",
    ).length;
  }
})();
