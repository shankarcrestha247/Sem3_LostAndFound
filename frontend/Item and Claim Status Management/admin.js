
const API_BASE_URL = "http://localhost:5000/api";

// Store database records
let items = [];
let claims = [];

// HTML elements
const itemTable = document.getElementById("itemTable");
const claimTable = document.getElementById("claimTable");

// Get status CSS class
function statusClass(status) {
    return status.toLowerCase();
}

// Load items from backend
async function loadItems() {
    const response = await fetch(`${API_BASE_URL}/items?limit=100`);
    const result = await response.json();

    if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to load items");
    }

    items = result.data;
}

// Load claims from backend
async function loadClaims() {
    const response = await fetch(`${API_BASE_URL}/claims`);
    const result = await response.json();

    if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to load claims");
    }

    claims = result.data;
}

// Display items
function displayItems() {
    itemTable.innerHTML = "";

    items.forEach(item => {
        const row = document.createElement("tr");

        const itemCell = document.createElement("td");
        itemCell.textContent = item.name;

        const categoryCell = document.createElement("td");
        categoryCell.textContent = item.category;

        const locationCell = document.createElement("td");
        locationCell.textContent = item.location;

        const statusCell = document.createElement("td");
        const badge = document.createElement("span");
        badge.className = `status ${statusClass(item.status)}`;
        badge.textContent = item.status;
        statusCell.appendChild(badge);

        const actionCell = document.createElement("td");
        const select = document.createElement("select");
        select.className = "item-status";
        select.dataset.id = item.id;

        ["Open", "Claimed", "Returned"].forEach(status => {
            const option = document.createElement("option");
            option.value = status;
            option.textContent = status;
            option.selected = item.status === status;
            select.appendChild(option);
        });

        const hasApprovedClaim = claims.some(
            claim => Number(claim.itemId) === Number(item.id) &&
                claim.status === "Approved"
        );

        if (hasApprovedClaim) {
            select.disabled = true;
        }

        select.addEventListener("change", async function () {
            const selectedStatus = this.value;
            const previousStatus = item.status;

            this.disabled = true;

            try {
                const response = await fetch(
                    `${API_BASE_URL}/items/${item.id}/status`,
                    {
                        method: "PATCH",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            status: selectedStatus
                        })
                    }
                );

                const result = await response.json();

                if (!response.ok || !result.success) {
                    throw new Error(result.message || "Status update failed");
                }

                item.status = result.data.status;
                alert("Item status updated successfully!");

            } catch (error) {
                item.status = previousStatus;
                alert(error.message);
            }

            displayItems();
            updateSummary();
        });

        actionCell.appendChild(select);

        row.append(
            itemCell,
            categoryCell,
            locationCell,
            statusCell,
            actionCell
        );

        itemTable.appendChild(row);
    });
}

// Display claims
function displayClaims() {
    claimTable.innerHTML = "";

    claims.forEach(claim => {
        const row = document.createElement("tr");

        const claimantCell = document.createElement("td");
        claimantCell.textContent = claim.claimant;

        const itemCell = document.createElement("td");
        itemCell.textContent = claim.itemName;

        const dateCell = document.createElement("td");
        dateCell.textContent = new Date(claim.date).toLocaleDateString();

        const statusCell = document.createElement("td");
        const badge = document.createElement("span");
        badge.className = `status ${statusClass(claim.status)}`;
        badge.textContent = claim.status;
        statusCell.appendChild(badge);

        const actionCell = document.createElement("td");

        if (claim.status === "Pending") {
            const approveButton = document.createElement("button");
            approveButton.className = "approve";
            approveButton.textContent = "Approve";

            const rejectButton = document.createElement("button");
            rejectButton.className = "reject";
            rejectButton.textContent = "Reject";

            approveButton.addEventListener("click", () => {
                changeClaimStatus(claim.id, "Approved");
            });

            rejectButton.addEventListener("click", () => {
                changeClaimStatus(claim.id, "Rejected");
            });

            actionCell.append(approveButton, rejectButton);
        } else {
            actionCell.textContent = "No action available";
        }

        row.append(
            claimantCell,
            itemCell,
            dateCell,
            statusCell,
            actionCell
        );

        claimTable.appendChild(row);
    });
}

// Approve or reject claim
async function changeClaimStatus(claimId, status) {
    const confirmed = confirm(`Are you sure you want to ${status.toLowerCase()} this claim?`);

    if (!confirmed) return;

    try {
        const response = await fetch(
            `${API_BASE_URL}/claims/${claimId}/status`,
            {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ status })
            }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Claim update failed");
        }

        alert(result.message);

        await loadDashboard();

    } catch (error) {
        alert(error.message);
    }
}

// Update summary cards
function updateSummary() {
    document.getElementById("totalItems").textContent = items.length;

    document.getElementById("openItems").textContent =
        items.filter(item => item.status === "Open").length;

    document.getElementById("pendingClaims").textContent =
        claims.filter(claim => claim.status === "Pending").length;

    document.getElementById("returnedItems").textContent =
        items.filter(item => item.status === "Returned").length;
}

// Load dashboard data
async function loadDashboard() {
    try {
        await Promise.all([
            loadItems(),
            loadClaims()
        ]);

        displayItems();
        displayClaims();
        updateSummary();

    } catch (error) {
        console.error("Dashboard loading error:", error);
        alert("Unable to load dashboard data. Please check the backend server and database.");
    }
}

// Logout demonstration
document.getElementById("logoutBtn").addEventListener("click", () => {
    alert("Logout functionality will be connected to authentication.");
});

// Initial loading
loadDashboard();
