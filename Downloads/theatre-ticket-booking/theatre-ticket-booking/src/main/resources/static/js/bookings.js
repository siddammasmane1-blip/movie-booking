/* Bookings page: list + add, update, cancel. Seats left are checked against the movie's show. */
(() => {
  'use strict';
  const { $, api, escapeHtml, money, fmtDate, todayISO, toast } = Box;
  Box.renderNav('bookings');

  const FIELDS = ['customerName', 'movieName', 'showDate', 'showTime', 'seatsBooked', 'unitPrice'];
  const state = {
    movies: [],
    bookings: [],
    editing: null,      // booking being edited (or null)
    slots: null,        // availability for the selected movie + date: [{time, seatsLeft}]
    wantTime: '',       // time to select once availability is loaded
    token: 0            // ignores out-of-date availability responses
  };
  const modal = new bootstrap.Modal($('bookingModal'));

  // ---------------------------------------------------------- table
  function movieByTitle(title) {
    return state.movies.find((m) => m.title.toLowerCase() === String(title).toLowerCase());
  }

  function render() {
    const list = state.bookings;
    $('bookingRows').innerHTML = list.map((b) => {
      const movie = movieByTitle(b.movieName);
      const thumb = movie ? `<span class="poster-thumb">${Box.posterHtml(movie)}</span>` : '';
      return `
      <tr>
        <td class="cell-id">#${b.bookingId}</td>
        <td>${escapeHtml(b.customerName)}</td>
        <td><div class="d-flex align-items-center gap-2">${thumb}<span class="cell-movie">${escapeHtml(b.movieName)}</span></div></td>
        <td><div>${escapeHtml(fmtDate(b.showDate))}</div><div class="cell-time">${escapeHtml(b.showTime)}</div></td>
        <td class="text-end"><span class="seat-pill">${b.seatsBooked}</span></td>
        <td class="text-end">${money(b.unitPrice)}</td>
        <td class="text-end cell-total">${money(b.totalAmount)}</td>
        <td class="text-end text-nowrap">
          <button type="button" class="btn btn-icon btn-sm me-1" data-action="edit" data-id="${b.bookingId}" title="Edit booking" aria-label="Edit booking ${b.bookingId}"><i class="bi bi-pencil"></i></button>
          <button type="button" class="btn btn-icon btn-sm danger" data-action="delete" data-id="${b.bookingId}" title="Cancel booking" aria-label="Cancel booking ${b.bookingId}"><i class="bi bi-trash3"></i></button>
        </td>
      </tr>`;
    }).join('');
    $('tableWrap').classList.toggle('d-none', list.length === 0);
    $('emptyState').classList.toggle('d-none', list.length > 0);

    const seats = list.reduce((s, b) => s + b.seatsBooked, 0);
    const revenue = list.reduce((s, b) => s + Number(b.totalAmount), 0);
    $('resultText').textContent = `${list.length} ${list.length === 1 ? 'booking' : 'bookings'}`;
    $('resultTotals').textContent = list.length ? `${seats} seats \u00B7 ${money(revenue)}` : '';
  }

  async function load() {
    $('pageAlert').classList.add('d-none');
    try {
      [state.movies, state.bookings] = await Promise.all([api('/movies'), api('/theatre-bookings')]);
      render();
    } catch (e) {
      $('resultText').textContent = 'Could not load bookings';
      $('pageAlert').textContent = e.message;
      $('pageAlert').classList.remove('d-none');
    }
  }

  // ---------------------------------------------------------- form helpers
  function setError(name, msg) {
    const input = $('f-' + name);
    input.classList.toggle('is-invalid', Boolean(msg));
    const fb = input.parentElement.querySelector('.invalid-feedback');
    if (fb) fb.textContent = msg || '';
  }
  function clearErrors() {
    FIELDS.forEach((f) => setError(f, ''));
    $('formAlert').classList.add('d-none');
    $('formAlert').textContent = '';
  }

  function selectedMovie() {
    return movieByTitle($('f-movieName').value);
  }

  /** Seats the current booking already holds for the selected show (they can be re-used while editing). */
  function ownSeats(time) {
    const b = state.editing;
    if (!b) return 0;
    const movie = selectedMovie();
    const same = movie && b.movieName.toLowerCase() === movie.title.toLowerCase()
      && b.showDate === $('f-showDate').value && b.showTime === time;
    return same ? b.seatsBooked : 0;
  }

  function seatsLeftFor(time) {
    if (!state.slots) return null;
    const slot = state.slots.find((s) => s.time === time);
    return slot ? slot.seatsLeft + ownSeats(time) : null;
  }

  function fillMovieSelect(extraTitle) {
    const titles = state.movies.map((m) => m.title);
    let html = '<option value="">Choose a movie</option>' +
      state.movies.map((m) => `<option value="${escapeHtml(m.title)}">${escapeHtml(m.title)}</option>`).join('');
    if (extraTitle && !titles.some((t) => t.toLowerCase() === extraTitle.toLowerCase())) {
      html += `<option value="${escapeHtml(extraTitle)}">${escapeHtml(extraTitle)} (no longer listed)</option>`;
    }
    $('f-movieName').innerHTML = html;
  }

  function fillTimeSelect() {
    const sel = $('f-showTime');
    const movie = selectedMovie();
    const keep = state.wantTime || sel.value;
    let html = '<option value="">Choose a time</option>';

    if (movie) {
      html += movie.showTimes.map((t) => {
        const left = seatsLeftFor(t);
        const full = left !== null && left <= 0 && t !== keep;
        const label = left === null ? t : `${t}  \u00B7  ${left <= 0 ? 'sold out' : left + ' left'}`;
        return `<option value="${escapeHtml(t)}"${full ? ' disabled' : ''}>${escapeHtml(label)}</option>`;
      }).join('');
    } else if (state.editing && $('f-movieName').value) {
      html += `<option value="${escapeHtml(state.editing.showTime)}">${escapeHtml(state.editing.showTime)}</option>`;
    }
    sel.innerHTML = html;
    if ([...sel.options].some((o) => o.value === keep && !o.disabled)) sel.value = keep;
    state.wantTime = '';
    updateSeatsHint();
  }

  function updateSeatsHint() {
    const hint = $('seatsHint');
    const seats = $('f-seatsBooked');
    const time = $('f-showTime').value;
    const left = time ? seatsLeftFor(time) : null;
    hint.classList.remove('warn');
    if (left === null) {
      hint.textContent = '';
      seats.removeAttribute('max');
      return;
    }
    seats.max = Math.max(left, 1);
    hint.textContent = left > 0 ? `${left} seats left for this show` : 'This show is sold out';
    if (left <= 0) hint.classList.add('warn');
  }

  /** Load seats-left for the chosen movie + date, then refresh time options and price. */
  async function refreshShow() {
    const movie = selectedMovie();
    const date = $('f-showDate').value;
    const token = ++state.token;
    state.slots = null;

    if (movie) {
      $('f-unitPrice').value = movie.ticketPrice;
    } else if (state.editing && $('f-movieName').value) {
      $('f-unitPrice').value = state.editing.unitPrice;
    } else {
      $('f-unitPrice').value = '';
    }

    if (movie && date) {
      try {
        const fresh = await api(`/movies/${movie.movieId}?date=${encodeURIComponent(date)}`);
        if (token !== state.token) return;
        state.slots = fresh.availability;
      } catch (e) {
        if (token !== state.token) return;
        state.slots = null;
      }
    }
    fillTimeSelect();
    updatePreview();
  }

  function readForm() {
    const num = (id) => ($(id).value === '' ? null : Number($(id).value));
    return {
      customerName: $('f-customerName').value.trim(),
      movieName: $('f-movieName').value,
      showDate: $('f-showDate').value,
      showTime: $('f-showTime').value,
      seatsBooked: num('f-seatsBooked'),
      unitPrice: num('f-unitPrice')
    };
  }

  function validate(d) {
    const e = {};
    if (!d.customerName) e.customerName = 'Enter the customer name.';
    if (!d.movieName) e.movieName = 'Choose a movie.';
    if (!d.showDate) e.showDate = 'Choose the show date.';
    if (!d.showTime) e.showTime = 'Choose a show time.';
    if (d.seatsBooked === null || !Number.isInteger(d.seatsBooked)) e.seatsBooked = 'Enter a whole number of seats.';
    else if (d.seatsBooked < 1) e.seatsBooked = 'Seats must be greater than 0.';
    else {
      const left = d.showTime ? seatsLeftFor(d.showTime) : null;
      if (left !== null && d.seatsBooked > left) e.seatsBooked = left > 0 ? `Only ${left} seats left for this show.` : 'This show is sold out.';
    }
    if (d.unitPrice === null || !(d.unitPrice > 0)) e.unitPrice = 'Choose a movie to set the ticket price.';
    return e;
  }

  function updatePreview() {
    const d = readForm();
    $('pv-movie').textContent = d.movieName || 'Movie title';
    $('pv-customer').textContent = d.customerName || 'Customer';
    $('pv-date').textContent = d.showDate ? fmtDate(d.showDate) : 'Pick a date';
    $('pv-time').textContent = d.showTime || 'Pick a time';
    const seats = d.seatsBooked > 0 ? d.seatsBooked : 0;
    const price = d.unitPrice > 0 ? d.unitPrice : 0;
    $('pv-seats').textContent = seats;
    $('pv-total').textContent = money(seats * price);
    $('pv-calc').textContent = seats && price ? `${seats} x ${money(price)}` : 'Seats x ticket price';
  }

  /** prefill: { movieId, date, time } coming from the Movies page */
  async function openForm(booking, prefill) {
    clearErrors();
    $('bookingForm').reset();
    state.editing = booking || null;
    state.slots = null;
    $('f-bookingId').value = booking ? booking.bookingId : '';
    $('bookingModalTitle').textContent = booking ? `Edit booking #${booking.bookingId}` : 'New booking';
    $('btnSave').textContent = booking ? 'Save changes' : 'Save booking';

    fillMovieSelect(booking ? booking.movieName : null);
    $('f-showDate').value = booking ? booking.showDate : (prefill && prefill.date) || todayISO();
    state.wantTime = booking ? booking.showTime : (prefill && prefill.time) || '';

    if (booking) {
      $('f-customerName').value = booking.customerName;
      $('f-movieName').value = movieByTitle(booking.movieName) ? movieByTitle(booking.movieName).title : booking.movieName;
      $('f-seatsBooked').value = booking.seatsBooked;
    } else if (prefill && prefill.movieId) {
      const m = state.movies.find((x) => x.movieId === Number(prefill.movieId));
      if (m) $('f-movieName').value = m.title;
    }
    modal.show();
    await refreshShow();
  }

  async function save(ev) {
    ev.preventDefault();
    clearErrors();
    const data = readForm();
    const errors = validate(data);
    if (Object.keys(errors).length) {
      Object.entries(errors).forEach(([f, m]) => setError(f, m));
      const first = FIELDS.find((f) => errors[f]);
      if (first) $('f-' + first).focus();
      return;
    }
    const id = $('f-bookingId').value;
    $('btnSave').disabled = true;
    try {
      await api(id ? `/theatre-bookings/${id}` : '/theatre-bookings', { method: id ? 'PUT' : 'POST', body: JSON.stringify(data) });
      modal.hide();
      toast(id ? `Booking #${id} updated.` : 'Booking saved.');
      await load();
    } catch (e) {
      Object.entries(e.fieldErrors || {}).forEach(([f, m]) => { if (FIELDS.includes(f)) setError(f, m); });
      $('formAlert').textContent = e.message;
      $('formAlert').classList.remove('d-none');
      if (!e.network) refreshShow();   // seats may have changed
    } finally {
      $('btnSave').disabled = false;
    }
  }

  async function cancelBooking(id) {
    const b = state.bookings.find((x) => x.bookingId === id);
    if (!b) return;
    const ok = await Box.confirmDialog({
      title: 'Cancel this booking?',
      detail: `#${b.bookingId}: ${b.seatsBooked} seat(s) for "${b.movieName}" on ${fmtDate(b.showDate)} at ${b.showTime} (${b.customerName}). The seats are released.`,
      okText: 'Cancel booking'
    });
    if (!ok) return;
    try {
      await api(`/theatre-bookings/${id}`, { method: 'DELETE' });
      toast(`Booking #${id} cancelled.`);
    } catch (e) {
      toast(e.message, 'error');
    }
    await load();
  }

  // ---------------------------------------------------------- events
  $('btnNew').addEventListener('click', () => openForm(null));
  $('btnEmptyNew').addEventListener('click', () => openForm(null));
  $('bookingForm').addEventListener('submit', save);

  $('f-movieName').addEventListener('change', () => { state.wantTime = ''; setError('movieName', ''); setError('showTime', ''); refreshShow(); });
  $('f-showDate').addEventListener('change', () => { state.wantTime = $('f-showTime').value; setError('showDate', ''); refreshShow(); });
  $('f-showTime').addEventListener('change', () => { setError('showTime', ''); updateSeatsHint(); updatePreview(); });
  $('bookingForm').addEventListener('input', (e) => {
    updatePreview();
    const name = e.target.id.replace('f-', '');
    if (FIELDS.includes(name)) setError(name, '');
  });

  $('bookingRows').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const id = Number(btn.dataset.id);
    if (btn.dataset.action === 'edit') openForm(state.bookings.find((b) => b.bookingId === id));
    else cancelBooking(id);
  });

  // ---------------------------------------------------------- start
  (async () => {
    await load();
    const q = new URLSearchParams(location.search);
    if (q.has('book')) openForm(null, { movieId: q.get('book'), date: q.get('date'), time: q.get('time') });
    else if (q.has('new')) openForm(null);
  })();
})();
