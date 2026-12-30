const itemTable = document.getElementById("itemTable");
const claimTable = document.getElementById("claimTable");
const dashboardMessage = document.getElementById("dashboardMessage");
let items = [];
let claims = [];

function addCell(row, text) {
    const cell = document.createElement("td");
    cell.textContent = text || "—";
    row.appendChild(cell);
    return cell;
}

function displayItems() {
    itemTable.replaceChildren();
    if (!items.length) {
        const row = itemTable.insertRow();
        const cell = row.insertCell();
        cell.colSpan = 4;
        cell.textContent = "You have not submitted any reports yet.";
        return;
    }

    items.forEach(item => {
        const row = itemTable.insertRow();
        addCell(row, item.itemName);
        addCell(row, item.category);
        addCell(row, item.location);
        const statusCell = row.insertCell();
        const badge = document.createElement("span");
        badge.className = `status ${item.status.toLowerCase()}`;
        badge.textContent = item.status;
        statusCell.appendChild(badge);
    });
}

function displayClaims() {
    claimTable.replaceChildren();
    if (!claims.length) {
        const row = claimTable.insertRow();
        const cell = row.insertCell();
        cell.colSpan = 5;
        cell.textContent = "You have not received any claims.";
        return;
    }

    claims.forEach(claim => {
        const row = claimTable.insertRow();
        addCell(row, claim.name);
        addCell(row, claim.itemName);
        addCell(row, new Date(claim.createdAt).toLocaleDateString());
        const statusCell = row.insertCell();
        const badge = document.createElement("span");
        badge.className = `status ${claim.status.toLowerCase() === "declined" ? "rejected" : claim.status.toLowerCase()}`;
        badge.textContent = claim.status;
        statusCell.appendChild(badge);

        const actionCell = row.insertCell();
        if (claim.status !== "Pending") {
            actionCell.textContent = "No action available";
            return;
        }
        ["decline", "approve"].forEach(decision => {
            const button = document.createElement("button");
            button.className = decision === "approve" ? "approve" : "reject";
            button.textContent = decision === "approve" ? "Approve" : "Decline";
            button.dataset.claimId = claim.id;
            button.dataset.decision = decision;
            actionCell.appendChild(button);
        });
    });
}

function updateSummary() {
    document.getElementById("totalItems").textContent = items.length;
    document.getElementById("openItems").textContent =
        items.filter(item => item.status === "Open").length;
    document.getElementById("pendingClaims").textContent =
        claims.filter(claim => claim.status === "Pending").length;
    document.getElementById("claimedItems").textContent =
        items.filter(item => item.status === "Claimed").length;
}

async function loadDashboard() {
    const user = await LFSession.requireUser();
    if (!user) return;

    try {
        const headers = LFSession.authHeaders();
        const [itemsResponse, claimsResponse] = await Promise.all([
            fetch("/api/my/reports", { headers }),
            fetch("/api/my/claims", { headers }),
        ]);
        const [itemsData, claimsData] = await Promise.all([
            itemsResponse.json().catch(() => ({})),
            claimsResponse.json().catch(() => ({})),
        ]);
        if (!itemsResponse.ok) throw new Error(itemsData.message || "Could not load your reports.");
        if (!claimsResponse.ok) throw new Error(claimsData.message || "Could not load your claims.");
        if (!Array.isArray(itemsData) || !Array.isArray(claimsData)) {
            throw new Error("The server returned an unexpected response.");
        }

        items = itemsData;
        claims = claimsData.filter(claim => claim.direction === "received");
        displayItems();
        displayClaims();
        updateSummary();
        dashboardMessage.hidden = true;
    } catch (error) {
        dashboardMessage.textContent = error.message === "Failed to fetch"
            ? "Could not reach the server. Make sure the app is running."
            : error.message;
        dashboardMessage.hidden = false;
    }
}

claimTable.addEventListener("click", async event => {
    const button = event.target.closest("[data-claim-id]");
    if (!button) return;

    button.disabled = true;
    try {
        const response = await fetch(`/api/claims/${encodeURIComponent(button.dataset.claimId)}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json", ...LFSession.authHeaders() },
            body: JSON.stringify({ decision: button.dataset.decision }),
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.message || "Could not update this claim.");
        await loadDashboard();
    } catch (error) {
        dashboardMessage.textContent = error.message === "Failed to fetch"
            ? "Could not reach the server. Make sure the app is running."
            : error.message;
        dashboardMessage.hidden = false;
        button.disabled = false;
    }
});

document.getElementById("logoutBtn").addEventListener("click", () => LFSession.logout());

loadDashboard();
