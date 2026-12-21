// Listings and claims are stored by the backend.
const API_URL = "http://localhost:8000/api/items";
let selected = null;
let editingItem = null;
let currentPhoto = null;
let selectedPhoto = null;
let removeCurrentPhoto = false;
let latestRequest = 0;

const $ = id => document.getElementById(id);

function imageUrl(imagePath) {
    if (!imagePath) return null;
    if (/^(https?:\/\/|blob:|data:image\/)/i.test(imagePath)) return imagePath;
    return `http://localhost:8000${imagePath.startsWith("/") ? imagePath : `/${imagePath}`}`;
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


// Load and display backend listings using the search, status and sort controls.
async function showItems() {
    const container = $("cards");
    container.textContent = "";

    const searchValue = $("search").value.trim();
    const filterValue = $("filter").value;
    const statusFilter = $("statusFilter").value;
    const sortValue = $("sort").value;
    const requestId = ++latestRequest;
    const params = new URLSearchParams();
    if (searchValue) params.set("search", searchValue);
    if (filterValue) params.set("type", filterValue.toLowerCase());
    if (statusFilter) params.set("lifecycleStatus", statusFilter);
    params.set("sort", sortValue === "oldest" || sortValue === "newest" ? sortValue : sortValue === "za" ? "title_desc" : "title");
    params.set("limit", "50");

    try {
        const response = await fetch(`${API_URL}?${params.toString()}`);
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.message || "Could not load listings.");
        if (requestId !== latestRequest) return;

        const filteredItems = (data.items || []).map(item => ({
            ...item,
            name: item.title,
            type: item.type === "lost" ? "Lost" : "Found",
            itemStatus: item.status || "open"
        }));
        $("emptyState").querySelector("h3").textContent = "No listings found";
        $("emptyState").querySelector("p").textContent = "Try changing your search or filter.";
        $("emptyState").hidden = filteredItems.length > 0;
        filteredItems.forEach(item => {
        const card = make("div", "", "card");

        const badges = make("div", "", "badges");

        badges.append(make("span", item.type));
        badges.append(make(
            "span",
            item.itemStatus[0].toUpperCase() + item.itemStatus.slice(1),
            item.itemStatus,
        ));

        const picture = make("div", "", "picture");

        if (item.image) {
            const image = document.createElement("img");
            image.src = imageUrl(item.image);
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

            const canSubmitClaim = item.type === "Found" && item.itemStatus === "open";
            $("claimForm").hidden = !canSubmitClaim;
            $("message").textContent = item.itemStatus === "pending"
                ? "A claim is already pending for this item."
                : item.itemStatus === "returned"
                    ? "This item has been marked returned."
                    : "";

            showClaims();

            $("claimBox").showModal();
        };

        const edit = make("button", "Edit", "blue");

        edit.onclick = () => openEditModal(item);

        const remove = make("button", "Delete", "delete");

        remove.onclick = async () => {
            if (!confirm("Are you sure you want to delete this listing?")) {
                return;
            }
            try {
                await requestJson(`${API_URL}/${item.id}`, { method: "DELETE" });
                await showItems();
            } catch (error) {
                alert(error.message);
            }
        };

        actions.append(view, edit, remove);
        card.append(actions);

        container.append(card);
        });
    } catch (error) {
        if (requestId !== latestRequest) return;
        $("emptyState").hidden = false;
        $("emptyState").querySelector("h3").textContent = "Could not load listings";
        $("emptyState").querySelector("p").textContent = error.message;
    }
}

