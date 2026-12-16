// Database: localStorage

const load = (key, fallback) => {
  try {
    const data = JSON.parse(localStorage.getItem(key));
    return data ?? fallback;
  } catch {
    return fallback;
  }
};

const save = (key, value) =>
  localStorage.setItem(key, JSON.stringify(value));

let items = load("myItems", [
  { id: 1, type: "Lost", name: "Black bag", category: "Bags", location: "Library", date: "2026-12-10" },
  { id: 2, type: "Lost", name: "Handbag", category: "Bags", location: "Canteen", date: "2026-12-11" },
  { id: 3, type: "Found", name: "Leather bag", category: "Bags", location: "Parking", date: "2026-12-12" }
]);

let claims = load("claims", []);
let selected = null;

const $ = id => document.getElementById(id);

let toastTimer;

// Create elements safely

function make(tag, text, className) {
  const element = document.createElement(tag);
  element.textContent = text;

  if (className) element.className = className;

  return element;
}

// Notification

function notify(message) {
  const toast = $("toast");

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2500);
}

// Show listings

function showItems() {
  $("cards").textContent = "";

  const search = $("search").value.toLowerCase().trim();
  const filter = $("filter").value;
  const sort = $("sort").value;

  let filtered = items.filter(item => {
    const matchesSearch =
      item.name.toLowerCase().includes(search) ||
      item.location.toLowerCase().includes(search) ||
      item.category.toLowerCase().includes(search);

    const matchesFilter = !filter || item.type === filter;

    return matchesSearch && matchesFilter;
  });

  // Sorting

  filtered.sort((a, b) => {
    if (sort === "newest") {
      return new Date(b.date) - new Date(a.date);
    }

    if (sort === "oldest") {
      return new Date(a.date) - new Date(b.date);
    }

    if (sort === "az") {
      return a.name.localeCompare(b.name);
    }

    if (sort === "za") {
      return b.name.localeCompare(a.name);
    }

    return 0;
  });

  $("empty").hidden = filtered.length !== 0;

  filtered.forEach(item => {
    const card = make("div", "", "card");

    const badges = make("div", "", "badges");

    badges.append(
      make("span", item.type),
      make("span", item.status === "Claimed" ? "Claimed" : "Open",
        item.status === "Claimed" ? "claimed" : "open")
    );

    card.append(
      badges,
      make("div", "👜", "picture"),
      make("p", "Item: " + item.name),
      make("p", "Category: " + item.category),
      make("p", "Location: " + item.location),
      make("p", "Date: " + item.date)
    );

    // View claims

    const view = make("button", "View Claim", "blue");

    view.onclick = () => {
      selected = item;

      $("claimForm").hidden = item.type !== "Found";
      $("message").textContent = "";

      showClaims();

      $("claimBox").showModal();
    };

    // Edit listing

    const edit = make("button", "Edit", "blue");

    edit.onclick = () => openEdit(item);

    // Delete listing

    const remove = make("button", "Delete", "delete");

    remove.onclick = () => {
      if (!confirm("Are you sure you want to delete this item?")) {
        return;
      }

      items = items.filter(i => i.id !== item.id);

      save("myItems", items);

      showItems();

      notify("Item deleted successfully.");
    };

    const actions = make("div", "", "actions");

    actions.append(view, edit, remove);

    card.append(actions);

    $("cards").append(card);
  });
}

// Show claim requests

function showClaims() {
  $("claims").textContent = "";

  const list = claims.filter(c => c.itemId === selected.id);

  if (!list.length) {
    $("claims").append(make("li", "No claims yet."));
  }

  list.forEach(c => {
    $("claims").append(
      make("li", `${c.name} (${c.contact}): ${c.proof} [${c.status}]`)
    );
  });
}

// Submit claim

$("claimForm").onsubmit = event => {
  event.preventDefault();

  const data = Object.fromEntries(new FormData(event.target));

  if (Object.values(data).some(value => !value.trim())) {
    $("message").textContent = "Please fill in every field.";
    return;
  }

  // Prevent duplicate claims from the same contact

  const duplicate = claims.some(c =>
    c.itemId === selected.id &&
    c.contact.trim().toLowerCase() === data.contact.trim().toLowerCase()
  );

  if (duplicate) {
    $("message").textContent = "You have already submitted a claim for this item.";
    return;
  }

  claims.push({
    ...data,
    itemId: selected.id,
    status: "Pending"
  });

  save("claims", claims);

  event.target.reset();

  $("message").textContent = "Claim submitted successfully.";

  showClaims();
};

// Close claim dialog

$("close").onclick = () => {
  $("claimBox").close();
};

// Edit listing modal

function openEdit(item) {
  $("editId").value = item.id;
  $("editType").value = item.type;
  $("editName").value = item.name;
  $("editCategory").value = item.category;
  $("editLocation").value = item.location;
  $("editDate").value = item.date;

  $("editMessage").textContent = "";

  $("editBox").showModal();
}

// Save edited listing

$("editForm").onsubmit = event => {
  event.preventDefault();

  const id = Number($("editId").value);

  const name = $("editName").value.trim();
  const type = $("editType").value;
  const category = $("editCategory").value.trim();
  const location = $("editLocation").value.trim();
  const date = $("editDate").value;

  if (!name || !category || !location || !date) {
    $("editMessage").textContent = "Please fill in every field.";
    return;
  }

  const item = items.find(i => i.id === id);

  if (!item) {
    $("editMessage").textContent = "Listing not found.";
    return;
  }

  if (new Date(date + "T00:00:00") > new Date(new Date().toDateString())) {
    $("editMessage").textContent = "Date cannot be in the future.";
    return;
  }

  item.name = name;
  item.type = type;
  item.category = category;
  item.location = location;
  item.date = date;

  save("myItems", items);

  $("editBox").close();

  showItems();

  notify("Listing updated successfully.");
};

// Cancel edit

$("cancelEdit").onclick = () => {
  $("editBox").close();
};

// Close modal when clicking outside

$("editBox").addEventListener("click", event => {
  if (event.target === $("editBox")) {
    $("editBox").close();
  }
});

$("claimBox").addEventListener("click", event => {
  if (event.target === $("claimBox")) {
    $("claimBox").close();
  }
});

// Search

$("search").addEventListener("input", showItems);

// Filter

$("filter").onchange = showItems;

// Sort

$("sort").onchange = showItems;

// Clear search and filters

$("clear").onclick = () => {
  $("filter").value = "";
  $("search").value = "";
  $("sort").value = "newest";

  showItems();
};

// Initial display

showItems();