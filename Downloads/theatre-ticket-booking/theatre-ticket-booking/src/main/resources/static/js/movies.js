/* Movies page: list with price / timings / seats left + add, update, delete */
(() => {
  'use strict';
  const { $, api, escapeHtml, money, fmtDate, todayISO, normTime, timeMinutes, toast } = Box;
  Box.renderNav('movies');

  const FIELDS = ['title', 'durationMinutes', 'genre', 'language', 'ticketPrice', 'totalSeats'];
  const state = { movies: [], times: [], poster: '' };
  const modal = new bootstrap.Modal($('movieModal'));

  $('dayPicker').value = todayISO();

  // ---------------------------------------------------------- list
  function showRow(movie, slot, day) {
    const left = slot.seatsLeft;
    const cls = left === 0 ? 'none' : (left <= Math.max(5, movie.totalSeats * 0.15) ? 'low' : '');
    const label = left === 0 ? 'Sold out' : `${left} seats left`;
    const inner = `<span class="show-time"><i class="bi bi-clock me-1"></i>${escapeHtml(slot.time)}</span>
                   <span class="seats-left ${cls}">${label}</span>`;
    if (left === 0) return `<div class="show-row sold">${inner}</div>`;
    const href = `bookings.html?book=${movie.movieId}&date=${encodeURIComponent(day)}&time=${encodeURIComponent(slot.time)}`;
    return `<a class="show-row" href="${href}" title="Book ${escapeHtml(slot.time)}">${inner}</a>`;
  }

  function render() {
    const day = $('dayPicker').value || todayISO();
    $('movieGrid').innerHTML = state.movies.map((m) => `
      <div class="col-12 col-sm-6 col-lg-4 col-xl-3">
        <article class="movie-card">
          <div class="poster-wrap">${Box.posterHtml(m)}</div>
          <div class="movie-body">
            <h2 class="movie-title">${escapeHtml(m.title)}</h2>
            <p class="movie-meta">${[m.genre, m.language, m.durationMinutes + ' min'].filter(Boolean).map(escapeHtml).join(' | ')}</p>
            <div class="movie-price">${money(m.ticketPrice)} <small>per seat</small></div>
            <div class="shows" aria-label="Show timings on ${escapeHtml(fmtDate(day))}">
              ${m.availability.map((s) => showRow(m, s, day)).join('')}
            </div>
            <div class="movie-actions">
              <a class="btn btn-curtain" href="bookings.html?book=${m.movieId}&date=${encodeURIComponent(day)}">Book tickets</a>
              <button type="button" class="btn btn-icon" data-action="edit" data-id="${m.movieId}" title="Edit movie" aria-label="Edit ${escapeHtml(m.title)}"><i class="bi bi-pencil"></i></button>
              <button type="button" class="btn btn-icon danger" data-action="delete" data-id="${m.movieId}" title="Delete movie" aria-label="Delete ${escapeHtml(m.title)}"><i class="bi bi-trash3"></i></button>
            </div>
          </div>
        </article>
      </div>`).join('');
    $('movieEmpty').classList.toggle('d-none', state.movies.length > 0);
  }

  async function load() {
    $('pageAlert').classList.add('d-none');
    try {
      state.movies = await api('/movies?date=' + encodeURIComponent($('dayPicker').value || todayISO()));
      render();
    } catch (e) {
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
    $('timesError').classList.add('d-none');
  }

  function renderChips() {
    $('timeChips').innerHTML = state.times.map((t, i) =>
      `<span class="time-chip">${escapeHtml(t)}<button type="button" data-remove="${i}" aria-label="Remove ${escapeHtml(t)}">&times;</button></span>`).join('')
      || '<span class="hint">No show times added yet.</span>';
  }

  function renderPoster() {
    const title = $('f-title').value.trim() || 'Movie title';
    $('posterPreview').innerHTML = Box.posterHtml({
      title, genre: $('f-genre').value.trim(), language: $('f-language').value.trim(), posterUrl: state.poster
    });
  }

  function openForm(movie) {
    clearErrors();
    $('movieForm').reset();
    $('f-movieId').value = movie ? movie.movieId : '';
    $('movieModalTitle').textContent = movie ? `Edit ${movie.title}` : 'Add movie';
    $('btnSave').textContent = movie ? 'Save changes' : 'Save movie';
    state.times = movie ? [...movie.showTimes] : [];
    state.poster = movie && movie.posterUrl ? movie.posterUrl : '';
    if (movie) {
      $('f-title').value = movie.title;
      $('f-durationMinutes').value = movie.durationMinutes;
      $('f-genre').value = movie.genre || '';
      $('f-language').value = movie.language || '';
      $('f-ticketPrice').value = movie.ticketPrice;
      $('f-totalSeats').value = movie.totalSeats;
    }
    $('f-posterUrl').value = state.poster.startsWith('data:') ? '' : state.poster;
    renderChips();
    renderPoster();
    modal.show();
  }

  function addTime() {
    const t = normTime($('f-timeInput').value);
    if (!t) { $('timesError').textContent = 'Pick a time first.'; $('timesError').classList.remove('d-none'); return; }
    $('timesError').classList.add('d-none');
    if (!state.times.includes(t)) state.times.push(t);
    state.times.sort((a, b) => timeMinutes(a) - timeMinutes(b));
    $('f-timeInput').value = '';
    renderChips();
  }

  function readForm() {
    const num = (id) => ($(id).value === '' ? null : Number($(id).value));
    return {
      title: $('f-title').value.trim(),
      genre: $('f-genre').value.trim(),
      language: $('f-language').value.trim(),
      durationMinutes: num('f-durationMinutes'),
      ticketPrice: num('f-ticketPrice'),
      totalSeats: num('f-totalSeats'),
      showTimes: state.times,
      posterUrl: state.poster
    };
  }

  function validate(d) {
    const e = {};
    if (!d.title) e.title = 'Enter the movie title.';
    if (d.durationMinutes === null || !Number.isInteger(d.durationMinutes) || d.durationMinutes < 1 || d.durationMinutes > 600)
      e.durationMinutes = 'Enter minutes between 1 and 600.';
    if (d.ticketPrice === null || !(d.ticketPrice > 0)) e.ticketPrice = 'Price must be greater than 0.';
    else if (Math.round(d.ticketPrice * 100) / 100 !== d.ticketPrice) e.ticketPrice = 'Use at most 2 decimals.';
    if (d.totalSeats === null || !Number.isInteger(d.totalSeats) || d.totalSeats < 1 || d.totalSeats > 1000)
      e.totalSeats = 'Enter seats between 1 and 1000.';
    return e;
  }

  async function save(ev) {
    ev.preventDefault();
    clearErrors();
    const data = readForm();
    const errors = validate(data);
    if (!data.showTimes.length) {
      $('timesError').textContent = 'Add at least one show time.';
      $('timesError').classList.remove('d-none');
    }
    if (Object.keys(errors).length || !data.showTimes.length) {
      Object.entries(errors).forEach(([f, m]) => setError(f, m));
      return;
    }
    const id = $('f-movieId').value;
    $('btnSave').disabled = true;
    try {
      await api(id ? `/movies/${id}` : '/movies', { method: id ? 'PUT' : 'POST', body: JSON.stringify(data) });
      modal.hide();
      toast(id ? 'Movie updated.' : 'Movie added.');
      await load();
    } catch (e) {
      Object.entries(e.fieldErrors || {}).forEach(([f, m]) => { if (FIELDS.includes(f)) setError(f, m); });
      $('formAlert').textContent = e.message;
      $('formAlert').classList.remove('d-none');
    } finally {
      $('btnSave').disabled = false;
    }
  }

  async function remove(id) {
    const movie = state.movies.find((m) => m.movieId === id);
    if (!movie) return;
    const ok = await Box.confirmDialog({
      title: `Delete "${movie.title}"?`,
      detail: 'The movie is removed from the listing. Bookings already made are kept.',
      okText: 'Delete movie'
    });
    if (!ok) return;
    try {
      await api(`/movies/${id}`, { method: 'DELETE' });
      toast('Movie deleted.');
    } catch (e) {
      toast(e.message, 'error');
    }
    await load();
  }

  // ---------------------------------------------------------- events
  $('btnAddMovie').addEventListener('click', () => openForm(null));
  $('btnEmptyAdd').addEventListener('click', () => openForm(null));
  $('dayPicker').addEventListener('change', load);
  $('movieForm').addEventListener('submit', save);
  $('btnAddTime').addEventListener('click', addTime);
  $('f-timeInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addTime(); } });
  $('timeChips').addEventListener('click', (e) => {
    const b = e.target.closest('[data-remove]');
    if (b) { state.times.splice(Number(b.dataset.remove), 1); renderChips(); }
  });
  $('movieForm').addEventListener('input', (e) => {
    const name = e.target.id.replace('f-', '');
    if (FIELDS.includes(name)) setError(name, '');
    if (['title', 'genre', 'language'].includes(name)) renderPoster();
  });
  $('f-posterUrl').addEventListener('input', () => { state.poster = $('f-posterUrl').value.trim(); renderPoster(); });
  $('f-posterFile').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      state.poster = await Box.imageToDataUrl(file);
      $('f-posterUrl').value = '';
      renderPoster();
    } catch (err) {
      toast(err.message, 'error');
    }
    e.target.value = '';
  });
  $('btnRemovePoster').addEventListener('click', () => { state.poster = ''; $('f-posterUrl').value = ''; renderPoster(); });

  $('movieGrid').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const id = Number(btn.dataset.id);
    if (btn.dataset.action === 'edit') openForm(state.movies.find((m) => m.movieId === id));
    else remove(id);
  });

  load();
})();
