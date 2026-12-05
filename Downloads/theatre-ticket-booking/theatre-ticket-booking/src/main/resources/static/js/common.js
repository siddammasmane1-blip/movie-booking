/* ==========================================================
   Box Office - shared helpers (API, formatting, toasts, nav)
   Works when served by Spring Boot (http://localhost:8080)
   AND when a page is opened straight from the disk (file://).
   ========================================================== */
const Box = (() => {
  'use strict';

  const ROOT = location.protocol === 'file:' ? 'http://localhost:8080' : '';
  const API = ROOT + '/api/v1';
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const $ = (id) => document.getElementById(id);

  const escapeHtml = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));

  const money = (n) => '\u20B9' + Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  function todayISO() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  /** yyyy-MM-dd -> 02 Dec 2026 (string based, no timezone shifts) */
  function fmtDate(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    return m ? `${m[3]} ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : (iso || '');
  }

  /** "19:30" or "7:30 pm" -> canonical "07:30 PM" (or null) */
  function normTime(value) {
    const m = /^(\d{1,2}):(\d{2})\s?(AM|PM)?$/i.exec((value || '').trim());
    if (!m) return null;
    let h = Number(m[1]);
    const min = Number(m[2]);
    const ap = m[3] ? m[3].toUpperCase() : null;
    if (ap) {
      if (h < 1 || h > 12) return null;
      h = h % 12;
      if (ap === 'PM') h += 12;
    }
    if (h > 23 || min > 59) return null;
    const suffix = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${String(h12).padStart(2, '0')}:${String(min).padStart(2, '0')} ${suffix}`;
  }

  function timeMinutes(canonical) {
    const m = /^(\d{2}):(\d{2}) (AM|PM)$/.exec(canonical);
    if (!m) return 0;
    return (Number(m[1]) % 12 + (m[3] === 'PM' ? 12 : 0)) * 60 + Number(m[2]);
  }

  // ---------------------------------------------------------- API
  async function api(path = '', options = {}) {
    let res;
    try {
      res = await fetch(API + path, {
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        ...options
      });
    } catch (e) {
      const err = new Error('Cannot reach the backend API. Start the Spring Boot application and try again.');
      err.network = true;
      err.fieldErrors = {};
      throw err;
    }
    if (res.status === 204) return null;
    let data = null;
    try { data = await res.json(); } catch (e) { /* empty body */ }
    if (!res.ok) {
      const err = new Error((data && data.message) || `Request failed (${res.status})`);
      err.status = res.status;
      err.fieldErrors = (data && data.fieldErrors) || {};
      throw err;
    }
    return data;
  }

  // ---------------------------------------------------------- toasts
  function toast(message, type = 'success') {
    let host = $('toastHost');
    if (!host) {
      host = document.createElement('div');
      host.id = 'toastHost';
      host.className = 'toast-container position-fixed bottom-0 end-0 p-3';
      document.body.appendChild(host);
    }
    const el = document.createElement('div');
    el.className = `toast align-items-center toast-${type}`;
    el.setAttribute('role', type === 'error' ? 'alert' : 'status');
    el.innerHTML = `<div class="d-flex"><div class="toast-body">${escapeHtml(message)}</div>
      <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button></div>`;
    host.appendChild(el);
    el.addEventListener('hidden.bs.toast', () => el.remove());
    new bootstrap.Toast(el, { delay: type === 'error' ? 6000 : 3500 }).show();
  }

  // ---------------------------------------------------------- confirm dialog
  function confirmDialog({ title, detail, okText = 'Delete' }) {
    return new Promise((resolve) => {
      const wrap = document.createElement('div');
      wrap.className = 'modal fade';
      wrap.tabIndex = -1;
      wrap.innerHTML = `
        <div class="modal-dialog modal-dialog-centered"><div class="modal-content confirm"><div class="modal-body p-4">
          <h2 class="ticket-heading mb-2">${escapeHtml(title)}</h2>
          <p class="mb-4">${escapeHtml(detail)}</p>
          <div class="d-flex justify-content-end gap-2">
            <button type="button" class="btn btn-outline-ink" data-role="no">Keep it</button>
            <button type="button" class="btn btn-curtain" data-role="yes">${escapeHtml(okText)}</button>
          </div></div></div></div>`;
      document.body.appendChild(wrap);
      const modal = new bootstrap.Modal(wrap);
      let answer = false;
      wrap.querySelector('[data-role="yes"]').addEventListener('click', () => { answer = true; modal.hide(); });
      wrap.querySelector('[data-role="no"]').addEventListener('click', () => modal.hide());
      wrap.addEventListener('hidden.bs.modal', () => { wrap.remove(); resolve(answer); });
      modal.show();
    });
  }

  // ---------------------------------------------------------- posters
  function hueOf(text) {
    let h = 0;
    for (const ch of String(text)) h = (h * 31 + ch.charCodeAt(0)) % 360;
    return h;
  }

  function generatedPoster(m) {
    return `<div class="poster-gen" style="--h:${hueOf(m.title)}">
      <span class="pg-genre">${escapeHtml(m.genre || 'Feature film')}</span>
      <span class="pg-title">${escapeHtml(m.title)}</span>
      <span class="pg-lang">${escapeHtml(m.language || '')}</span></div>`;
  }

  /** Real poster when one is set, otherwise a generated poster. */
  function posterHtml(m) {
    if (m.posterUrl) {
      return `<img class="poster-img" src="${escapeHtml(m.posterUrl)}" alt="Poster of ${escapeHtml(m.title)}" loading="lazy"
        data-title="${escapeHtml(m.title)}" data-genre="${escapeHtml(m.genre || '')}" data-lang="${escapeHtml(m.language || '')}">`;
    }
    return generatedPoster(m);
  }

  // A broken image link falls back to the generated poster.
  document.addEventListener('error', (e) => {
    const img = e.target;
    if (img && img.tagName === 'IMG' && img.classList.contains('poster-img')) {
      const holder = document.createElement('div');
      holder.innerHTML = generatedPoster({ title: img.dataset.title, genre: img.dataset.genre, language: img.dataset.lang });
      img.replaceWith(holder.firstElementChild);
    }
  }, true);

  // ---------------------------------------------------------- navigation
  function renderNav(active) {
    const links = [
      ['index.html', 'dashboard', 'Dashboard', 'bi-grid-1x2'],
      ['movies.html', 'movies', 'Movies', 'bi-film'],
      ['bookings.html', 'bookings', 'Bookings', 'bi-ticket-perforated'],
      ['reports.html', 'reports', 'Reports', 'bi-bar-chart-line']
    ];
    const host = $('siteHeader');
    if (!host) return;
    host.innerHTML = `
      <nav class="topbar" aria-label="Main">
        <div class="container d-flex align-items-center justify-content-between flex-wrap gap-2">
          <a class="brand" href="index.html"><i class="bi bi-ticket-perforated-fill me-2"></i>Box Office</a>
          <div class="topnav">${links.map(([href, key, label, icon]) =>
            `<a href="${href}" class="${key === active ? 'active' : ''}" ${key === active ? 'aria-current="page"' : ''}>
               <i class="bi ${icon} me-1"></i>${label}</a>`).join('')}</div>
        </div>
      </nav>`;
  }

  /** Reads a poster file, shrinks it, returns a JPEG data URL (stored in the database). */
  function imageToDataUrl(file, maxWidth = 480) {
    return new Promise((resolve, reject) => {
      if (!file.type.startsWith('image/')) { reject(new Error('Choose an image file (JPG, PNG, WebP).')); return; }
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('That image could not be read.')); };
      img.src = url;
    });
  }

  return { API, ROOT, $, api, escapeHtml, money, fmtDate, todayISO, normTime, timeMinutes,
           toast, confirmDialog, posterHtml, renderNav, imageToDataUrl };
})();
