// Local storage helpers

const load = (key, fallback) => {
    try {
        const data = localStorage.getItem(key);
        return data ? JSON.parse(data) : fallback;
    } catch {
        return fallback;
    }
};

const save = (key, value) => {
    localStorage.setItem(key, JSON.stringify(value));
};

let items = load("myItems", [
    {
        id: 1,
        type: "Lost",
        name: "Black bag",
        category: "Bags",
        location: "Library",
        date: "2026-12-10"
    },
    {
        id: 2,
        type: "Lost",
        name: "Handbag",
        category: "Bags",
        location: "Canteen",
        date: "2026-12-11"
    },
    {
        id: 3,
        type: "Found",
        name: "Leather bag",
        category: "Bags",
        location: "Parking",
        date: "2026-12-12"
    }
]);

let claims = load("claims", []);
let selected = null;
let editingItem = null;
let currentPhoto = null;

const $ = id => document.getElementById(id);


// Save current listings

function saveItems() {
    save("myItems", items);
}


// Create HTML elements safely

function make(tag, text, className) {
    const element = document.createElement(tag);

    element.textContent = text;

    if (className) {
        element.className = className;
    }

    return element;
}


// Listing display

function showItems() {
    const container = $("cards");
    container.textContent = "";

    const searchValue = $("search").value.trim().toLowerCase();
    const filterValue = $("filter").value;
    const sortValue = $("sort").value;

    let filteredItems = items.filter(item => {
        const matchesFilter =
            !filterValue || item.type === filterValue;

        const searchableText = [
            item.name,
            item.category,
            item.location,
            item.description
        ].join(" ").toLowerCase();

        const matchesSearch = searchableText.includes(searchValue);

        return matchesFilter && matchesSearch;
    });

    filteredItems.sort((a, b) => {
        if (sortValue === "newest") {
            return new Date(b.date) - new Date(a.date);
        }

        if (sortValue === "oldest") {
            return new Date(a.date) - new Date(b.date);
        }

        if (sortValue === "az") {
            return a.name.localeCompare(b.name);
        }

        if (sortValue === "za") {
            return b.name.localeCompare(a.name);
        }

        return 0;
    });

    $("emptyState").hidden = filteredItems.length > 0;

    filteredItems.forEach(item => {
        const card = make("div", "", "card");

        const badges = make("div", "", "badges");

        badges.append(
            make("span", item.type),
            make("span", "Open", "open")
        );

        const picture = make("div", "", "picture");

        if (item.image) {
            const image = document.createElement("img");
            image.src = item.image;
            image.alt = item.name || "Item photo";
            picture.append(image);
        } else {
            picture.append(make("span", "👜", "placeholder"));
        }

        card.append(badges, picture);

        card.append(
            make("p", "Item: " + (item.name || "Not specified")),
            make("p", "Category: " + (item.category || "Not specified")),
            make("p", "Location: " + (item.location || "Not specified")),
            make("p", "Date: " + (item.date || "Not specified"))
        );

        if (item.description) {
            card.append(
                make("p", "Description: " + item.description)
            );
        }

        const actions = make("div", "", "actions");

        const view = make("button", "View Claim", "blue");

        view.onclick = () => {
            selected = item;

            $("claimForm").hidden = item.type !== "Found";
            $("message").textContent = "";

            showClaims();

            $("claimBox").showModal();
        };

        const edit = make("button", "Edit", "blue");

        edit.onclick = () => openEditModal(item);

        const remove = make("button", "Delete", "delete");

        remove.onclick = () => {
            if (!confirm("Are you sure you want to delete this listing?")) {
                return;
            }

            items = items.filter(i => i !== item);

            saveItems();
            showItems();
        };

        actions.append(view, edit, remove);
        card.append(actions);

        container.append(card);
    });
}


// Edit modal

function openEditModal(item) {
    editingItem = item;
    currentPhoto = item.image || null;

    $("editName").value = item.name || "";
    $("editCategory").value = item.category || "";
    $("editLocation").value = item.location || "";
    $("editDate").value = item.date || "";
    $("editDescription").value = item.description || "";

    $("editMessage").textContent = "";

    updatePhotoPreview();

    $("editBox").showModal();
}


// Update photo preview

