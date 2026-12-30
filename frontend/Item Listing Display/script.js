
// Backend API URL
const API_URL = "/api/items";

// Get HTML elements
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

// Store items retrieved from PostgreSQL
let items = [];
let selectedItem = null;

// Escape HTML to safely display database values
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// Format date without changing the calendar day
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

// Select an emoji based on category
function getItemImage(category) {
    const images = {
        "Bag": "👜",
        "Electronics": "🎧",
        "Documents": "🪪",
        "Accessories": "🎒"
    };

    return images[category] || "📦";
}

// Load items from PostgreSQL
async function loadItems() {
    try {
        itemList.innerHTML = "<p>Loading items...</p>";

        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Unable to retrieve items");
        }

        const result = await response.json();

        const rawItems = result.items || result.data || (Array.isArray(result) ? result : []);
        items = rawItems.map(item => ({
            ...item,
            name: item.name || item.title || "Unnamed item"
        }));

        displayItems(items);

    } catch (error) {
        console.error("Loading items failed:", error);

        itemList.innerHTML =
            "<p>Unable to load items. Please check your backend server.</p>";
    }
}

// Display item cards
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

        card.dataset.id = item.id;
        card.dataset.date = String(item.date).slice(0, 10);
        card.dataset.description =
            item.description || "No description available.";

        const image = getItemImage(item.category);

        card.innerHTML = `
            <span class="status">${escapeHTML(item.status || "Open")}</span>

            <div class="item-image">${image}</div>

            <p><strong>Item:</strong> ${escapeHTML(item.name)}</p>
            <p><strong>Category:</strong> ${escapeHTML(item.category)}</p>
            <p><strong>Location:</strong> ${escapeHTML(item.location)}</p>
            <p><strong>Date:</strong> ${escapeHTML(formatDate(item.date))}</p>

            <button class="details">View Details</button>
        `;

        card.querySelector(".details").addEventListener("click", () => {
            openItemDetails(item);
        });

        itemList.appendChild(card);
    });
}

// Search and filter items
function filterItems() {
    const searchValue = searchInput.value.trim().toLowerCase();
    const categoryValue = categoryFilter.value.trim().toLowerCase();
    const locationValue = locationFilter.value.trim().toLowerCase();
    const dateValue = dateFilter.value;

    const filteredItems = items.filter(item => {
        const matchesSearch =
            item.name.toLowerCase().includes(searchValue);

        const matchesCategory =
            !categoryValue ||
            item.category.toLowerCase() === categoryValue;

        const matchesLocation =
            !locationValue ||
            item.location.toLowerCase() === locationValue;

        const matchesDate =
            !dateValue ||
            String(item.date).slice(0, 10) === dateValue;

        return matchesSearch &&
            matchesCategory &&
            matchesLocation &&
            matchesDate;
    });

    displayItems(filteredItems);
}

// Apply filters
applyButton.addEventListener("click", filterItems);

// Search while typing
searchInput.addEventListener("input", filterItems);

// Clear filters
clearButton.addEventListener("click", () => {
    searchInput.value = "";
    categoryFilter.value = "";
    locationFilter.value = "";
    dateFilter.value = "";

    displayItems(items);
});

// Open item details
function openItemDetails(item) {
    selectedItem = item;
    document.querySelector("#modalId").textContent =
        String(item.id);

    document.querySelector("#modalName").textContent = item.name;

    document.querySelector("#modalType").textContent =
        item.type || "Item";

    document.querySelector("#modalCategory").textContent =
        item.category;

    document.querySelector("#modalLocation").textContent =
        item.location;

    document.querySelector("#modalDate").textContent =
        formatDate(item.date);

    document.querySelector("#modalStatus").textContent =
        item.status || "Open";

    document.querySelector("#modalImage").textContent =
        getItemImage(item.category);

    document.querySelector("#modalDescription").textContent =
        item.description || "No description available.";

    itemModal.style.display = "flex";
}

// Close modal
function closeItemModal() {
    itemModal.style.display = "none";
}

closeModal.addEventListener("click", closeItemModal);
backButton.addEventListener("click", closeItemModal);

// Close modal when clicking outside
itemModal.addEventListener("click", event => {
    if (event.target === itemModal) {
        closeItemModal();
    }
});

// Close modal using Escape key
document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        closeItemModal();
    }
});

// Continue in the live item-action flow.
foundButton.addEventListener("click", () => {
    if (!selectedItem) return;
    window.location.assign(`../item-details/item-details.html?id=${encodeURIComponent(selectedItem.id)}`);
});

// Wire logout button if present
const logoutBtn = document.querySelector(".logout");
if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
        if (window.LFSession && typeof window.LFSession.logout === "function") {
            window.LFSession.logout();
        } else {
            sessionStorage.removeItem("lf_auth_token");
            sessionStorage.removeItem("lf_user");
            window.location.assign("/login/login.html");
        }
    });
}

// Load items when page opens
loadItems();
