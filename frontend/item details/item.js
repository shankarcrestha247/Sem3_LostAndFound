
document.addEventListener("DOMContentLoaded", () => {

    // =====================================
    // API CONFIGURATION
    // =====================================

    const API_URL = "http://localhost:5000/api/item-details";
    const CLAIM_API_URL = "http://localhost:5000/api/claims";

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

    const informationSection =
        document.querySelector(".information-section");

    // =====================================
    // GET ITEM ID FROM URL
    // =====================================

    const urlParams = new URLSearchParams(window.location.search);
    const selectedId = urlParams.get("id");

    console.log("Selected item ID:", selectedId);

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
    // DISPLAY ITEM DETAILS
    // =====================================

    function displayItemDetails(item) {

        itemId.textContent =
            `LF-${String(item.id).padStart(3, "0")}`;

        itemName.textContent = item.name || "Not available";
        itemType.textContent = item.type || "Item";
        itemCategory.textContent = item.category || "Not available";
        itemLocation.textContent = item.location || "Not available";
        itemDate.textContent = formatDate(item.date);

        itemDescription.textContent =
            item.description || "No description available.";

        // Item status
        const status = String(item.status || "Open");

        itemStatus.textContent = status;
        itemStatus.className = "status";

        const statusClass = status.toLowerCase();

        if (["pending", "open", "closed"].includes(statusClass)) {
            itemStatus.classList.add(statusClass);
        } else {
            itemStatus.classList.add("pending");
        }

        // Item image
        itemImage.src =
            item.image ||
            "https://placehold.co/500x350?text=Item+Image";

        itemImage.alt = item.name || "Item image";

        itemImage.onerror = function () {
            this.onerror = null;
            this.src =
                "https://placehold.co/500x350?text=Image+Not+Available";
        };

        // Claim button
        claimBtn.style.display =
            statusClass === "open" ? "inline-block" : "none";
    }

    // =====================================
    // ITEM NOT FOUND
    // =====================================

    function displayItemNotFound(message) {

        informationSection.innerHTML = `
            <div class="item-not-found">
                <h2>Item Not Found</h2>
                <p>${message}</p>

                <button
                    id="returnBtn"
                    class="back-btn"
                    type="button">
                    Back to Items
                </button>
            </div>
        `;

        document.getElementById("returnBtn").addEventListener("click", () => {
            window.location.href =
                "../Item Listing Display/index.html";
        });
    }

    // =====================================
    // FETCH ITEM FROM BACKEND
    // =====================================

    async function loadItemDetails() {

        if (!selectedId || !/^[1-9]\d*$/.test(selectedId)) {
            displayItemNotFound(
                "No valid item ID was provided."
            );
            return;
        }

        try {

            const response = await fetch(
                `${API_URL}/${encodeURIComponent(selectedId)}`
            );

            if (response.status === 404) {
                displayItemNotFound(
                    "The requested item could not be found."
                );
                return;
            }

            if (!response.ok) {
                throw new Error(`Server error: ${response.status}`);
            }

            const result = await response.json();

            if (!result.success || !result.data) {
                displayItemNotFound(
                    "The requested item could not be found."
                );
                return;
            }

            displayItemDetails(result.data);

        } catch (error) {

            console.error("Error loading item details:", error);

            displayItemNotFound(
                "Unable to load item details. Please check your backend server."
            );
        }
    }

    // =====================================
    // SUBMIT CLAIM
    // =====================================

    async function submitClaim() {

        const claimant = prompt(
            "Please enter your full name to submit the claim:"
        );

        if (claimant === null) {
            return;
        }

        const trimmedName = claimant.trim();

        if (!trimmedName) {
            alert("Please enter your name.");
            return;
        }

        if (trimmedName.length > 100) {
            alert("Your name must not exceed 100 characters.");
            return;
        }

        try {

            claimBtn.disabled = true;
            claimBtn.textContent = "Submitting...";

            const response = await fetch(CLAIM_API_URL, {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    itemId: Number(selectedId),
                    claimant: trimmedName
                })
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "Failed to submit claim."
                );
            }

            alert(
                "Your claim has been submitted successfully!\n\n" +
                "Claim ID: " + result.data.id +
                "\nStatus: " + result.data.status
            );

        } catch (error) {

            console.error("Claim submission error:", error);

            alert(error.message);

        } finally {

            claimBtn.disabled = false;
            claimBtn.textContent = "Claim Item";

        }
    }

    // =====================================
    // BACK TO ITEM LISTING
    // =====================================

    backBtn.addEventListener("click", () => {
        window.location.href =
            "../Item Listing Display/index.html";
    });

    // =====================================
    // CLAIM ITEM BUTTON
    // =====================================

    claimBtn.addEventListener("click", submitClaim);

    // =====================================
    // LOGOUT BUTTON
    // =====================================

    logoutBtn.addEventListener("click", () => {

        const confirmLogout = confirm(
            "Are you sure you want to log out?"
        );

        if (confirmLogout) {
            alert(
                "Logout functionality will be connected to authentication."
            );
        }

    });

    // =====================================
    // LOAD ITEM
    // =====================================

    loadItemDetails();

});
