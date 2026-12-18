// Database: localStorage (stays in this browser only)
const load = (key, fallback) => JSON.parse(localStorage.getItem(key)) || fallback;
const save = (key, value) => localStorage.setItem(key, JSON.stringify(value));

let items = load("myItems", [
  { id: 1, type: "Lost", name: "Black bag", category: "Bags", location: "Library", date: "2026-12-10" },
  { id: 2, type: "Lost", name: "Handbag", category: "Bags", location: "Canteen", date: "2026-12-11" },
  { id: 3, type: "Found", name: "Leather bag", category: "Bags", location: "Parking", date: "2026-12-12" }
]);
let claims = load("claims", []);
let selected = null;
const $ = id => document.getElementById(id);

function make(tag, text, className) {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) element.className = className;
  return element;
}

function showItems() {
  $("cards").textContent = "";
  items.filter(i => !$("filter").value || i.type === $("filter").value).forEach(item => {
    const card = make("div", "", "card");
    const badges = make("div", "", "badges");
    badges.append(make("span", item.type), make("span", "Open", "open"));
    card.append(badges, make("div", "👜", "picture"),
      make("p", "Item: " + item.name), make("p", "Category: " + item.category),
      make("p", "Location: " + item.location), make("p", "Date: " + item.date));

    const view = make("button", "View Claim", "blue");
    view.onclick = () => {
      selected = item;
      $("claimForm").hidden = item.type !== "Found";
      $("message").textContent = "";
      showClaims();
      $("claimBox").showModal();
    };
    const edit = make("button", "Edit", "blue");
    edit.onclick = () => {
      const name = prompt("New item name", item.name);
      if (name && name.trim()) { item.name = name.trim(); save("myItems", items); showItems(); }
    };
    const remove = make("button", "Delete", "delete");
    remove.onclick = () => {
      if (!confirm("Delete this item?")) return;
      items = items.filter(i => i !== item);
      save("myItems", items);
      showItems();
    };
    const actions = make("div", "", "actions");
    actions.append(view, edit, remove);
    card.append(actions);
    $("cards").append(card);
  });
}

function showClaims() {
  $("claims").textContent = "";
  const list = claims.filter(c => c.itemId === selected.id);
  if (!list.length) $("claims").append(make("li", "No claims yet."));
  list.forEach(c => $("claims").append(make("li", `${c.name} (${c.contact}): ${c.proof} [${c.status}]`)));
}

$("claimForm").onsubmit = event => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.target));
  if (Object.values(data).some(value => !value.trim())) {
    $("message").textContent = "Please fill in every field.";
    return;
  }
  claims.push({ ...data, itemId: selected.id, status: "Pending" });
  save("claims", claims);
  event.target.reset();
  $("message").textContent = "Claim submitted.";
  showClaims();
};
$("close").onclick = () => $("claimBox").close();
$("filter").onchange = showItems;
$("clear").onclick = () => { $("filter").value = ""; showItems(); };
showItems();