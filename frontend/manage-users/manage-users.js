const API = '/api/admin/users';
const state = { users: [], query: '', filter: 'all' };
const $ = (id) => document.getElementById(id);

function el(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

async function request(url, options = {}) {
  let key = sessionStorage.getItem('adminKey');
  if (!key) {
    key = prompt('Enter the admin key') || '';
    sessionStorage.setItem('adminKey', key);
  }
  const res = await fetch(url, {
    ...options,
    headers: { 'Content-Type': 'application/json', 'x-admin-key': key },
  });
  const data = await res.json();
  if (res.status === 401) sessionStorage.removeItem('adminKey');
  if (!res.ok) throw new Error(data.message);
  return data;
}

function userRow(user) {
  const row = el('li', '', '');
  const info = el('div', 'info', '');
  const date = new Date(user.registeredAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  info.append(el('b', '', user.name), el('div', '', user.email), el('div', '', `Registered: ${date}`));
  const badge = el('span', user.isActive ? 'badge yes' : 'badge', user.isActive ? 'Active' : 'Inactive');
  row.append(el('span', 'avatar', user.name.charAt(0).toUpperCase()), info, badge);
  row.append(statusMenu(user));
  return row;
}

function render() {
  const query = state.query.toLowerCase();
  const shown = state.users.filter((u) =>
    (state.filter === 'all' || u.isActive === (state.filter === 'active')) &&
    `${u.name} ${u.email}`.toLowerCase().includes(query));
  $('list').replaceChildren(...shown.map(userRow));
  $('message').textContent = shown.length ? '' : 'No users match.';
}

async function load() {
  try {
    const { users, counts } = await request(API);
    state.users = users;
    for (const name of ['total', 'active', 'inactive']) $(name).textContent = counts[name];
    render();
  } catch (err) {
    $('message').textContent = `${err.message}. Refresh to try again.`;
  }
}

$('search').addEventListener('input', (e) => {
  state.query = e.target.value.trim();
  render();
});

document.querySelectorAll('[data-filter]').forEach((button) => {
  button.addEventListener('click', () => {
    state.filter = button.dataset.filter;
    document.querySelector('.on').classList.remove('on');
    button.classList.add('on');
    render();
  });
});

function statusMenu(user) {
  const menu = el('details', '', '');
  const button = el('button', '', user.isActive ? 'Deactivate' : 'Activate');
  button.addEventListener('click', async () => {
    try {
      await request(`${API}/${encodeURIComponent(user.id)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !user.isActive }),
      });
      await load();
    } catch (err) {
      $('message').textContent = err.message;
    }
  });
  menu.append(el('summary', '', '⋮'), button);
  return menu;
}

$('logout').addEventListener('click', () => {
  sessionStorage.removeItem('adminKey');
  location.reload();
});

load();
