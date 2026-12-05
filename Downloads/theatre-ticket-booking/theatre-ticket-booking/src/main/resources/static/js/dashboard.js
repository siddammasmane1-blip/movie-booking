/* Dashboard: live API check + totals */
(() => {
  'use strict';
  const { $, API, escapeHtml, money, fmtDate, todayISO } = Box;
  Box.renderNav('dashboard');
  $('apiBase').textContent = API;

  async function probe(path) {
    const started = performance.now();
    try {
      const res = await fetch(API + path, { headers: { Accept: 'application/json' } });
      let data = null;
      try { data = await res.json(); } catch (e) { /* ignore */ }
      return { path, ok: res.ok, status: res.status, ms: Math.round(performance.now() - started), data };
    } catch (e) {
      return { path, ok: false, status: 0, ms: Math.round(performance.now() - started), data: null };
    }
  }

  function setPill(kind, text) {
    $('apiPill').className = 'api-pill ' + kind;
    $('apiPillText').textContent = text;
  }

  function renderProbes(results) {
    $('apiRows').innerHTML = results.map((r) => `
      <tr>
        <td><span class="method">GET</span><code>${escapeHtml('/api/v1' + r.path)}</code></td>
        <td class="text-end ${r.ok ? 'code-ok' : 'code-bad'}">${r.status ? r.status + (r.ok ? ' OK' : '') : 'No response'}</td>
        <td class="text-end">${r.ms} ms</td>
        <td class="text-end">${Array.isArray(r.data) ? r.data.length : '-'}</td>
      </tr>`).join('');
  }

  function renderData(movies, bookings) {
    const seats = bookings.reduce((s, b) => s + b.seatsBooked, 0);
    const revenue = bookings.reduce((s, b) => s + Number(b.totalAmount), 0);
    $('mMovies').textContent = movies.length;
    $('mBookings').textContent = bookings.length;
    $('mSeats').textContent = seats.toLocaleString('en-IN');
    $('mRevenue').textContent = money(revenue);

    const latest = bookings.slice(0, 5);
    $('latestRows').innerHTML = latest.map((b) => `
      <tr>
        <td class="cell-id">#${b.bookingId}</td>
        <td>${escapeHtml(b.customerName)}</td>
        <td class="cell-movie">${escapeHtml(b.movieName)}</td>
        <td><div>${escapeHtml(fmtDate(b.showDate))}</div><div class="cell-time">${escapeHtml(b.showTime)}</div></td>
        <td class="text-end"><span class="seat-pill">${b.seatsBooked}</span></td>
        <td class="text-end cell-total">${money(b.totalAmount)}</td>
      </tr>`).join('');
    $('latestEmpty').classList.toggle('d-none', latest.length > 0);

    const byMovie = {};
    bookings.forEach((b) => { byMovie[b.movieName] = (byMovie[b.movieName] || 0) + Number(b.totalAmount); });
    const rows = Object.entries(byMovie).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const max = rows.length ? rows[0][1] : 0;
    $('revenueBars').innerHTML = rows.map(([name, total]) => `
      <div class="bar-row">
        <span class="bar-name" title="${escapeHtml(name)}">${escapeHtml(name)}</span>
        <div class="bar-track"><div class="bar-fill" style="width:${max ? Math.max(4, (total / max) * 100) : 0}%"></div></div>
        <span class="bar-val">${money(total)}</span>
      </div>`).join('');
    $('revenueEmpty').classList.toggle('d-none', rows.length > 0);
  }

  async function run() {
    setPill('', 'Checking...');
    $('apiHelp').classList.add('d-none');

    const first = await probe('/movies');
    const [bookings, byDate, byMovie, byCustomer] = await Promise.all([
      probe('/theatre-bookings'),
      probe('/theatre-bookings/reports/date?showDate=' + todayISO()),
      probe('/theatre-bookings/reports/movie?movieName=' +
        encodeURIComponent(Array.isArray(first.data) && first.data[0] ? first.data[0].title : 'test')),
      probe('/theatre-bookings/reports/customer?customerName=test')
    ]);
    const all = [first, bookings, byDate, byMovie, byCustomer];
    renderProbes(all);

    const good = all.filter((r) => r.ok).length;
    if (good === all.length) setPill('ok', 'API working');
    else if (good === 0) { setPill('bad', 'Not reachable'); $('apiHelp').classList.remove('d-none'); }
    else setPill('warn', `${good} of ${all.length} endpoints working`);

    renderData(Array.isArray(first.data) ? first.data : [], Array.isArray(bookings.data) ? bookings.data : []);
  }

  $('btnRecheck').addEventListener('click', run);
  run();
})();
