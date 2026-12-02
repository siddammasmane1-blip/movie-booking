/* Theatre Ticket Booking - frontend logic (vanilla JS + fetch) */
const API = '/api/v1/theatre-bookings';

const NAV = [
  { page: 'dashboard', href: 'index.html',  label: 'Dashboard',   icon: 'bi-speedometer2',     color: '#c9973a' },
  { page: 'add',       href: 'add.html',    label: 'Add booking', icon: 'bi-plus-circle',      color: '#3fb6c2' },
  { page: 'update',    href: 'update.html', label: 'Update',      icon: 'bi-pencil-square',    color: '#f0913a' },
  { page: 'delete',    href: 'delete.html', label: 'Cancel',      icon: 'bi-trash3',           color: '#ef5b76' },
  { page: 'report',    href: 'report.html', label: 'Reports',     icon: 'bi-bar-chart-line',   color: '#a98be0' }
];

const money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });
const $ = (id) => document.getElementById(id);
const page = document.body.dataset.page;

/* ---------- helpers ---------- */
function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function fmtDate(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function renderNav() {
  const side = $('side');
  if (!side) return;
  side.innerHTML = `
    <a class="brand" href="index.html">
      <span class="mark"><i class="bi bi-ticket-perforated"></i></span>
      <span><strong>Curtain Call</strong><small>Theatre ticket booking</small></span>
    </a>
    <nav class="nav-links" aria-label="Main">
      ${NAV.map(n => `<a href="${n.href}" style="--c:${n.color}" class="${n.page === page ? 'active' : ''}"
          ${n.page === page ? 'aria-current="page"' : ''}><i class="bi ${n.icon}"></i>${n.label}</a>`).join('')}
    </nav>
    <div class="side-foot">REST API: ${API}</div>`;
}

function toast(message, type = 'ok') {
  const box = document.createElement('div');
  box.className = `toast-note ${type}`;
  box.innerHTML = `<i class="bi ${type === 'ok' ? 'bi-check-circle' : 'bi-exclamation-octagon'}"></i><span>${esc(message)}</span>`;
  $('toasts').appendChild(box);
  setTimeout(() => box.remove(), 4000);
}

function showAlert(targetId, message, type = 'danger') {
  const el = $(targetId);
  if (el) el.innerHTML = message ? `<div class="alert alert-${type}" role="alert">${message}</div>` : '';
}

async function request(url, options = {}) {
  let res;
  try {
    res = await fetch(url, { headers: { 'Content-Type': 'application/json' }, ...options });
  } catch (e) {
    throw new Error('Cannot reach the server. Check that the application is running.');
  }
  if (res.status === 204) return null;
  let data = null;
  try { data = await res.json(); } catch (e) { /* no body */ }
  if (!res.ok) {
    const err = new Error((data && data.message) || `Request failed (${res.status})`);
    err.errors = data && data.errors;
    throw err;
  }
  return data;
}

function errorHtml(err) {
  let html = `<strong>${esc(err.message)}</strong>`;
  if (err.errors) html += '<ul class="mb-0 mt-1">' + Object.values(err.errors).map(m => `<li>${esc(m)}</li>`).join('') + '</ul>';
  return html;
}

function emptyState(title, text) {
  return `<div class="empty"><i class="bi bi-ticket-perforated"></i><strong>${esc(title)}</strong>${esc(text)}</div>`;
}

function bookingsTable(list, actionsFn, withFooter = false) {
  if (!list.length) return emptyState('No bookings found', 'Nothing matches yet.');
  const seats = list.reduce((s, b) => s + b.seatsBooked, 0);
  const total = list.reduce((s, b) => s + Number(b.totalAmount), 0);
  return `<div class="table-wrap"><table class="table">
    <thead><tr><th>ID</th><th>Customer</th><th>Movie</th><th>Show date</th><th>Time</th>
      <th class="text-end">Seats</th><th class="text-end">Total</th>${actionsFn ? '<th class="text-end">Actions</th>' : ''}</tr></thead>
    <tbody>${list.map(b => `<tr>
      <td><span class="id-chip">${b.bookingId}</span></td>
      <td>${esc(b.customerName)}</td><td>${esc(b.movieName)}</td>
      <td>${fmtDate(b.showDate)}</td><td>${esc(b.showTime)}</td>
      <td class="text-end">${b.seatsBooked}</td>
      <td class="text-end money">${money.format(b.totalAmount)}</td>
      ${actionsFn ? `<td class="text-end text-nowrap">${actionsFn(b)}</td>` : ''}</tr>`).join('')}</tbody>
    ${withFooter ? `<tfoot><tr><td colspan="5">Total for ${list.length} booking${list.length > 1 ? 's' : ''}</td>
      <td class="text-end">${seats}</td><td class="text-end money">${money.format(total)}</td>${actionsFn ? '<td></td>' : ''}</tr></tfoot>` : ''}
  </table></div>`;
}

function matches(b, q) {
  q = q.trim().toLowerCase();
  return !q || String(b.bookingId) === q || b.customerName.toLowerCase().includes(q) || b.movieName.toLowerCase().includes(q);
}

/* ---------- booking form (add + update) ---------- */
function formValues() {
  return {
    customerName: $('customerName').value.trim(),
    movieName: $('movieName').value.trim(),
    showDate: $('showDate').value,
    showTime: $('showTime').value,
    seatsBooked: parseInt($('seatsBooked').value, 10),
    unitPrice: parseFloat($('unitPrice').value)
  };
}

function bindTotalPreview() {
  const update = () => {
    const s = parseInt($('seatsBooked').value, 10), p = parseFloat($('unitPrice').value);
    $('totalPreview').textContent = money.format(s > 0 && p > 0 ? s * p : 0);
  };
  $('seatsBooked').addEventListener('input', update);
  $('unitPrice').addEventListener('input', update);
  return update;
}

/* client-side validation mirrors the backend rules */
function validateForm(form) {
  const v = formValues();
  const problems = [];
  if (!(v.seatsBooked > 0)) problems.push('Seats booked must be greater than 0');
  if (!(v.unitPrice > 0)) problems.push('Price per seat must be greater than 0');
  form.classList.add('was-validated');
  if (!form.checkValidity() || problems.length) {
    if (problems.length) showAlert('formAlert', problems.map(esc).join('<br>'));
    return false;
  }
  showAlert('formAlert', '');
  return true;
}

function initAdd() {
  const form = $('bookingForm');
  const updateTotal = bindTotalPreview();
  $('showDate').min = new Date().toISOString().slice(0, 10);

  form.addEventListener('reset', () => {
    form.classList.remove('was-validated');
    showAlert('formAlert', '');
    setTimeout(updateTotal, 0);
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validateForm(form)) return;
    const btn = $('saveBtn');
    btn.disabled = true;
    try {
      const saved = await request(API, { method: 'POST', body: JSON.stringify(formValues()) });
      toast(`Booking #${saved.bookingId} saved. Total ${money.format(saved.totalAmount)}`);
      form.reset();
    } catch (err) {
      showAlert('formAlert', errorHtml(err));
      toast('Booking was not saved', 'err');
    } finally { btn.disabled = false; }
  });
}

