const searchInput = document.getElementById("searchInput");
const filterButtons = document.querySelectorAll(".filter-btn");
const itemCards = document.querySelectorAll(".item-card");
const noResults = document.getElementById("noResults");

let currentFilter = "all";

function filterItems() {
    const searchText = searchInput.value.trim().toLowerCase();
    let visibleCount = 0;

    itemCards.forEach(function(card) {
        const itemText = card.textContent.toLowerCase();
        const itemStatus = card.dataset.status;

        const matchesSearch = itemText.includes(searchText);
        const matchesFilter =
            currentFilter === "all" || itemStatus === currentFilter;

        if (matchesSearch && matchesFilter) {
            card.style.display = "flex";
            visibleCount++;
        } else {
            card.style.display = "none";
        }
    });

    noResults.style.display = visibleCount === 0 ? "block" : "none";

    noResults.textContent = searchText
        ? "No items found matching '" + searchInput.value.trim() + "'."
        : "No items available in this category.";
}

// Search functionality
searchInput.addEventListener("input", filterItems);

// Filter functionality
filterButtons.forEach(function(button) {
    button.addEventListener("click", function() {
        filterButtons.forEach(function(btn) {
            btn.classList.remove("active");
        });

        button.classList.add("active");
        currentFilter = button.dataset.filter;

        filterItems();
    });
});

// Dropdown menu functionality
document.querySelectorAll(".menu-button").forEach(function(button) {
    button.addEventListener("click", function(event) {
        event.stopPropagation();

        const menu = button.nextElementSibling;

        document.querySelectorAll(".menu-options").forEach(function(option) {
            if (option !== menu) {
                option.classList.remove("show");
            }
        });

        menu.classList.toggle("show");
    });
});

// Close dropdown when clicking outside
document.addEventListener("click", function() {
    document.querySelectorAll(".menu-options").forEach(function(menu) {
        menu.classList.remove("show");
    });
});

// View item details
function viewItem(name) {
    alert("Item: " + name);
}

// Edit item
function editItem(name) {
    alert("Edit item: " + name);
}

// Initial display
filterItems();