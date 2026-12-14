
// Get HTML elements
const searchInput = document.querySelector(".search");
const categoryFilter = document.querySelector("#categoryFilter");
const locationFilter = document.querySelector("#locationFilter");
const dateFilter = document.querySelector("#dateFilter");

const applyButton = document.querySelector(".apply");
const clearButton = document.querySelector(".clear");

const itemCards = document.querySelectorAll(".item-card");
const noResults = document.querySelector("#noResults");

// Get text after the colon
function getValue(card, position) {
    return card.querySelectorAll("p")[position]
        .textContent
        .split(":")[1]
        .trim()
        .toLowerCase();
}

// Filter items
function filterItems() {

    const searchValue = searchInput.value.trim().toLowerCase();
    const categoryValue = categoryFilter.value.trim().toLowerCase();
    const locationValue = locationFilter.value.trim().toLowerCase();
    const dateValue = dateFilter.value;

    let visibleCount = 0;

    itemCards.forEach(card => {

        const itemName = getValue(card, 0);
        const category = getValue(card, 1);
        const location = getValue(card, 2);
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

// Clear filters
clearButton.addEventListener("click", function () {

    searchInput.value = "";
    categoryFilter.value = "";
    locationFilter.value = "";
    dateFilter.value = "";

    filterItems();
});

// View Details
itemCards.forEach(card => {

    card.querySelector(".details").addEventListener("click", function () {

        const itemName = getValue(card, 0);
        const category = getValue(card, 1);
        const location = getValue(card, 2);
        const date = card.querySelectorAll("p")[3].textContent;

        alert(
            "Item Details\n\n" +
            "Item: " + itemName + "\n" +
            "Category: " + category + "\n" +
            "Location: " + location + "\n" +
            date
        );
    });
});
