/* Reports: by show date, movie, customer (uses the /reports/* endpoints) */
(() => {
  'use strict';
  const { $, api, escapeHtml, money, fmtDate, todayISO, toast } = Box;
  Box.renderNav('reports');

  const input = $('reportValue');
  const type = () => document.querySelector('input[name="reportType"]:checked').value;

  function syncInput() {
    const t = type();
    input.value = '';
    input.removeAttribute('list');
    if (t === 'date') { input.type = 'date'; input.value = todayISO(); input.placeholder = ''; }
    else {
      input.type = 'text';
      input.placeholder = t === 'movie' ? 'Movie name, e.g. Midnight Express' : 'Customer name';
      input.setAttribute('list', t === 'movie' ? 'movieList' : 'customerList');
    }
  }

  function render(list, label) {
    $('reportRows').innerHTML = list.map((b) => `
      <tr>
        <td class="cell-id">#${b.bookingId}</td>
        <td>${escapeHtml(b.customerName)}</td>
        <td class="cell-movie">${escapeHtml(b.movieName)}</td>
        <td><div>${escapeHtml(fmtDate(b.showDate))}</div><div class="cell-time">${escapeHtml(b.showTime)}</div></td>
        <td class="text-end"><span class="seat-pill">${b.seatsBooked}</span></td>
        <td class="text-end">${money(b.unitPrice)}</td>
        <td class="text-end cell-total">${money(b.totalAmount)}</td>
      </tr>`).join('');
    $('tableWrap').classList.toggle('d-none', list.length === 0);
    $('emptyState').classList.toggle('d-none', list.length > 0);
    $('rBookings').textContent = list.length;
    $('rSeats').textContent = list.reduce((s, b) => s + b.seatsBooked, 0).toLocaleString('en-IN');
    $('rRevenue').textContent = money(list.reduce((s, b) => s + Number(b.totalAmount), 0));
    $('resultText').textContent = `${list.length} ${list.length === 1 ? 'booking' : 'bookings'} ${label}`;
  }

  async function run() {
    $('pageAlert').classList.add('d-none');
    const t = type();
    const value = input.value.trim();
    if (!value) { toast(t === 'date' ? 'Choose a show date.' : 'Enter a name to search.', 'error'); input.focus(); return; }
    const v = encodeURIComponent(value);
    try {
      if (t === 'date') render(await api('/theatre-bookings/reports/date?showDate=' + v), `on ${fmtDate(value)}`);
      else if (t === 'movie') render(await api('/theatre-bookings/reports/movie?movieName=' + v), `for the movie "${value}"`);
      else render(await api('/theatre-bookings/reports/customer?customerName=' + v), `for customer "${value}"`);
    } catch (e) {
      $('pageAlert').textContent = e.message;
      $('pageAlert').classList.remove('d-none');
    }
  }

  async function loadSuggestions() {
    try {
      const [movies, bookings] = await Promise.all([api('/movies'), api('/theatre-bookings')]);
      $('movieList').innerHTML = movies.map((m) => `<option value="${escapeHtml(m.title)}"></option>`).join('');
      const names = [...new Set(bookings.map((b) => b.customerName))].sort();
      $('customerList').innerHTML = names.map((n) => `<option value="${escapeHtml(n)}"></option>`).join('');
    } catch (e) {
      $('pageAlert').textContent = e.message;
      $('pageAlert').classList.remove('d-none');
    }
  }

  document.querySelectorAll('input[name="reportType"]').forEach((r) => r.addEventListener('change', () => { syncInput(); if (type() === 'date') run(); }));
  $('reportForm').addEventListener('submit', (e) => { e.preventDefault(); run(); });

  syncInput();
  loadSuggestions();
  run();
})();
