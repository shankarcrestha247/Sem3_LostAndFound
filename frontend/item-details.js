// Sample data. Replace with a call to your backend later, e.g.:
// fetch(`/api/items/${id}`).then(r => r.json())
const ITEMS = [
  {
    id: 1, status: "lost", title: "Black leather wallet", category: "Wallet",
    date: "2026-12-10", location: "Ratna Park, Kathmandu",
    description: "Black leather wallet with a citizenship card, two bank cards and some cash. Lost while getting off a micro bus near Ratna Park.",
    image: "", reporter: "Sita Sharma"
  },
  {
    id: 2, status: "found", title: "Samsung phone with blue case", category: "Phone",
    date: "2026-12-12", location: "Softwarica College, Dillibazar",
    description: "Found a Samsung phone with a blue case on the canteen table. The screen is locked, so I could not identify the owner.",
    image: "", reporter: "Ramesh Thapa"
  },
  {
    id: 3, status: "lost", title: "Set of house keys", category: "Keys",
    date: "2026-12-08", location: "Pulchowk, Lalitpur",
    description: "Three keys on a red keychain with a small football charm.",
    image: "", reporter: "Anita Gurung"
  }
];

const params = new URLSearchParams(location.search);
const id = Number(params.get("id") || 1);
const item = ITEMS.find((i) => i.id === id);

const $ = (sel) => document.getElementById(sel);

function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

function render() {
  if (!item) {
    $("notFound").hidden = false;
    return;
  }

  const isLost = item.status === "lost";
  document.title = `${item.title} – Lost & Found`;

  $("crumbs").innerHTML =
    `<a href="index.html">Home</a> / <a href="${isLost ? "lost-items.html" : "found-items.html"}">${isLost ? "Lost" : "Found"} items</a> / ${item.title}`;

  $("badge").textContent = isLost ? "Lost" : "Found";
  $("badge").className = "badge " + item.status;
  $("title").textContent = item.title;
  $("category").textContent = item.category;
  $("dateLabel").textContent = isLost ? "Date lost" : "Date found";
  $("date").textContent = formatDate(item.date);
  $("location").textContent = item.location;
  $("itemId").textContent = "#" + String(item.id).padStart(4, "0");
  $("description").textContent = item.description;
  $("reporter").textContent = item.reporter;
  $("avatar").textContent = item.reporter.split(" ").map((w) => w[0]).join("").slice(0, 2);
  $("claimBtn").textContent = isLost ? "I found this item" : "This is my item";

  const photo = $("photo");
  if (item.image) {
    const img = document.createElement("img");
    img.src = item.image;
    img.alt = item.title;
    photo.appendChild(img);
  } else {
    photo.textContent = "No photo added";
  }

  $("detail").hidden = false;
}

$("claimBtn").addEventListener("click", () => {
  $("claimBox").hidden = !$("claimBox").hidden;
});

$("sendClaim").addEventListener("click", () => {
  const msg = $("claimMsg").value.trim();
  if (msg.length < 10) {
    $("claimError").textContent = "Write at least 10 characters.";
    return;
  }
  $("claimError").textContent = "";
  // TODO: send to backend, e.g. POST /api/items/:id/claims
  $("claimDone").hidden = false;
  $("sendClaim").disabled = true;
});

render();