/* ---------- update ---------- */
async function initUpdate() {
  const id = new URLSearchParams(location.search).get('id');
  if (id) return initEditForm(id);

  const list = $('pickList');
  list.innerHTML = '<div class="loading">Loading bookings...</div>';
  let all = [];
  try { all = await request(API); } catch (err) { list.innerHTML = `<div class="alert alert-danger">${esc(err.message)}</div>`; return; }
  const draw = () => {
    const rows = all.filter(b => matches(b, $('pickSearch').value)).sort((a, b) => b.bookingId - a.bookingId);
    list.innerHTML = all.length
      ? bookingsTable(rows, b => `<a class="btn btn-edit btn-sm" href="update.html?id=${b.bookingId}"><i class="bi bi-pencil me-1"></i>Edit</a>`)
      : emptyState('No bookings to update', 'Add a booking first, then come back to edit it.');
  };
  $('pickSearch').addEventListener('input', draw);
  draw();
}

async function initEditForm(id) {
  $('pickView').classList.add('d-none');
  $('editView').classList.remove('d-none');
  const form = $('bookingForm');
  const updateTotal = bindTotalPreview();
  let booking;
  try {
    booking = await request(`${API}/${encodeURIComponent(id)}`);
  } catch (err) {
    $('editView').innerHTML = `<div class="panel">${emptyState('Booking not found', err.message)}
      <div class="text-center"><a class="btn btn-accent" href="update.html">Back to bookings</a></div></div>`;
    return;
  }
  $('updateSub').textContent = `Editing the booking for ${booking.customerName}.`;
  $('editId').textContent = '#' + booking.bookingId;
  $('customerName').value = booking.customerName;
  $('movieName').value = booking.movieName;
  $('showDate').value = booking.showDate;
  $('showTime').value = toTimeInput(booking.showTime);
  $('seatsBooked').value = booking.seatsBooked;
  $('unitPrice').value = booking.unitPrice;
  updateTotal();

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validateForm(form)) return;
    const btn = $('saveBtn');
    btn.disabled = true;
    try {
      const saved = await request(`${API}/${booking.bookingId}`, { method: 'PUT', body: JSON.stringify(formValues()) });
      toast(`Booking #${saved.bookingId} updated. Total ${money.format(saved.totalAmount)}`);
      setTimeout(() => { location.href = 'update.html'; }, 1200);
    } catch (err) {
      showAlert('formAlert', errorHtml(err));
      toast('Changes were not saved', 'err');
      btn.disabled = false;
    }
  });
}

