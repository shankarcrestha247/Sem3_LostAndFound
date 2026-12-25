// The backend address. Found reports come from /found, one full item from /:id
const API_URL = "http://localhost:8000/api/items";
const PAGE_SIZE = 9;

let page = 1;           // which page of results we are on
let selected = null;    // the item whose details window is open
let latestRequest = 0;  // stops old, slow answers from overwriting new ones

const $ = id => document.getElementById(id);

// Image paths returned by the API are relative to the backend server.
function imageUrl(imagePath) {
    if (!imagePath) return null;
    if (/^(https?:\/\/|blob:|data:image\/)/i.test(imagePath)) return imagePath;
    return `http://localhost:8000${imagePath.startsWith("/") ? imagePath : `/${imagePath}`}`;
}

// Create HTML elements safely (textContent means nobody can inject code)
function make(tag, text, className) {
    const element = document.createElement(tag);
    element.textContent = text;
    if (className) element.className = className;
    return element;
}

// Talks to the backend and turns the answer into usable data
async function requestJson(url, options = {}) {
    const response = await fetch(url, {
        ...options,
        headers: { "Content-Type": "application/json", ...(options.headers || {}) }
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || "The server could not complete that request.");
    return data;
}

function capitalize(word) {
    return word ? word[0].toUpperCase() + word.slice(1) : "";
}

// Shows a photo, or a bag emoji if the item has no photo
function fillPicture(container, item) {
    container.textContent = "";
    if (item.image) {
        const image = document.createElement("img");
        image.src = imageUrl(item.image);
        image.alt = item.title || "Item photo";
        container.append(image);
    } else {
        container.append(make("span", "👜", "placeholder"));
    }
}

// Builds one card on the page
function buildCard(item) {
    const card = make("div", "", "card");

    card.append(make("span", capitalize(item.status), `badge ${item.status}`));

    const picture = make("div", "", "picture");
    fillPicture(picture, item);
    card.append(picture);

    card.append(
        make("p", "Item: " + (item.title || "Not specified")),
        make("p", "Category: " + (item.category || "Not specified")),
        make("p", "Location: " + (item.location || "Not specified")),
        make("p", "Date: " + (item.date || "Not specified"))
    );

    const view = make("button", "View Details", "view-btn");
    view.onclick = () => openDetails(item.id);
    card.append(view);

    return card;
}

// Loads found items from the backend. reset = true starts again from page 1.
async function loadItems(reset = true) {
    if (reset) page = 1;
    const requestId = ++latestRequest;

    try {
        const params = new URLSearchParams({ page, limit: PAGE_SIZE, sort: "newest" });
        const data = await requestJson(`${API_URL}/found?${params}`);
        if (requestId !== latestRequest) return;

        if (reset) $("cards").textContent = "";
        data.items.forEach(item => $("cards").append(buildCard(item)));

        const showingNothing = $("cards").children.length === 0;
        $("emptyState").querySelector("h3").textContent = "No found items yet";
        $("emptyState").querySelector("p").textContent = "When someone reports a found item, it will appear here.";
        $("emptyState").hidden = !showingNothing;
        $("loadMore").hidden = page >= data.pagination.totalPages;
    } catch (error) {
        if (requestId !== latestRequest) return;
        $("cards").textContent = "";
        $("loadMore").hidden = true;
        $("emptyState").hidden = false;
        $("emptyState").querySelector("h3").textContent = "Could not load found items";
        $("emptyState").querySelector("p").textContent = error.message;
    }
}

$("loadMore").onclick = () => {
    page += 1;
    loadItems(false);
};

// View Details window
async function openDetails(id) {
    $("detailMessage").textContent = "";
    $("detailMessage").className = "form-message";
    $("detailTitle").textContent = "Loading...";
    $("detailInfo").textContent = "";
    $("detailsBox").showModal();

    try {
        const data = await requestJson(`${API_URL}/${id}`);
        selected = data.item;

        $("detailTitle").textContent = selected.title;
        fillPicture($("detailPicture"), selected);

        const info = $("detailInfo");
        info.textContent = "";
        info.append(
            make("p", "Status: " + capitalize(selected.status)),
            make("p", "Category: " + selected.category),
            make("p", "Location: " + selected.location),
            make("p", "Date found: " + selected.date),
            make("p", "Description: " + (selected.description || "No description given."))
        );

        const returned = selected.status === "returned";
        $("claimForm").hidden = returned;
        if (returned) $("detailMessage").textContent = "This item has already been returned to its owner.";
    } catch (error) {
        selected = null;
        $("detailTitle").textContent = "Could not load details";
        $("claimForm").hidden = true;
        $("detailMessage").textContent = error.message;
    }
}

$("closeDetails").onclick = () => $("detailsBox").close();

// Submit a claim for the open item
$("claimForm").onsubmit = async event => {
    event.preventDefault();
    if (!selected) return;

    const data = Object.fromEntries(new FormData(event.target));
    const name = data.name.trim();
    const contact = data.contact.trim();
    const proof = data.proof.trim();

    if (!name || !contact || !proof) {
        $("detailMessage").textContent = "Please fill in every field.";
        $("detailMessage").className = "form-message";
        return;
    }

    const button = event.target.querySelector("button[type='submit']");
    button.disabled = true;
    try {
        await requestJson(`${API_URL}/${selected.id}/claims`, {
            method: "POST",
            body: JSON.stringify({ name, contact, proof })
        });
        event.target.reset();
        $("detailMessage").textContent = "Claim submitted! The finder will contact you.";
        $("detailMessage").className = "form-message success";
        await loadItems(true); // the card now shows "Pending"
    } catch (error) {
        $("detailMessage").textContent = error.message;
        $("detailMessage").className = "form-message";
    } finally {
        button.disabled = false;
    }
};

// First load
loadItems(true);
