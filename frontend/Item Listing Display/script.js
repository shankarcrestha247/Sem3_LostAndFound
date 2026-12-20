
const API_URL = "http://localhost:5000/api/items";

// =====================================
// GET HTML ELEMENTS
// =====================================

const searchInput = document.querySelector(".search");
const categoryFilter = document.querySelector("#categoryFilter");
const locationFilter = document.querySelector("#locationFilter");
const dateFilter = document.querySelector("#dateFilter");

const applyButton = document.querySelector(".apply");
const clearButton = document.querySelector(".clear");

const itemList = document.querySelector(".item-list");
const noResults = document.querySelector("#noResults");

// Modal elements
const itemModal = document.querySelector("#itemModal");
const closeModal = document.querySelector("#closeModal");
const backButton = document.querySelector("#backButton");
const foundButton = document.querySelector("#foundButton");

let items = [];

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
        month: "short",
        day: "2-digit",
        year: "numeric"
    });
}

// =====================================
// ITEM CATEGORY IMAGE
// =====================================

function getItemImage(category) {
    const images = {
        "Bag": "👜",
        "Electronics": "🎧",
        "Documents": "🪪",
        "Accessories": "🎒"
    };

    return images[category] || "📦";
}

// =====================================
// LOAD ITEMS FROM POSTGRESQL
// =====================================

async function loadItems() {
    try {
        itemList.innerHTML = "<p>Loading items...</p>";

        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error(`Server error: ${response.status}`);
        }

        const result = await response.json();

        items = Array.isArray(result.data) ? result.data : [];

        console.log("Items received from backend:", items);

        displayItems(items);

    } catch (error) {
        console.error("Loading items failed:", error);

        itemList.innerHTML =
            "<p>Unable to load items. Please check your backend server.</p>";

        noResults.style.display = "none";
    }
}

// =====================================
// GET ITEM ID
// =====================================

function getItemId(item) {

    const id = item.id ?? item.item_id;

    if (
        id === undefined ||
        id === null ||
        String(id).trim() === ""
    ) {
        return null;
    }

    const numericId = Number(id);

    if (!Number.isSafeInteger(numericId) || numericId <= 0) {
        return null;
    }

    return numericId;
}

// =====================================
// DISPLAY ITEM CARDS
// =====================================

function displayItems(itemData) {

    itemList.innerHTML = "";

    if (itemData.length === 0) {
        noResults.style.display = "block";
        return;
    }

    noResults.style.display = "none";

    itemData.forEach(item => {

        const card = document.createElement("div");

        card.className = "item-card";

        const id = getItemId(item);

        if (id !== null) {
            card.dataset.id = id;
        }

        card.innerHTML = `
            <span class="status">
                ${escapeHTML(item.status || "Open")}
            </span>

            <div class="item-image">
                ${getItemImage(item.category)}
            </div>

            <p><strong>Item:</strong>
                ${escapeHTML(item.name)}
            </p>

            <p><strong>Category:</strong>
                ${escapeHTML(item.category)}
            </p>

            <p><strong>Location:</strong>
                ${escapeHTML(item.location)}
            </p>

            <p><strong>Date:</strong>
                ${escapeHTML(formatDate(item.date))}
            </p>

            <button class="details" type="button">
                View Details
            </button>
        `;

        const detailsButton = card.querySelector(".details");

        detailsButton.addEventListener("click", () => {
            openItemDetails(item);
        });

        itemList.appendChild(card);
    });
}

// =====================================
// OPEN ITEM DETAILS PAGE
// =====================================

function openItemDetails(item) {

    console.log("Selected item:", item);

    const id = getItemId(item);

    if (id === null) {
        alert("Item ID is missing. Please check the backend response.");
        console.error("Invalid item data:", item);
        return;
    }

    const detailsURL = new URL(
        "../item%20details/item.html",
        window.location.href
    );

    detailsURL.searchParams.set("id", String(id));

    console.log("Opening item details:", detailsURL.href);

    window.location.assign(detailsURL.href);
}

// =====================================
// SEARCH AND FILTER
// =====================================

function filterItems() {

    const searchValue = searchInput.value.trim().toLowerCase();
    const categoryValue = categoryFilter.value.trim().toLowerCase();
    const locationValue = locationFilter.value.trim().toLowerCase();
    const dateValue = dateFilter.value;

    const filteredItems = items.filter(item => {

        const matchesSearch =
            String(item.name || "").toLowerCase().includes(searchValue);

        const matchesCategory =
            !categoryValue ||
            String(item.category || "").toLowerCase() === categoryValue;

        const matchesLocation =
            !locationValue ||
            String(item.location || "").toLowerCase() === locationValue;

        const matchesDate =
            !dateValue ||
            String(item.date || "").slice(0, 10) === dateValue;

        return matchesSearch &&
            matchesCategory &&
            matchesLocation &&
            matchesDate;
    });

    displayItems(filteredItems);
}

// =====================================
// APPLY FILTERS
// =====================================

applyButton.addEventListener("click", filterItems);

searchInput.addEventListener("input", filterItems);

// =====================================
// CLEAR FILTERS
// =====================================

clearButton.addEventListener("click", () => {

    searchInput.value = "";
    categoryFilter.value = "";
    locationFilter.value = "";
    dateFilter.value = "";

    displayItems(items);
});

// =====================================
// EXISTING MODAL CONTROLS
// =====================================

function closeItemModal() {
    itemModal.style.display = "none";
}

closeModal.addEventListener("click", closeItemModal);

backButton.addEventListener("click", closeItemModal);

itemModal.addEventListener("click", event => {
    if (event.target === itemModal) {
        closeItemModal();
    }
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        closeItemModal();
    }
});

// =====================================
// FOUND BUTTON
// =====================================

foundButton.addEventListener("click", () => {

    alert(
        "Thank you! Your interest in this item has been recorded for demonstration."
    );

    closeItemModal();
});

// =====================================
// INITIALIZE
// =====================================

loadItems();
