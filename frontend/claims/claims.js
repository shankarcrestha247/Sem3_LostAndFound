const message = document.getElementById("claimsMessage");
const list = document.getElementById("claimsList");
const filter = document.getElementById("claimFilter");
const reportId = new URLSearchParams(location.search).get("itemId");
let claims = [];

if (reportId) {
  filter.value = "received";
  document.querySelector(".claims-toolbar h2").textContent = "Claims for this report";
  document.querySelector(".claims-toolbar p").textContent = "Review incoming claims for this report.";
}

const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
const formatDate = (value) => value ? new Date(value).toLocaleString() : "Date unavailable";
const imageUrl = (value) => !value ? "" : /^(https?:|data:|blob:)/i.test(value) ? value : `${location.origin}${value.startsWith("/") ? "" : "/"}${value}`;

function renderClaims() {
  const reportClaims = claims.filter((claim) => !reportId || String(claim.itemId) === reportId);
  const visible = reportClaims.filter((claim) => filter.value === "all" || claim.direction === filter.value);
  list.innerHTML = visible.map((claim) => `
    <article class="claim-card">
      <div class="claim-main">
        <div class="claim-topline">
          <span class="claim-direction ${esc(claim.direction)}">${claim.direction === "received" ? "Received" : "Submitted"}</span>
          <span class="claim-status ${esc(claim.status.toLowerCase())}">${esc(claim.status)}</span>
        </div>
        <h3>${esc(claim.itemName)}</h3>
        <p class="claim-byline">${claim.direction === "received" ? `From ${esc(claim.name)}` : `Your ${claim.itemType === "lost" ? "finder report" : "ownership claim"}`} · ${esc(formatDate(claim.createdAt))}</p>
        <p class="claim-answer">${esc(claim.answer)}</p>
        ${claim.email ? `<p class="claim-byline">Contact: ${esc(claim.email)}</p>` : ""}
        ${claim.image ? `<img class="claim-photo" src="${esc(imageUrl(claim.image))}" alt="Photo attached to the claim">` : ""}
      </div>
      ${claim.direction === "received" && claim.status === "Pending" ? `<div class="claim-actions"><button class="claim-decline" type="button" data-decision="decline" data-id="${esc(claim.id)}">Decline</button><button class="claim-approve" type="button" data-decision="approve" data-id="${esc(claim.id)}">Approve</button></div>` : ""}
    </article>`).join("");
  if (!visible.length) {
    const title = reportId ? "No claims for this report yet" : claims.length ? "Nothing in this view" : "No claims yet";
    const description = reportId
      ? "Claims submitted for this report will appear here."
      : claims.length ? "Choose another filter to see your claim activity." : "Claims you receive or submit will appear here.";
    list.innerHTML = `<div class="claim-empty"><h3>${title}</h3><p>${description}</p></div>`;
  }
  message.hidden = true;
}

async function loadClaims() {
  const user = await LFSession.requireUser();
  if (!user) return;
  try {
    const response = await fetch("/api/my/claims", { headers: LFSession.authHeaders() });
    const data = await response.json().catch(() => []);
    if (!response.ok) throw new Error(data.message || "Could not load your claims.");
    claims = Array.isArray(data) ? data : [];
    renderClaims();
  } catch (error) {
    message.hidden = false;
    message.textContent = error.message === "Failed to fetch" ? "Could not reach the server. Make sure the app is running." : error.message;
    message.classList.add("error");
  }
}

filter.addEventListener("change", renderClaims);
list.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-decision]");
  if (!button) return;
  const buttons = list.querySelectorAll(`[data-id="${CSS.escape(button.dataset.id)}"]`);
  buttons.forEach((entry) => { entry.disabled = true; });
  try {
    const response = await fetch(`/api/claims/${encodeURIComponent(button.dataset.id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...LFSession.authHeaders() },
      body: JSON.stringify({ decision: button.dataset.decision }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || "Could not update this claim.");
    document.dispatchEvent(new Event("lf-notifications-read-change"));
    await loadClaims();
  } catch (error) {
    message.hidden = false;
    message.hidden = false;
    message.classList.add("error");
    message.textContent = error.message;
    buttons.forEach((entry) => { entry.disabled = false; });
  }
});

loadClaims();
