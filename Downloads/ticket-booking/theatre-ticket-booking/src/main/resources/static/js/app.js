/* ==========================================================
   Box Office - Theatre Ticket Booking (Vanilla JS + fetch)
   API base: /api/v1/theatre-bookings
   ========================================================== */
(() => {
  'use strict';

  const API = '/api/v1/theatre-bookings';

  const state = {
    all: [],            // every booking (stats + suggestions)
    shown: [],          // rows currently in the table
    report: { type: 'all', value: '' },
    deleteId: null
  };

  // ---------- tiny helpers ----------
  const $ = (id) => document.getElementById(id);

  const els = {
    rows: $('bookingRows'),
    empty: $('emptyState'),
    emptyTitle: $('emptyTitle'),
    emptyText: $('emptyText'),
    resultText: $('resultText'),
    resultTotals: $('resultTotals'),
    reportForm: $('reportForm'),
    reportValue: $('reportValue'),
    btnSearch: $('btnSearch'),
    form: $('bookingForm'),
    formAlert: $('formAlert'),
    modalTitle: $('bookingModalTitle'),
    btnSave: $('btnSave'),
    deleteDetail: $('deleteDetail'),
    btnConfirmDelete: $('btnConfirmDelete'),
    toastHost: $('toastHost')
  };

  const bookingModal = new bootstrap.Modal($('bookingModal'));
  const deleteModal = new bootstrap.Modal($('deleteModal'));

  const FIELDS = ['customerName', 'movieName', 'showDate', 'showTime', 'seatsBooked', 'unitPrice'];
  const money = (n) => '\u20B9' + Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (c) => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
  }

  /** yyyy-MM-dd -> 02 Dec 2026 (no Date object, so no timezone shifts). */
  function fmtDate(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    return m ? `${m[3]} ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : (iso || '');
  }

  /** "19:30" or "07:30 PM" -> { h, m } in 24h, or null. */
  function parseTime(value) {
    const m = /^(\d{1,2}):(\d{2})\s?(AM|PM)?$/i.exec((value || '').trim());
    if (!m) return null;
    let h = Number(m[1]);
    const min = Number(m[2]);
    const ap = m[3] ? m[3].toUpperCase() : null;
    if (ap) {
      if (h < 1 || h > 12) return null;
      if (ap === 'PM' && h !== 12) h += 12;
      if (ap === 'AM' && h === 12) h = 0;
    }
    if (h > 23 || min > 59) return null;
    return { h, m: min };
  }

  function fmtTime(value) {
    const t = parseTime(value);
    if (!t) return value || '';
    const ap = t.h >= 12 ? 'PM' : 'AM';
    const h12 = t.h % 12 === 0 ? 12 : t.h % 12;
    return `${String(h12).padStart(2, '0')}:${String(t.m).padStart(2, '0')} ${ap}`;
  }

  function toTimeInput(value) {
    const t = parseTime(value);
    return t ? `${String(t.h).padStart(2, '0')}:${String(t.m).padStart(2, '0')}` : '';
  }

  // ---------- API ----------
  async function api(path = '', options = {}) {
    let res;
    try {
      res = await fetch(API + path, {
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        ...options
      });
    } catch (e) {
      const err = new Error('Cannot reach the server. Check that the application is running.');
      err.fieldErrors = {};
      throw err;
    }
    if (res.status === 204) return null;

    let data = null;
    try { data = await res.json(); } catch (e) { /* body may be empty */ }

    if (!res.ok) {
      const err = new Error((data && data.message) || `Request failed (${res.status})`);
      err.status = res.status;
      err.fieldErrors = (data && data.fieldErrors) || {};
      throw err;
    }
    return data;
  }

  // ---------- toasts ----------
  function toast(message, type = 'success') {
    const el = document.createElement('div');
    el.className = `toast align-items-center toast-${type}`;
    el.setAttribute('role', type === 'error' ? 'alert' : 'status');
    el.innerHTML = `
      <div class="d-flex">
        <div class="toast-body">${escapeHtml(message)}</div>
        <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
      </div>`;
    els.toastHost.appendChild(el);
    const t = new bootstrap.Toast(el, { delay: type === 'error' ? 6000 : 3500 });
    el.addEventListener('hidden.bs.toast', () => el.remove());
    t.show();
  }

  // ---------- rendering ----------
  function renderStats() {
    const seats = state.all.reduce((s, b) => s + Number(b.seatsBooked || 0), 0);
    const revenue = state.all.reduce((s, b) => s + Number(b.totalAmount || 0), 0);
    $('statBookings').textContent = state.all.length.toLocaleString('en-IN');
    $('statSeats').textContent = seats.toLocaleString('en-IN');
    $('statRevenue').textContent = money(revenue);
  }

  function renderSuggestions() {
    const uniq = (key) => [...new Set(state.all.map((b) => b[key]))].sort((a, b) => a.localeCompare(b));
    $('movieList').innerHTML = uniq('movieName').map((v) => `<option value="${escapeHtml(v)}"></option>`).join('');
    $('customerList').innerHTML = uniq('customerName').map((v) => `<option value="${escapeHtml(v)}"></option>`).join('');
  }

  function renderTable() {
    const list = state.shown;
    els.rows.innerHTML = list.map((b) => `
      <tr>
        <td class="cell-id">#${b.bookingId}</td>
        <td>${escapeHtml(b.customerName)}</td>
        <td class="cell-movie">${escapeHtml(b.movieName)}</td>
        <td>
          <div>${escapeHtml(fmtDate(b.showDate))}</div>
          <div class="cell-time">${escapeHtml(fmtTime(b.showTime))}</div>
        </td>
        <td class="text-end"><span class="seat-pill">${b.seatsBooked}</span></td>
        <td class="text-end">${money(b.unitPrice)}</td>
        <td class="text-end cell-total">${money(b.totalAmount)}</td>
        <td class="text-end text-nowrap">
          <button type="button" class="btn btn-icon btn-sm me-1" data-action="edit" data-id="${b.bookingId}"
                  title="Edit booking" aria-label="Edit booking ${b.bookingId}"><i class="bi bi-pencil"></i></button>
          <button type="button" class="btn btn-icon btn-sm danger" data-action="delete" data-id="${b.bookingId}"
                  title="Cancel booking" aria-label="Cancel booking ${b.bookingId}"><i class="bi bi-trash3"></i></button>
        </td>
      </tr>`).join('');

    const isEmpty = list.length === 0;
    els.empty.classList.toggle('d-none', !isEmpty);
    document.querySelector('.table-responsive').classList.toggle('d-none', isEmpty);

    if (isEmpty) {
      const filtered = state.report.type !== 'all';
      els.emptyTitle.textContent = filtered ? 'No bookings match' : 'No bookings yet';
      els.emptyText.textContent = filtered
        ? 'Try a different value, or clear the search to see every booking.'
        : 'Add the first booking to see it listed here.';
    }

    // summary line
    const seats = list.reduce((s, b) => s + Number(b.seatsBooked || 0), 0);
    const revenue = list.reduce((s, b) => s + Number(b.totalAmount || 0), 0);
    const count = list.length;
    const noun = count === 1 ? 'booking' : 'bookings';
    const { type, value } = state.report;
    let label = `Showing all ${count} ${noun}`;
    if (type === 'date') label = `${count} ${noun} for ${fmtDate(value)}`;
    if (type === 'movie') label = `${count} ${noun} for the movie "${value}"`;
    if (type === 'customer') label = `${count} ${noun} for customer "${value}"`;
    els.resultText.textContent = label;
    els.resultTotals.textContent = count ? `${seats} seats \u00B7 ${money(revenue)}` : '';
  }

  // ---------- loading + reports ----------
  async function loadAll() {
    state.all = await api();
    renderStats();
    renderSuggestions();
  }

  async function loadShown() {
    const { type, value } = state.report;
    const v = encodeURIComponent(value);
    if (type === 'date') state.shown = await api(`/reports/date?showDate=${v}`);
    else if (type === 'movie') state.shown = await api(`/reports/movie?movieName=${v}`);
    else if (type === 'customer') state.shown = await api(`/reports/customer?customerName=${v}`);
    else state.shown = state.all;
    renderTable();
  }

  async function refresh() {
    try {
      await loadAll();
      await loadShown();
    } catch (e) {
      els.resultText.textContent = 'Could not load bookings';
      toast(e.message, 'error');
    }
  }

  function selectedType() {
    return document.querySelector('input[name="reportType"]:checked').value;
  }

  function syncReportInput() {
    const type = selectedType();
    const input = els.reportValue;
    input.value = '';
    input.removeAttribute('list');
    input.disabled = type === 'all';
    els.btnSearch.disabled = type === 'all';

    if (type === 'date') { input.type = 'date'; input.placeholder = ''; }
    else {
      input.type = 'text';
      if (type === 'movie') { input.placeholder = 'Movie name, e.g. Dune'; input.setAttribute('list', 'movieList'); }
      else if (type === 'customer') { input.placeholder = 'Customer name'; input.setAttribute('list', 'customerList'); }
      else input.placeholder = 'Choose a report type to search';
    }
    if (type === 'all') clearReport();
    else input.focus();
  }

  async function clearReport() {
    state.report = { type: 'all', value: '' };
    document.getElementById('rtAll').checked = true;
    els.reportValue.type = 'text';
    els.reportValue.value = '';
    els.reportValue.disabled = true;
    els.reportValue.removeAttribute('list');
    els.reportValue.placeholder = 'Choose a report type to search';
    els.btnSearch.disabled = true;
    await refresh();
  }

  // ---------- form ----------
  function setFieldError(name, message) {
    const input = $('f-' + name);
    input.classList.toggle('is-invalid', Boolean(message));
    const fb = input.parentElement.querySelector('.invalid-feedback');
    if (fb) fb.textContent = message || '';
  }

  function clearErrors() {
    FIELDS.forEach((f) => setFieldError(f, ''));
    els.formAlert.classList.add('d-none');
    els.formAlert.textContent = '';
  }

  function readForm() {
    return {
      customerName: $('f-customerName').value.trim(),
      movieName: $('f-movieName').value.trim(),
      showDate: $('f-showDate').value,
      showTime: $('f-showTime').value,
      seatsBooked: $('f-seatsBooked').value === '' ? null : Number($('f-seatsBooked').value),
      unitPrice: $('f-unitPrice').value === '' ? null : Number($('f-unitPrice').value)
    };
  }

  /** Client-side validation mirroring the server rules. */
  function validate(d) {
    const errors = {};
    if (!d.customerName) errors.customerName = 'Enter the customer name.';
    else if (d.customerName.length > 100) errors.customerName = 'Use 100 characters or fewer.';

    if (!d.movieName) errors.movieName = 'Enter the movie name.';
    else if (d.movieName.length > 100) errors.movieName = 'Use 100 characters or fewer.';

    if (!d.showDate) errors.showDate = 'Choose the show date.';
    if (!d.showTime || !parseTime(d.showTime)) errors.showTime = 'Choose the show time.';

    if (d.seatsBooked === null || !Number.isInteger(d.seatsBooked)) errors.seatsBooked = 'Enter a whole number of seats.';
    else if (d.seatsBooked < 1) errors.seatsBooked = 'Seats must be greater than 0.';
    else if (d.seatsBooked > 500) errors.seatsBooked = 'You can book at most 500 seats.';

    if (d.unitPrice === null || Number.isNaN(d.unitPrice)) errors.unitPrice = 'Enter the ticket price.';
    else if (d.unitPrice <= 0) errors.unitPrice = 'Price must be greater than 0.';
    else if (Math.round(d.unitPrice * 100) / 100 !== d.unitPrice) errors.unitPrice = 'Use at most 2 decimal places.';
    return errors;
  }

  function updatePreview() {
    const d = readForm();
    $('pv-movie').textContent = d.movieName || 'Movie title';
    $('pv-customer').textContent = d.customerName || 'Customer';
    $('pv-date').textContent = d.showDate ? fmtDate(d.showDate) : 'Pick a date';
    $('pv-time').textContent = d.showTime ? fmtTime(d.showTime) : 'Pick a time';
    const seats = d.seatsBooked > 0 ? d.seatsBooked : 0;
    const price = d.unitPrice > 0 ? d.unitPrice : 0;
    $('pv-seats').textContent = seats;
    $('pv-total').textContent = money(seats * price);
    $('pv-calc').textContent = seats && price ? `${seats} x ${money(price)}` : 'Seats x ticket price';
  }

  function openForm(booking) {
    clearErrors();
    els.form.reset();
    $('f-bookingId').value = booking ? booking.bookingId : '';
    els.modalTitle.textContent = booking ? `Edit booking #${booking.bookingId}` : 'New booking';
    els.btnSave.textContent = booking ? 'Save changes' : 'Save booking';
    if (booking) {
      $('f-customerName').value = booking.customerName;
      $('f-movieName').value = booking.movieName;
      $('f-showDate').value = booking.showDate;
      $('f-showTime').value = toTimeInput(booking.showTime);
      $('f-seatsBooked').value = booking.seatsBooked;
      $('f-unitPrice').value = booking.unitPrice;
    }
    updatePreview();
    bookingModal.show();
  }

  async function saveBooking(event) {
    event.preventDefault();
    clearErrors();

    const data = readForm();
    const errors = validate(data);
    if (Object.keys(errors).length) {
      Object.entries(errors).forEach(([f, msg]) => setFieldError(f, msg));
      const first = FIELDS.find((f) => errors[f]);
      if (first) $('f-' + first).focus();
      return;
    }

    const id = $('f-bookingId').value;
    els.btnSave.disabled = true;
    try {
      await api(id ? `/${id}` : '', { method: id ? 'PUT' : 'POST', body: JSON.stringify(data) });
      bookingModal.hide();
      toast(id ? `Booking #${id} updated.` : 'Booking saved.');
      await refresh();
    } catch (e) {
      Object.entries(e.fieldErrors || {}).forEach(([f, msg]) => { if (FIELDS.includes(f)) setFieldError(f, msg); });
      els.formAlert.textContent = e.message;
      els.formAlert.classList.remove('d-none');
    } finally {
      els.btnSave.disabled = false;
    }
  }

  // ---------- delete ----------
  function askDelete(id) {
    const b = state.shown.find((x) => x.bookingId === id);
    if (!b) return;
    state.deleteId = id;
    els.deleteDetail.textContent =
      `#${b.bookingId}: ${b.seatsBooked} seat(s) for "${b.movieName}" on ${fmtDate(b.showDate)} (${b.customerName}).`;
    deleteModal.show();
  }

  async function confirmDelete() {
    const id = state.deleteId;
    if (id == null) return;
    els.btnConfirmDelete.disabled = true;
    try {
      await api(`/${id}`, { method: 'DELETE' });
      deleteModal.hide();
      toast(`Booking #${id} cancelled.`);
      await refresh();
    } catch (e) {
      deleteModal.hide();
      toast(e.message, 'error');
      await refresh();
    } finally {
      els.btnConfirmDelete.disabled = false;
      state.deleteId = null;
    }
  }

  // ---------- events ----------
  $('btnNew').addEventListener('click', () => openForm(null));
  $('btnEmptyNew').addEventListener('click', () => openForm(null));
  els.form.addEventListener('submit', saveBooking);
  els.form.addEventListener('input', (e) => {
    updatePreview();
    const name = e.target.id.replace('f-', '');
    if (FIELDS.includes(name)) setFieldError(name, '');
  });
  els.btnConfirmDelete.addEventListener('click', confirmDelete);

  els.rows.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const id = Number(btn.dataset.id);
    if (btn.dataset.action === 'edit') {
      const booking = state.shown.find((b) => b.bookingId === id);
      if (booking) openForm(booking);
    } else {
      askDelete(id);
    }
  });

  document.querySelectorAll('input[name="reportType"]').forEach((r) => r.addEventListener('change', syncReportInput));

  els.reportForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const type = selectedType();
    const value = els.reportValue.value.trim();
    if (type === 'all') return;
    if (!value) {
      toast(type === 'date' ? 'Choose a show date to search.' : 'Enter a value to search.', 'error');
      els.reportValue.focus();
      return;
    }
    state.report = { type, value };
    try {
      await loadShown();
    } catch (err) {
      toast(err.message, 'error');
    }
  });

  $('btnClear').addEventListener('click', clearReport);

  // ---------- start ----------
  refresh();
})();
