const API = "/api";
const LOGIN_PAGE = "/login/login.html";
const TOKEN_KEY = "lf_auth_token";

const $ = id => document.getElementById(id);
let toastTimer = null;

function make(tag, text = "", className = "") {
    const element = document.createElement(tag);
    element.textContent = text;
    if (className) element.className = className;
    return element;
}

function capitalize(word) {
    return word ? word[0].toUpperCase() + word.slice(1) : "";
}

function pill(value) {
    return make("span", capitalize(value), `pill ${value}`);
}

function toast(message, isError = false) {
    const box = $("toast");
    box.textContent = message;
    box.className = isError ? "toast error" : "toast";
    box.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (box.hidden = true), 3000);
}

function goToLogin() {
    window.location.href = LOGIN_PAGE;
}

function httpError(message, status) {
    const error = new Error(message);
    error.status = status;
    return error;
}

async function api(path) {
    const headers = { "Content-Type": "application/json" };
    const token = sessionStorage.getItem(TOKEN_KEY);
    if (token) headers.Authorization = `Bearer ${token}`;

    const response = await fetch(API + path, { headers });
    const data = await response.json().catch(() => ({}));
    if (response.status === 401) {
        goToLogin();
        throw httpError(data.message || "Please log in", 401);
    }
    if (!response.ok) {
        throw httpError(data.message || "Something went wrong.", response.status);
    }
    return data;
}

function logout() {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem("lf_user");
    goToLogin();
}

$("logoutBtn").addEventListener("click", logout);
$("backToLogin").addEventListener("click", goToLogin);

const sidebarToggle = $("sidebarToggle");
const isMobileSidebar = window.matchMedia("(max-width: 760px)");

function setMobileSidebar(expanded) {
    $("dashView").classList.toggle("sidebar-mobile-expanded", expanded);
    sidebarToggle.setAttribute("aria-expanded", String(expanded));
    sidebarToggle.setAttribute("aria-label", expanded ? "Close sidebar" : "Expand sidebar");
    sidebarToggle.title = expanded ? "Close sidebar" : "Expand sidebar";
    sidebarToggle.textContent = expanded ? "‹" : "›";
}

function syncSidebarViewport() {
    if (isMobileSidebar.matches) {
        $("dashView").classList.remove("sidebar-collapsed");
        setMobileSidebar(false);
    } else {
        $("dashView").classList.remove("sidebar-mobile-expanded");
        const collapsed = $("dashView").classList.contains("sidebar-collapsed");
        sidebarToggle.setAttribute("aria-expanded", String(!collapsed));
        sidebarToggle.setAttribute("aria-label", collapsed ? "Expand sidebar" : "Minimize sidebar");
        sidebarToggle.title = collapsed ? "Expand sidebar" : "Minimize sidebar";
        sidebarToggle.textContent = "‹";
    }
}

sidebarToggle.addEventListener("click", () => {
    if (isMobileSidebar.matches) {
        setMobileSidebar(!$("dashView").classList.contains("sidebar-mobile-expanded"));
    } else {
        $("dashView").classList.toggle("sidebar-collapsed");
        syncSidebarViewport();
    }
});

$("dashView").addEventListener("click", event => {
    if (event.target === $("dashView") && isMobileSidebar.matches) setMobileSidebar(false);
});

isMobileSidebar.addEventListener("change", syncSidebarViewport);
syncSidebarViewport();

function renderTable(table, columns, rows, emptyText) {
    table.textContent = "";

    const head = document.createElement("thead");
    const headRow = document.createElement("tr");
    columns.forEach(column => headRow.append(make("th", column.label)));
    head.append(headRow);

    const body = document.createElement("tbody");
    if (!rows.length) {
        const row = document.createElement("tr");
        const cell = make("td", emptyText, "empty");
        cell.colSpan = columns.length;
        row.append(cell);
        body.append(row);
    }

    rows.forEach(rowData => {
        const row = document.createElement("tr");
        columns.forEach(column => {
            const cell = document.createElement("td");
            const value = column.cell(rowData);
            if (value instanceof Node) cell.append(value);
            else cell.textContent = value ?? "";
            row.append(cell);
        });
        body.append(row);
    });

    table.append(head, body);
}

async function loadOverview() {
    try {
        const data = await api("/admin/stats");
        const cards = [
            ["Total reports", data.items.total, ""],
            ["Lost reports", data.items.lost, ""],
            ["Found reports", data.items.found, ""],
            ["Open", data.items.open, "good"],
            ["Pending", data.items.pending, "warn"],
            ["Returned", data.items.returned, ""],
            ["Waiting for reporter", data.claims.pending, "warn"],
            ["Awaiting verification", data.claims.approved, "warn"],
            ["Registered users", data.users, ""]
        ];

        $("statCards").replaceChildren();
        cards.forEach(([label, value, style]) => {
            const card = make("div", "", `stat ${style}`);
            card.append(make("div", String(value), "num"), make("div", label, "label"));
            $("statCards").append(card);
        });

        renderTable($("recentTable"), [
            { label: "Item", cell: report => report.title },
            { label: "Type", cell: report => pill(report.type) },
            { label: "Location", cell: report => report.location },
            { label: "Date", cell: report => report.date },
            { label: "Status", cell: report => pill(report.status) }
        ], data.recentItems, "No reports yet.");
    } catch (error) {
        toast(error.message, true);
    }
}

async function start() {
    try {
        const data = await api("/admin/me");
        const name = data.user.name.trim();
        $("adminName").textContent = name;
        $("adminAvatar").textContent = name.split(/\s+/).slice(0, 2)
            .map(part => part.charAt(0)).join("").toUpperCase() || "A";
        $("loadingView").hidden = true;
        $("dashView").hidden = false;
        await loadOverview();
    } catch (error) {
        if (error.status === 401) return;
        $("loadingView").hidden = true;
        $("deniedView").hidden = false;
        $("deniedMessage").textContent =
            error.status === 403
                ? "You are logged in, but your account is not an administrator."
                : !error.status
                    ? "Cannot reach the server. Is it running?"
                    : error.message;
    }
}

start();
