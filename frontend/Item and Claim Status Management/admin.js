
// Item and claim management demonstration data

const items = [
    {
        id: 1,
        name: "Black Bag",
        category: "Bag",
        location: "Library",
        status: "Open"
    },
    {
        id: 2,
        name: "AirPods",
        category: "Electronics",
        location: "Cafeteria",
        status: "Open"
    },
    {
        id: 3,
        name: "Student ID Card",
        category: "Documents",
        location: "Block B",
        status: "Returned"
    }
];

const claims = [
    {
        id: 1,
        claimant: "John",
        itemId: 1,
        itemName: "Black Bag",
        date: "2026-12-14",
        status: "Pending"
    },
    {
        id: 2,
        claimant: "Sarah",
        itemId: 2,
        itemName: "AirPods",
        date: "2026-12-14",
        status: "Pending"
    }
];

// HTML elements
const itemTable = document.getElementById("itemTable");
const claimTable = document.getElementById("claimTable");

// Get status CSS class
function statusClass(status) {
    return status.toLowerCase();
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

        // Prevent reopening an item while it has an approved claim
        const hasApprovedClaim = claims.some(
            claim => claim.itemId === item.id &&
                claim.status === "Approved"
        );

        if (hasApprovedClaim) {
            select.disabled = true;
        }

        select.addEventListener("change", function () {
            const selectedItem = items.find(
                current => current.id === Number(this.dataset.id)
            );

            if (selectedItem) {
                selectedItem.status = this.value;
                displayItems();
                updateSummary();
            }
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

// Display claim requests
function displayClaims() {
    claimTable.innerHTML = "";

    claims.forEach(claim => {
        const row = document.createElement("tr");

        const claimantCell = document.createElement("td");
        claimantCell.textContent = claim.claimant;

        const itemCell = document.createElement("td");
        itemCell.textContent = claim.itemName;

        const dateCell = document.createElement("td");
        dateCell.textContent = claim.date;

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
                approveClaim(claim.id);
            });

            rejectButton.addEventListener("click", () => {
                rejectClaim(claim.id);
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

// Approve claim
function approveClaim(claimId) {
    const claim = claims.find(c => c.id === claimId);

    if (!claim || claim.status !== "Pending") return;

    const item = items.find(i => i.id === claim.itemId);

    if (!item || item.status !== "Open") {
        alert("This item is no longer available.");
        return;
    }

    const alreadyApproved = claims.some(
        c => c.itemId === claim.itemId &&
            c.status === "Approved"
    );

    if (alreadyApproved) {
        alert("Another claim has already been approved for this item.");
        return;
    }

    claim.status = "Approved";
    item.status = "Claimed";

    alert("Claim approved successfully!");

    displayItems();
    displayClaims();
    updateSummary();
}

// Reject claim
function rejectClaim(claimId) {
    const claim = claims.find(c => c.id === claimId);

    if (!claim || claim.status !== "Pending") return;

    claim.status = "Rejected";

    alert("Claim rejected successfully!");

    displayClaims();
    updateSummary();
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

// Logout demonstration
document.getElementById("logoutBtn").addEventListener("click", () => {
    alert("Logout functionality will be connected to authentication.");
});

// Initial display
displayItems();
displayClaims();
updateSummary();