/* time inputs need HH:mm, but older rows may hold "6:30 PM" */
function toTimeInput(t) {
  const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i.exec((t || '').trim());
  if (!m) return '';
  let h = parseInt(m[1], 10);
  if (m[3]) { const pm = m[3].toUpperCase() === 'PM'; h = (h % 12) + (pm ? 12 : 0); }
  return String(h).padStart(2, '0') + ':' + m[2];
}

/* ---------- delete ---------- */
async function initDelete() {
  const list = $('delList');
  const modal = new bootstrap.Modal($('confirmModal'));
  let all = [], pending = null;

  async function load() {
    list.innerHTML = '<div class="loading">Loading bookings...</div>';
    try { all = await request(API); } catch (err) { list.innerHTML = `<div class="alert alert-danger">${esc(err.message)}</div>`; return; }
    draw();
  }
  function draw() {
    const rows = all.filter(b => matches(b, $('delSearch').value)).sort((a, b) => b.bookingId - a.bookingId);
    list.innerHTML = all.length
      ? bookingsTable(rows, b => `<button class="btn btn-cancel btn-sm" data-id="${b.bookingId}"><i class="bi bi-x-circle me-1"></i>Cancel</button>`)
      : emptyState('No bookings to cancel', 'Every booking has been cleared.');
  }

  list.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-id]');
    if (!btn) return;
    pending = all.find(b => b.bookingId === Number(btn.dataset.id));
    $('confirmBody').innerHTML = `Booking <strong>#${pending.bookingId}</strong> for <strong>${esc(pending.customerName)}</strong>
      (${esc(pending.movieName)}, ${fmtDate(pending.showDate)} ${esc(pending.showTime)}, ${pending.seatsBooked} seats)
      will be removed. This cannot be undone.`;
    modal.show();
  });

  $('confirmBtn').addEventListener('click', async () => {
    if (!pending) return;
    const btn = $('confirmBtn');
    btn.disabled = true;
    try {
      await request(`${API}/${pending.bookingId}`, { method: 'DELETE' });
      toast(`Booking #${pending.bookingId} cancelled`);
      modal.hide();
      await load();
    } catch (err) {
      toast(err.message, 'err');
    } finally { btn.disabled = false; pending = null; }
  });

  $('delSearch').addEventListener('input', draw);
  load();
}

