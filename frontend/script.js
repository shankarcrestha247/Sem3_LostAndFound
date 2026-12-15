
// Get HTML elements
const searchInput = document.querySelector(".search");
const categoryFilter = document.querySelector("#categoryFilter");
const locationFilter = document.querySelector("#locationFilter");
const dateFilter = document.querySelector("#dateFilter");

const applyButton = document.querySelector(".apply");
const clearButton = document.querySelector(".clear");

const itemCards = document.querySelectorAll(".item-card");
const noResults = document.querySelector("#noResults");

// Modal elements
const itemModal = document.querySelector("#itemModal");
const closeModal = document.querySelector("#closeModal");
const backButton = document.querySelector("#backButton");
const foundButton = document.querySelector("#foundButton");

// Get item information from card
function getValue(card, position) {
    return card.querySelectorAll("p")[position]
        .textContent
        .split(":")
        .slice(1)
        .join(":")
        .trim();
}

// Filter items
function filterItems() {
    const searchValue = searchInput.value.trim().toLowerCase();
    const categoryValue = categoryFilter.value.trim().toLowerCase();
    const locationValue = locationFilter.value.trim().toLowerCase();
    const dateValue = dateFilter.value;

    let visibleCount = 0;

    itemCards.forEach(card => {
        const itemName = getValue(card, 0).toLowerCase();
        const category = getValue(card, 1).toLowerCase();
        const location = getValue(card, 2).toLowerCase();
        const itemDate = card.dataset.date;

        const matchesSearch = itemName.includes(searchValue);
        const matchesCategory =
            categoryValue === "" || category === categoryValue;
        const matchesLocation =
            locationValue === "" || location === locationValue;
        const matchesDate =
            dateValue === "" || itemDate === dateValue;

        const isMatch =
            matchesSearch &&
            matchesCategory &&
            matchesLocation &&
            matchesDate;

        card.style.display = isMatch ? "" : "none";

        if (isMatch) {
            visibleCount++;
        }
    });

    noResults.style.display =
        visibleCount === 0 ? "block" : "none";
}

// Apply filters
applyButton.addEventListener("click", filterItems);

// Search while typing
searchInput.addEventListener("input", filterItems);

// Clear all filters
clearButton.addEventListener("click", function () {
    searchInput.value = "";
    categoryFilter.value = "";
    locationFilter.value = "";
    dateFilter.value = "";

    filterItems();
});

// Open item details modal
itemCards.forEach(card => {
    card.querySelector(".details").addEventListener("click", function () {

        const itemName = getValue(card, 0);
        const category = getValue(card, 1);
        const location = getValue(card, 2);
        const date = getValue(card, 3);

        const status = card.querySelector(".status").textContent.trim();
        const image = card.querySelector(".item-image").textContent.trim();
        const description =
            card.dataset.description || "No description available.";

        document.querySelector("#modalName").textContent = itemName;
        document.querySelector("#modalCategory").textContent = category;
        document.querySelector("#modalLocation").textContent = location;
        document.querySelector("#modalDate").textContent = date;
        document.querySelector("#modalStatus").textContent = status;
        document.querySelector("#modalImage").textContent = image;
        document.querySelector("#modalDescription").textContent = description;

        itemModal.style.display = "flex";
    });
});

// Close modal
function closeItemModal() {
    itemModal.style.display = "none";
}

closeModal.addEventListener("click", closeItemModal);
backButton.addEventListener("click", closeItemModal);

// Close modal when clicking outside
itemModal.addEventListener("click", function (event) {
    if (event.target === itemModal) {
        closeItemModal();
    }
});

// Close modal using Escape key
document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
        closeItemModal();
    }
});

// Demonstration button
foundButton.addEventListener("click", function () {
    alert("Thank you! Your interest in this item has been recorded for demonstration.");
    closeItemModal();
});