function updatePhotoPreview() {
    const preview = $("photoPreview");

    preview.textContent = "";

    if (currentPhoto) {
        const image = document.createElement("img");
        image.src = currentPhoto;
        image.alt = "Selected item photo";

        preview.append(image);
        $("photoCount").textContent = "1 photo";
        $("removePhoto").hidden = false;
    } else {
        preview.append(make("span", "👜"));
        $("photoCount").textContent = "0 photos";
        $("removePhoto").hidden = true;
    }
}


// Convert selected image to Base64

function readImage(file) {
    return new Promise((resolve, reject) => {
        if (!file) {
            resolve(null);
            return;
        }

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.type)) {
            reject(new Error("Please select a JPG, PNG or WEBP image."));
            return;
        }

        if (file.size > 2 * 1024 * 1024) {
            reject(new Error("Image size must be less than 2 MB."));
            return;
        }

        const reader = new FileReader();

        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error("Unable to read the image."));

        reader.readAsDataURL(file);
    });
}


// Replace existing photo

$("replacePhoto").onchange = async event => {
    const file = event.target.files[0];

    if (!file) return;

    try {
        currentPhoto = await readImage(file);
        updatePhotoPreview();
        $("editMessage").textContent = "";
    } catch (error) {
        $("editMessage").textContent = error.message;
    }

    event.target.value = "";
};


// Add a photo

$("addPhoto").onchange = async event => {
    const file = event.target.files[0];

    if (!file) return;

    try {
        currentPhoto = await readImage(file);
        updatePhotoPreview();
        $("editMessage").textContent = "";
    } catch (error) {
        $("editMessage").textContent = error.message;
    }

    event.target.value = "";
};


// Remove photo

$("removePhoto").onclick = () => {
    currentPhoto = null;
    updatePhotoPreview();
};


// Save edited listing

$("editForm").onsubmit = event => {
    event.preventDefault();

    if (!editingItem) return;

    const name = $("editName").value.trim();
    const category = $("editCategory").value;
    const location = $("editLocation").value.trim();
    const date = $("editDate").value;
    const description = $("editDescription").value.trim();

    if (!name || !category || !location || !date) {
        $("editMessage").textContent =
            "Please complete all required fields.";
        return;
    }

    editingItem.name = name;
    editingItem.category = category;
    editingItem.location = location;
    editingItem.date = date;
    editingItem.description = description;
    editingItem.image = currentPhoto;

    saveItems();

    $("editBox").close();

    showItems();
};


// Close edit modal

function closeEditModal() {
    $("editBox").close();
    $("editForm").reset();
    $("replacePhoto").value = "";
    $("addPhoto").value = "";

    editingItem = null;
}

$("closeEdit").onclick = closeEditModal;
$("cancelEdit").onclick = closeEditModal;


// Claims

function showClaims() {
    $("claims").textContent = "";

    const list = claims.filter(
        claim => String(claim.itemId) === String(selected.id)
    );

    if (!list.length) {
        $("claims").append(make("li", "No claims yet."));
        return;
    }

    list.forEach(claim => {
        $("claims").append(
            make(
                "li",
                `${claim.name} (${claim.contact}): ${claim.proof} [${claim.status}]`
            )
        );
    });
}


// Submit claim

$("claimForm").onsubmit = event => {
    event.preventDefault();

    if (!selected) return;

    const data = Object.fromEntries(new FormData(event.target));

    const name = data.name.trim();
    const contact = data.contact.trim();
    const proof = data.proof.trim();

    if (!name || !contact || !proof) {
        $("message").textContent = "Please fill in every field.";
        return;
    }

    claims.push({
        name,
        contact,
        proof,
        itemId: selected.id,
        status: "Pending"
    });

    save("claims", claims);

    event.target.reset();

    $("message").textContent = "Claim submitted successfully!";
    $("message").className = "form-message success";

    showClaims();
};


// Close claim modal

$("closeClaim").onclick = () => {
    $("claimBox").close();
};


// Search, filter and sort

$("search").addEventListener("input", showItems);
$("filter").addEventListener("change", showItems);
$("sort").addEventListener("change", showItems);


// Clear filters

$("clear").onclick = () => {
    $("search").value = "";
    $("filter").value = "";
    $("sort").value = "newest";

    showItems();
};


// Initial display

showItems();