/* ---------- dashboard ---------- */
async function initDashboard() {
  let all;
  try { all = await request(API); } catch (err) {
    $('stats').innerHTML = `<div class="alert alert-danger w-100">${esc(err.message)}</div>`;
    return;
  }
  const seats = all.reduce((s, b) => s + b.seatsBooked, 0);
  const revenue = all.reduce((s, b) => s + Number(b.totalAmount), 0);
  const byMovie = {};
  all.forEach(b => {
    const k = b.movieName.toLowerCase();
    byMovie[k] = byMovie[k] || { name: b.movieName, count: 0, seats: 0, revenue: 0 };
    byMovie[k].count++; byMovie[k].seats += b.seatsBooked; byMovie[k].revenue += Number(b.totalAmount);
  });
  const movies = Object.values(byMovie).sort((a, b) => b.revenue - a.revenue);

  const stub = (cls, label, value, icon) => `<div class="stub ${cls}"><div><div class="label">${label}</div>
    <div class="value">${value}</div></div><div class="icon"><i class="bi ${icon}"></i></div></div>`;
  $('stats').innerHTML =
    stub('s1', 'Total bookings', all.length, 'bi-ticket-perforated') +
    stub('s2', 'Seats sold', seats, 'bi-person-workspace') +
    stub('s3', 'Revenue', money.format(revenue), 'bi-cash-coin') +
    stub('s4', 'Movies showing', movies.length, 'bi-film');

  const recent = [...all].sort((a, b) => b.bookingId - a.bookingId).slice(0, 6);
  $('recent').innerHTML = all.length ? bookingsTable(recent)
    : emptyState('No bookings yet', 'Add your first booking to see it here.');

  const max = movies.length ? movies[0].revenue : 1;
  $('movies').innerHTML = movies.length ? movies.slice(0, 6).map(m => `<div class="bar-row">
      <div class="top"><span>${esc(m.name)}</span><span>${money.format(m.revenue)}</span></div>
      <div class="bar-track"><div class="bar-fill" style="width:${Math.max(4, m.revenue / max * 100)}%"></div></div>
      <small class="text-muted">${m.count} booking${m.count > 1 ? 's' : ''}, ${m.seats} seats</small></div>`).join('')
    : emptyState('No movies yet', 'Movie totals appear after the first booking.');
}

/* ---------- reports ---------- */
function initReport() {
  const cfg = {
    date:     { label: 'Show date',     type: 'date', param: 'showDate',     path: 'date',     ph: '' },
    movie:    { label: 'Movie name',    type: 'text', param: 'movieName',    path: 'movie',    ph: 'e.g. Kantara' },
    customer: { label: 'Customer name', type: 'text', param: 'customerName', path: 'customer', ph: 'e.g. Anita Rao' }
  };
  let current = 'date';
  const input = $('reportInput');

  $('reportTabs').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-type]');
    if (!b) return;
    current = b.dataset.type;
    document.querySelectorAll('#reportTabs button').forEach(x => x.classList.toggle('active', x === b));
    $('reportLabel').textContent = cfg[current].label;
    input.type = cfg[current].type;
    input.placeholder = cfg[current].ph;
    input.value = '';
    $('reportResult').innerHTML = '';
    showAlert('reportAlert', '');
  });

  $('reportForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const value = input.value.trim();
    showAlert('reportAlert', '');
    if (!value) { showAlert('reportAlert', `Enter a ${cfg[current].label.toLowerCase()} to run the report.`, 'warning'); return; }
    const c = cfg[current];
    $('reportResult').innerHTML = '<div class="loading">Running report...</div>';
    try {
      const rows = await request(`${API}/reports/${c.path}?${c.param}=${encodeURIComponent(value)}`);
      const seats = rows.reduce((s, b) => s + b.seatsBooked, 0);
      const total = rows.reduce((s, b) => s + Number(b.totalAmount), 0);
      $('reportResult').innerHTML = rows.length
        ? `<div class="mini-stats">
             <div><small>Bookings</small><b>${rows.length}</b></div>
             <div><small>Seats</small><b>${seats}</b></div>
             <div><small>Revenue</small><b>${money.format(total)}</b></div></div>` + bookingsTable(rows, null, true)
        : emptyState('No bookings found', `Nothing matches that ${c.label.toLowerCase()}.`);
    } catch (err) {
      $('reportResult').innerHTML = '';
      showAlert('reportAlert', errorHtml(err));
    }
  });
}

/* ---------- boot ---------- */
renderNav();
({ dashboard: initDashboard, add: initAdd, update: initUpdate, delete: initDelete, report: initReport })[page]?.();
