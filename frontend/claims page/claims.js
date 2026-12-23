// =====================================
// API CONFIGURATION
// =====================================

const API_URL = "http://localhost:5000/api/admin/claims";

// =====================================
// GET HTML ELEMENTS
// =====================================

const totalClaims = document.getElementById("totalClaims");
const pendingClaims = document.getElementById("pendingClaims");
const reviewedClaims = document.getElementById("reviewedClaims");

const searchInput = document.getElementById("searchInput");
const statusFilter = document.getElementById("statusFilter");

const claimsTableBody = document.getElementById("claimsTableBody");
const noResults = document.getElementById("noResults");
const logoutBtn = document.getElementById("logoutBtn");

let claims = [];
// =====================================
// ESCAPE HTML
// =====================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// =====================================
// FORMAT DATE
// =====================================

function formatDate(date) {
    if (!date) return "Not available";

    const dateOnly = String(date).slice(0, 10);
    const parts = dateOnly.split("-");

    if (parts.length !== 3) return dateOnly;

    return new Date(
        Number(parts[0]),
        Number(parts[1]) - 1,
        Number(parts[2])
    ).toLocaleDateString("en-US", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

// =====================================
// GET STATUS CLASS
// =====================================

function getStatusClass(status) {

    const normalStatus = String(status || "").toLowerCase();

    if (normalStatus === "pending") return "status-pending";
    if (normalStatus === "approved") return "status-approved";
    if (normalStatus === "rejected") return "status-rejected";

    return "";
}

// =====================================
// LOAD CLAIMS FROM BACKEND
// =====================================

async function loadClaims() {

    try {

        claimsTableBody.innerHTML = `
            <tr>
                <td colspan="5" class="loading-message">
                    Loading claims...
                </td>
            </tr>
        `;

        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error(`Server error: ${response.status}`);
        }

        const result = await response.json();

        if (!result.success || !Array.isArray(result.data)) {
            throw new Error("Invalid claims response from server.");
        }

        claims = result.data;

        console.log("Claims received:", claims);

        updateSummary();
        displayClaims(claims);

    } catch (error) {

        console.error("Loading claims failed:", error);

        claimsTableBody.innerHTML = `
            <tr>
                <td colspan="5" class="loading-message">
                    Unable to load claims. Please check your backend server.
                </td>
            </tr>
        `;

        updateSummary([]);
    }
}

// =====================================
// UPDATE SUMMARY CARDS
// =====================================

function updateSummary(data = claims) {

    const total = data.length;

    const pending = data.filter(
        claim => claim.status === "Pending"
    ).length;

    const reviewed = data.filter(
        claim =>
            claim.status === "Approved" ||
            claim.status === "Rejected"
    ).length;

    totalClaims.textContent = total;
    pendingClaims.textContent = pending;
    reviewedClaims.textContent = reviewed;
}

// =====================================
// DISPLAY CLAIMS
// =====================================

function displayClaims(claimData) {

    claimsTableBody.innerHTML = "";

    if (claimData.length === 0) {

        noResults.hidden = false;
        return;
    }

    noResults.hidden = true;

    claimData.forEach(claim => {

        const row = document.createElement("tr");

        const statusClass = getStatusClass(claim.status);

        const isPending = claim.status === "Pending";

        row.innerHTML = `
            <td>
                <div class="item-information">

                    <div class="item-placeholder">
                        📦
                    </div>

                    <div>
                        <p class="item-name">
                            ${escapeHTML(claim.itemName)}
                        </p>

                        <p class="item-category">
                            Claim ID: #${escapeHTML(claim.id)}
                        </p>
                    </div>

                </div>
            </td>

            <td>
                ${escapeHTML(claim.claimant)}
            </td>

            <td>
                ${escapeHTML(formatDate(claim.date))}
            </td>

            <td>
                <span class="status-badge ${statusClass}">
                    ${escapeHTML(claim.status)}
                </span>
            </td>

            <td>
                <div class="action-buttons">

                    <button
                        type="button"
                        class="view-btn"
                        data-action="view"
                        data-id="${escapeHTML(claim.id)}">
                        View
                    </button>

                    ${isPending ? `
                        <button
                            type="button"
                            class="view-btn"
                            data-action="approve"
                            data-id="${escapeHTML(claim.id)}">
                            Approve
                        </button>

                        <button
                            type="button"
                            class="cancel-btn"
                            data-action="reject"
                            data-id="${escapeHTML(claim.id)}">
                            Reject
                        </button>
                    ` : ""}

                </div>
            </td>
        `;

        claimsTableBody.appendChild(row);
    });
}

// =====================================
// SEARCH AND FILTER CLAIMS
// =====================================

function filterClaims() {

    const searchValue =
        searchInput.value.trim().toLowerCase();

    const selectedStatus = statusFilter.value;

    const filteredClaims = claims.filter(claim => {

        const matchesSearch =
            String(claim.itemName || "")
                .toLowerCase()
                .includes(searchValue) ||

            String(claim.claimant || "")
                .toLowerCase()
                .includes(searchValue);

        const matchesStatus =
            selectedStatus === "all" ||
            claim.status === selectedStatus;

        return matchesSearch && matchesStatus;
    });

    displayClaims(filteredClaims);
}

// =====================================
// APPROVE OR REJECT CLAIM
// =====================================

async function changeClaimStatus(claimId, newStatus, button) {

    const confirmed = confirm(
        `Are you sure you want to ${newStatus.toLowerCase()} this claim?`
    );

    if (!confirmed) return;

    try {

        button.disabled = true;
        button.textContent = "Processing...";

        const response = await fetch(
            `${API_URL}/${encodeURIComponent(claimId)}/status`,
            {
                method: "PATCH",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    status: newStatus
                })
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.message || "Unable to update claim status."
            );
        }

        alert(result.message || "Claim status updated successfully.");

        await loadClaims();

    } catch (error) {

        console.error("Claim status update failed:", error);

        alert(error.message);

        button.disabled = false;

        button.textContent =
            newStatus === "Approved" ? "Approve" : "Reject";
    }
}

