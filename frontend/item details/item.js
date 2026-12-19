
document.addEventListener("DOMContentLoaded", () => {

    // =====================================
    // GET HTML ELEMENTS
    // =====================================

    const itemImage = document.getElementById("itemImage");
    const itemStatus = document.getElementById("itemStatus");

    const itemId = document.getElementById("itemId");
    const itemName = document.getElementById("itemName");
    const itemType = document.getElementById("itemType");
    const itemCategory = document.getElementById("itemCategory");
    const itemLocation = document.getElementById("itemLocation");
    const itemDate = document.getElementById("itemDate");
    const itemDescription = document.getElementById("itemDescription");

    const backBtn = document.getElementById("backBtn");
    const claimBtn = document.getElementById("claimBtn");
    const logoutBtn = document.getElementById("logoutBtn");

    // =====================================
    // TEMPORARY SAMPLE DATA
    // =====================================

    const sampleItems = {
        "LF-001": {
            id: "LF-001",
            name: "Black Bag",
            type: "Lost Item",
            category: "Bag",
            location: "Library",
            date: "2025-01-15",
            status: "Pending",
            description: "A black bag reported missing in the library.",
            image: "../Item Listing Display/images/black-bag.jpg"
        },

        "LF-002": {
            id: "LF-002",
            name: "AirPods",
            type: "Lost Item",
            category: "Electronics",
            location: "Cafeteria",
            date: "2025-01-14",
            status: "Open",
            description: "Wireless AirPods reported missing in the cafeteria.",
            image: "../Item Listing Display/images/airpods.jpg"
        },

        "LF-003": {
            id: "LF-003",
            name: "Student ID Card",
            type: "Lost Item",
            category: "Documents",
            location: "Block B",
            date: "2025-01-13",
            status: "Open",
            description: "A student identification card reported missing in Block B.",
            image: "../Item Listing Display/images/student-id.jpg"
        }
    };

    // =====================================
    // GET ITEM ID FROM URL
    // =====================================

    const urlParams = new URLSearchParams(window.location.search);

    const selectedId = urlParams.get("id");

    const item = sampleItems[selectedId];

    // =====================================
    // DISPLAY ITEM DETAILS
    // =====================================

    function displayItemDetails(item) {

        itemId.textContent = item.id;
        itemName.textContent = item.name;
        itemType.textContent = item.type;
        itemCategory.textContent = item.category;
        itemLocation.textContent = item.location;
        itemDate.textContent = item.date;
        itemDescription.textContent = item.description;

        itemStatus.textContent = item.status;

        itemStatus.className = "status";

        const statusClass = item.status.toLowerCase();

        if (["pending", "open", "closed"].includes(statusClass)) {
            itemStatus.classList.add(statusClass);
        } else {
            itemStatus.classList.add("pending");
        }

        itemImage.src = item.image;
        itemImage.alt = item.name;

        // Handle missing image
        itemImage.onerror = function () {
            this.onerror = null;
            this.src = "https://placehold.co/500x350?text=Image+Not+Available";
        };

        // Show action only for open items
        claimBtn.style.display =
            item.status.toLowerCase() === "open" ? "inline-block" : "none";
    }

    // =====================================
    // HANDLE MISSING ITEM
    // =====================================

    if (item) {

        displayItemDetails(item);

    } else {

        document.querySelector(".information-section").innerHTML = `
            <h2>Item Not Found</h2>
            <p>The requested item could not be found.</p>
            <button id="returnBtn" class="back-btn">
                Back to Items
            </button>
        `;

        document.getElementById("returnBtn").addEventListener("click", () => {
            window.location.href = "../Item Listing Display/index.html";
        });

        return;
    }

    // =====================================
    // BACK TO ITEM LISTING
    // =====================================

    backBtn.addEventListener("click", () => {

        window.location.href = "../Item Listing Display/index.html";

    });

    // =====================================
    // CLAIM ITEM BUTTON
    // =====================================

    claimBtn.addEventListener("click", () => {

        alert(
            "Claim request functionality will be connected to the backend."
        );

    });

    // =====================================
    // LOGOUT BUTTON
    // =====================================

    logoutBtn.addEventListener("click", () => {

        const confirmLogout = confirm("Are you sure you want to log out?");

        if (confirmLogout) {
            alert("Logout functionality will be connected to authentication.");
        }

    });

});
