
const items = [
  { id: 1, name: "Black bag", category: "Bags", location: "Library", date: "2026-12-10" },
  { id: 2, name: "Handbag", category: "Bags", location: "Canteen", date: "2026-12-11" },
  { id: 3, name: "Leather bag", category: "Bags", location: "Parking", date: "2026-12-12" }
];
const claims = JSON.parse(localStorage.getItem("claims")) || [];
let selected = null;
const $ = id => document.getElementById(id);

function make(tag, text, className) {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) element.className = className;
  return element;
}

function showItems() {
  const search = $("search").value.trim().toLowerCase();
  $("cards").textContent = "";
  items
    .filter(i => i.name.toLowerCase().includes(search))
    .filter(i => !$("category").value || i.category === $("category").value)
    .filter(i => !$("location").value || i.location === $("location").value)
    .forEach(item => {
      const card = make("div", "", "card");
      const button = make("button", "View Details", "details");
      button.onclick = () => {
        selected = item;
        $("message").textContent = "";
        $("verifyBox").showModal();
      };
      card.append(make("div", "👜", "picture"), make("p", "Item: " + item.name),
        make("p", "Category: " + item.category), make("p", "Location: " + item.location),
        make("p", "Date: " + item.date), button);
      $("cards").append(card);
    });
}

function readImage(file) {
  return new Promise(resolve => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(file);
  });
}

$("photo").onchange = () => {
  $("fileName").textContent = $("photo").files[0] ? $("photo").files[0].name : "";
};

$("verifyForm").onsubmit = async event => {
  event.preventDefault();
  const details = $("details").value.trim();
  const mark = $("mark").value.trim();
  const file = $("photo").files[0];
  if (!details || !mark) { $("message").textContent = "Please fill in both questions."; return; }
  if (file && file.size > 1000000) { $("message").textContent = "Photo must be under 1 MB."; return; }

  claims.push({
    id: Date.now(), itemId: selected.id, details, mark,
    photo: file ? await readImage(file) : "", status: "Pending"
  });
  try {
    localStorage.setItem("claims", JSON.stringify(claims));
  } catch {
    claims.pop();
    $("message").textContent = "Could not save the claim. Try a smaller photo.";
    return;
  }
  event.target.reset();
  $("fileName").textContent = "";
  $("verifyBox").close();
  alert("Claim submitted. It is waiting for review.");
};

$("back").onclick = () => $("verifyBox").close();
["search", "category", "location"].forEach(id => $(id).addEventListener("input", showItems));
showItems();