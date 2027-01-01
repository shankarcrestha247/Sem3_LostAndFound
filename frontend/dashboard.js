const shelfItems = new Map();
const shelfReports = new Map();

function showShelfMessage(track, title, detail) {
  track.innerHTML = `<div class="shelf-empty"><b>${title}</b>${detail}</div>`;
}

function renderShelf(track, reports, type) {
  const query = document.getElementById("dashboardSearch")?.value.trim().toLowerCase() || "";
  const visibleReports = query
    ? reports.filter((report) => [report.itemName, report.category, report.location, report.description, type, report.status]
      .some((value) => String(value ?? "").toLowerCase().includes(query)))
    : reports;

  if (!visibleReports.length) {
    showShelfMessage(
      track,
      query ? "No items match your search" : type === "lost" ? "No lost items reported yet" : "No found items reported yet",
      query ? "Try a different name, category, or location." : type === "lost" ? "When a community member reports a lost item, it will appear here." : "Newly found items from the community will appear here.",
    );
    updateShelfNavigation(track);
    return;
  }
  track.innerHTML = visibleReports.map((report) => {
    shelfItems.set(`${type}:${report.id}`, report);
    const image = report.image ? LF_API + report.image : LF_PLACEHOLDER;
    const category = report.category || "Uncategorized";
    return `<article class="shelf-card">
      <img src="${lfEsc(image)}" alt="${lfEsc(report.itemName)}">
      <div class="shelf-card-copy">
        <div class="shelf-card-tags">
          <span class="shelf-card-badge ${type}">${type} · ${lfEsc(report.status)}</span>
          <span class="shelf-card-category" title="${lfEsc(category)}">${lfEsc(category)}</span>
        </div>
        <h3 class="shelf-card-title">${lfEsc(report.itemName)}</h3>
        <div class="shelf-card-meta">
          <div class="shelf-card-meta-item"><span class="shelf-card-meta-label">Location</span><span class="shelf-card-meta-value">⌖ ${lfEsc(report.location)}</span></div>
          <div class="shelf-card-meta-item"><span class="shelf-card-meta-label">Date</span><span class="shelf-card-meta-value">◷ ${lfEsc(report.date)}</span></div>
        </div>
        <button type="button" class="shelf-card-details" data-shelf-item="${lfEsc(report.id)}" data-shelf-type="${type}" aria-label="View details for ${lfEsc(report.itemName)}">View details <span aria-hidden="true">→</span></button>
      </div>
    </article>`;
  }).join("");
  updateShelfNavigation(track);
}

function updateShelfNavigation(track) {
  const buttons = document.querySelectorAll(`[data-scroll-target="${track.id}"]`);
  const previous = [...buttons].find((button) => button.dataset.direction === "-1");
  const next = [...buttons].find((button) => button.dataset.direction === "1");

  if (previous) previous.disabled = track.scrollLeft <= 1;
  if (next) next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 1;
}

async function loadShelf(trackId, endpoint, type) {
  const track = document.getElementById(trackId);
  try {
    const response = await fetch(endpoint);
    if (!response.ok) throw new Error("Could not load items");
    const reports = await response.json();
    if (!Array.isArray(reports)) throw new Error("Unexpected items response");
    shelfReports.set(type, reports);
    renderShelf(track, reports, type);
    return reports;
  } catch {
    showShelfMessage(track, "Items are temporarily unavailable", "Check your connection and refresh the dashboard.");
    updateShelfNavigation(track);
    return null;
  }
}

function filterShelves() {
  for (const [type, reports] of shelfReports) {
    const trackId = type === "lost" ? "lostShelf" : "foundShelf";
    const track = document.getElementById(trackId);
    if (!track) continue;
    track.scrollLeft = 0;
    renderShelf(track, reports, type);
  }
}

const dashboardSearchForm = document.getElementById("dashboardSearchForm");
const dashboardSearchInput = document.getElementById("dashboardSearch");
dashboardSearchInput?.addEventListener("input", filterShelves);
dashboardSearchForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  filterShelves();
});

document.querySelectorAll("[data-scroll-target]").forEach((button) => {
  button.addEventListener("click", () => {
    const track = document.getElementById(button.dataset.scrollTarget);
    if (!track) return;
    const firstCard = track.querySelector(".shelf-card");
    const gap = Number.parseFloat(getComputedStyle(track).columnGap) || 0;
    const distance = firstCard
      ? firstCard.getBoundingClientRect().width + gap
      : track.clientWidth;
    track.scrollBy({ left: distance * Number(button.dataset.direction), behavior: "smooth" });
  });
});

document.querySelectorAll(".shelf-track").forEach((track) => {
  track.addEventListener("scroll", () => updateShelfNavigation(track), { passive: true });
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