async function requestJson(url, options = {}) {
    const isFormData = options.body instanceof FormData;
    const response = await fetch(url, {
        ...options,
        headers: {
            ...(isFormData ? {} : { "Content-Type": "application/json" }),
            ...(options.headers || {})
        }
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || "The server could not complete that request.");
    return data;
}


// Edit modal

function openEditModal(item) {
    editingItem = item;
    currentPhoto = imageUrl(item.image);
    selectedPhoto = null;
    removeCurrentPhoto = false;

    $("editName").value = item.name || "";
    $("editCategory").value = item.category || "";
    $("editLocation").value = item.location || "";
    $("editStatus").value = item.itemStatus || "open";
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


async function handlePhotoChange(event) {
    const file = event.target.files[0];

    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        $("editMessage").textContent = "Please select a JPG, PNG or WEBP image.";
    } else if (file.size > 2 * 1024 * 1024) {
        $("editMessage").textContent = "Image size must be 2 MB or smaller.";
    } else {
        if (currentPhoto?.startsWith("blob:")) URL.revokeObjectURL(currentPhoto);
        selectedPhoto = file;
        currentPhoto = URL.createObjectURL(file);
        removeCurrentPhoto = false;
        updatePhotoPreview();
        $("editMessage").textContent = "";
    }

    event.target.value = "";
}

$("replacePhoto").onchange = handlePhotoChange;
$("addPhoto").onchange = handlePhotoChange;


// Remove photo

$("removePhoto").onclick = () => {
    if (currentPhoto?.startsWith("blob:")) URL.revokeObjectURL(currentPhoto);
    currentPhoto = null;
    selectedPhoto = null;
    removeCurrentPhoto = true;
    updatePhotoPreview();
};


// Save edited listing

$("editForm").onsubmit = async event => {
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

    try {
        const formData = new FormData();
        formData.append("title", name);
        formData.append("category", category);
        formData.append("location", location);
        formData.append("date", date);
        formData.append("description", description);
        formData.append("type", editingItem.type.toLowerCase());
        formData.append("status", $("editStatus").value);
        formData.append("removeImage", removeCurrentPhoto ? "true" : "false");
        if (selectedPhoto) formData.append("image", selectedPhoto);

        await requestJson(`${API_URL}/${editingItem.id}`, {
            method: "PUT",
            body: formData
        });
        $("editBox").close();
        await showItems();
    } catch (error) {
        $("editMessage").textContent = error.message;
    }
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

async function showClaims() {
    const listElement = $("claims");
    listElement.textContent = "";
    listElement.append(make("li", "Loading claims..."));

    try {
        const data = await requestJson(`${API_URL}/${selected.id}/claims`);
        listElement.textContent = "";
        if (!data.claims.length) {
            listElement.append(make("li", "No claims yet."));
            return;
        }

        data.claims.forEach(claim => {
            listElement.append(
                make("li", `${claim.name} (${claim.contact}): ${claim.proof} [${claim.status}]`)
            );
        });
    } catch (error) {
        listElement.textContent = "";
        listElement.append(make("li", error.message));
    }
}


// Submit claim

$("claimForm").onsubmit = async event => {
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

    const submitButton = event.target.querySelector("button[type='submit']");
    submitButton.disabled = true;
    try {
        await requestJson(`${API_URL}/${selected.id}/claims`, {
            method: "POST",
            body: JSON.stringify({ name, contact, proof })
        });
        event.target.reset();
        $("claimForm").hidden = true;
        $("message").textContent = "Claim submitted successfully!";
        $("message").className = "form-message success";
        await showClaims();
        await showItems();
    } catch (error) {
        $("message").textContent = error.message;
        $("message").className = "form-message error";
    } finally {
        submitButton.disabled = false;
    }
};


// Close claim modal

$("closeClaim").onclick = () => {
    $("claimBox").close();
};


// Search, filter and sort

$("search").addEventListener("input", showItems);
$("filter").addEventListener("change", showItems);
$("statusFilter").addEventListener("change", showItems);
$("sort").addEventListener("change", showItems);


// Clear filters

$("clear").onclick = () => {
    $("search").value = "";
    $("filter").value = "";
    $("statusFilter").value = "";
    $("sort").value = "newest";

    showItems();
};


// Initial display

showItems();