// =====================================
// VIEW CLAIM DETAILS
// =====================================

function viewClaimDetails(claimId) {

    const claim = claims.find(
        item => Number(item.id) === Number(claimId)
    );

    if (!claim) {
        alert("Claim details not found.");
        return;
    }

    alert(
        `Claim Details\n\n` +
        `Claim ID: ${claim.id}\n` +
        `Item: ${claim.itemName}\n` +
        `Claimant: ${claim.claimant}\n` +
        `Date: ${formatDate(claim.date)}\n` +
        `Status: ${claim.status}`
    );
}

// =====================================
// TABLE BUTTON EVENTS
// =====================================

claimsTableBody.addEventListener("click", event => {

    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const action = button.dataset.action;
    const claimId = button.dataset.id;

    if (action === "view") {
        viewClaimDetails(claimId);
    }

    if (action === "approve") {
        changeClaimStatus(claimId, "Approved", button);
    }

    if (action === "reject") {
        changeClaimStatus(claimId, "Rejected", button);
    }
});

// =====================================
// SEARCH EVENT
// =====================================

searchInput.addEventListener("input", filterClaims);

// =====================================
// STATUS FILTER EVENT
// =====================================

statusFilter.addEventListener("change", filterClaims);

// =====================================
// LOGOUT BUTTON
// =====================================

logoutBtn.addEventListener("click", () => {

    const confirmLogout = confirm(
        "Are you sure you want to log out?"
    );

    if (confirmLogout) {
        alert("Logout functionality will be connected to authentication.");
    }

});

// =====================================
// INITIALIZE CLAIMS PAGE
// =====================================

loadClaims();
