/* ONE47 · booking.js — activity + calendar + slots + live table map
   + café cart handoff + persistent bookings (localStorage, no backend) */
(() => {
  'use strict';
  const { $, $$, toast } = window.ONE47;

  const K_BOOK = 'one47_bookings', K_CART = 'one47_cart';
  const load = (k) => { try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch { return []; } };
  const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));

  const svg = {
    snooker: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/></svg>`,
    pool: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="7" width="18" height="10" rx="2"/><circle cx="8" cy="12" r="1.6"/><circle cx="14" cy="12" r="1.6"/></svg>`,
    ps5: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M6 12h4M8 10v4M15 11h.01M18 13h.01"/><rect x="2" y="6" width="20" height="12" rx="5"/></svg>`,
    indoor: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 9h16M9 4v16"/></svg>`
  };
  const ACT = {
    snooker: { label: 'Snooker', rate: 300, tables: ['Snooker · Table 1', 'Snooker · Table 2', 'Snooker · Table 3'], type: 'Full-size table' },
    pool: { label: 'American Pool', rate: 250, tables: ['Pool · Table A', 'Pool · Table B'], type: '8-ball table' },
    ps5: { label: 'PS5 Gaming', rate: 200, tables: ['PS5 · Station A', 'PS5 · Station B', 'PS5 · Station C', 'PS5 · Station D'], type: '4K · 2 controllers' },
    indoor: { label: 'Indoor Games', rate: 120, tables: ['Chess Corner', 'Carrom Board', 'Darts Lane', 'Board Game Nook'], type: 'Casual seating' }
  };

  const state = { activity: 'snooker', date: null, time: null, table: null, duration: 1, guests: 2 };

  /* deterministic pseudo-random baseline so demo looks alive */
  const hash = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0); };

  /* a table is unavailable if the demo baseline says so OR a real saved booking exists */
  const userBooked = (act, date, time, table) =>
    load(K_BOOK).some(b => b.activityKey === act && b.date === date && b.time === time && b.table === table);
  const tableBooked = (table) => {
    if (!state.date || !state.time) return false;
    if (userBooked(state.activity, state.date, state.time, table)) return true;
    return hash(state.activity + state.date + state.time + table) % 100 < 32;
  };
  /* count free tables for an activity at a given slot (for slot availability) */
  const freeCount = (act, date, time) => ACT[act].tables.filter(t =>
    !(userBooked(act, date, time, t) || hash(act + date + time + t) % 100 < 32)).length;

  /* ---------- activity ---------- */
  const actSel = $('#activitySel');
  actSel.innerHTML = Object.entries(ACT).map(([k, v], i) => `
    <button class="actbtn ${i === 0 ? 'is-active' : ''}" data-act="${k}">
      ${svg[k]}<span>${v.label}</span><small>₹${v.rate}/hr</small>
    </button>`).join('');
  actSel.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    $$('.actbtn').forEach(x => x.classList.remove('is-active')); b.classList.add('is-active');
    state.activity = b.dataset.act; state.table = null;
    buildSlots(); renderTables(); updateSummary();
  });

  /* ---------- calendar ---------- */
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const DOW = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const today = new Date(); today.setHours(0, 0, 0, 0);
  let view = new Date(today.getFullYear(), today.getMonth(), 1);
  const fmt = (d) => { const x = new Date(d.getTime() - d.getTimezoneOffset() * 60000); return x.toISOString().slice(0, 10); };
  const pretty = (s) => new Date(s + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

  const buildCal = () => {
    $('#calMonth').textContent = MONTHS[view.getMonth()] + ' ' + view.getFullYear();
    const first = new Date(view.getFullYear(), view.getMonth(), 1);
    const days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
    let html = DOW.map(d => `<div class="cal__dow">${d}</div>`).join('');
    for (let i = 0; i < first.getDay(); i++) html += `<div class="cal__day empty"></div>`;
    for (let d = 1; d <= days; d++) {
      const dt = new Date(view.getFullYear(), view.getMonth(), d);
      const disabled = dt < today;
      const cls = [disabled ? 'disabled' : '', +dt === +today ? 'today' : '', state.date === fmt(dt) ? 'sel' : ''].join(' ');
      html += `<div class="cal__day ${cls}" data-date="${fmt(dt)}" ${disabled ? '' : 'role="button" tabindex="0"'}>${d}</div>`;
    }
    $('#calGrid').innerHTML = html;
  };
  $('#calPrev').addEventListener('click', () => {
    const min = new Date(today.getFullYear(), today.getMonth(), 1);
    const prev = new Date(view.getFullYear(), view.getMonth() - 1, 1);
    if (prev >= min) { view = prev; buildCal(); }
  });
  $('#calNext').addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() + 1, 1); buildCal(); });
  $('#calGrid').addEventListener('click', (e) => {
    const c = e.target.closest('.cal__day[data-date]:not(.disabled):not(.empty)'); if (!c) return;
    state.date = c.dataset.date; state.table = null; buildCal(); buildSlots(); renderTables(); updateSummary();
  });

  /* ---------- time slots ---------- */
  const SLOTS = ['11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00', '21:00', '22:00', '23:00', '00:00'];
  const to12 = (t) => { let [h, m] = t.split(':').map(Number); const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return `${h}:${String(m).padStart(2, '0')} ${ap}`; };
  const buildSlots = () => {
    $('#slots').innerHTML = SLOTS.map(t => {
      const full = state.date ? freeCount(state.activity, state.date, t) === 0 : false;
      return `<div class="slot ${full ? 'taken' : ''} ${state.time === t ? 'sel' : ''}" ${full ? '' : `data-slot="${t}"`}>${to12(t)}</div>`;
    }).join('');
  };
  $('#slots').addEventListener('click', (e) => {
    const s = e.target.closest('[data-slot]'); if (!s) return;
    state.time = s.dataset.slot; state.table = null; buildSlots(); renderTables(); updateSummary();
  });

  /* ---------- table map ---------- */
  const map = $('#tablemap');
  const renderTables = () => {
    const a = ACT[state.activity];
    map.innerHTML = a.tables.map(t => {
      const booked = tableBooked(t), sel = state.table === t;
      const cls = sel ? 'sel' : booked ? 'booked' : 'free';
      const status = sel ? 'Selected' : booked ? 'Booked' : 'Available';
      return `<div class="cell ${cls}" ${booked ? '' : `data-table="${t}"`}>
        <div><div class="cell__name">${t}</div><div class="cell__type">${a.type}</div></div>
        <div class="cell__status">${status}</div></div>`;
    }).join('');
  };
  map.addEventListener('click', (e) => {
    const c = e.target.closest('[data-table]'); if (!c) return;
    if (!state.date || !state.time) { toast('Pick a date and time first'); return; }
    state.table = c.dataset.table; renderTables(); updateSummary();
  });

  /* ---------- duration + guests ---------- */
  $('#durationSel').addEventListener('click', (e) => {
    const b = e.target.closest('[data-dur]'); if (!b) return;
    $$('#durationSel button').forEach(x => x.classList.remove('on')); b.classList.add('on');
    state.duration = +b.dataset.dur; updateSummary();
  });
  $('#gMinus').addEventListener('click', () => { state.guests = Math.max(1, state.guests - 1); $('#gCount').textContent = state.guests; });
  $('#gPlus').addEventListener('click', () => { state.guests = Math.min(12, state.guests + 1); $('#gCount').textContent = state.guests; });

  /* ---------- café cart (handoff from menu page) ---------- */
  const renderTray = () => {
    const cart = load(K_CART), tray = $('#tray');
    if (!cart.length) { tray.innerHTML = `<div class="tray__empty">No café items yet — <a href="menu.html">browse the menu</a> to pre-order.</div>`; return; }
    tray.innerHTML = `<div class="tray__head"><span>Pre-ordered café</span><span>${cart.length} item${cart.length > 1 ? 's' : ''}</span></div>` +
      cart.map((it, i) => `<div class="trayline"><span class="tn">${it.name}</span>
        <span class="tr"><b>₹${it.price}</b><button class="rm" data-rm="${i}" aria-label="Remove">×</button></span></div>`).join('');
  };
  $('#tray').addEventListener('click', (e) => {
    const r = e.target.closest('[data-rm]'); if (!r) return;
    const cart = load(K_CART); const removed = cart.splice(+r.dataset.rm, 1)[0]; save(K_CART, cart);
    renderTray(); updateSummary(); toast(`${removed.name} removed from tray`);
  });
  const cartTotal = () => load(K_CART).reduce((s, i) => s + (+i.price || 0), 0);

  /* ---------- summary ---------- */
  const setVal = (id, val, empty) => { const el = $(id); el.textContent = val; el.classList.toggle('empty', !!empty); };
  const updateSummary = () => {
    const a = ACT[state.activity];
    setVal('#sActivity', a.label);
    setVal('#sDate', state.date ? pretty(state.date) : '—', !state.date);
    setVal('#sTime', state.time ? to12(state.time) : '—', !state.time);
    setVal('#sTable', state.table || '—', !state.table);
    const tableCost = a.rate * state.duration, cart = cartTotal();
    $('#sRate').textContent = `₹${a.rate} × ${state.duration} hr = ₹${tableCost.toLocaleString()}`;
    $('#totalLabel').textContent = `Total · ${state.duration} hr${cart ? ' + café' : ''}`;
    $('#sTotal').textContent = '₹' + (tableCost + cart).toLocaleString();
  };

  /* ---------- confirm ---------- */
  const ref = () => '147-' + (Date.now().toString(36).slice(-4) + Math.floor(Math.random() * 46656).toString(36)).toUpperCase().slice(0, 6);
  $('#confirmBtn').addEventListener('click', () => {
    const name = $('#custName').value.trim(), phone = $('#custPhone').value.trim();
    if (!state.date) return toast('Please pick a date');
    if (!state.time) return toast('Please choose a time slot');
    if (!state.table) return toast('Please select an available table');
    if (!name) { $('#custName').focus(); return toast('Add your name to confirm'); }
    if (phone.replace(/\D/g, '').length < 10) { $('#custPhone').focus(); return toast('Add a valid WhatsApp number'); }

    const a = ACT[state.activity], cart = load(K_CART);
    const booking = {
      ref: ref(), activityKey: state.activity, activity: a.label, date: state.date, time: state.time,
      table: state.table, duration: state.duration, guests: state.guests, name, phone,
      cart, total: a.rate * state.duration + cartTotal(), createdAt: Date.now()
    };
    const all = load(K_BOOK); all.push(booking); save(K_BOOK, all);
    save(K_CART, []); // café tray consumed into the booking

    const txt = $('#confirmTxt'); txt.textContent = 'Confirming…';
    setTimeout(() => {
      txt.textContent = 'Confirmed ✓';
      toast(`Booked! ${a.label} · ${to12(state.time)} · ${pretty(state.date)} — ref ${booking.ref}. WhatsApp confirmation sent.`);
      state.table = null;
      renderTray(); buildSlots(); renderTables(); updateSummary(); renderMine();
      $('#mybookings').scrollIntoView({ behavior: 'smooth' });
      setTimeout(() => txt.textContent = 'Confirm Booking', 3200);
    }, 850);
  });

  /* ---------- my bookings ---------- */
  const renderMine = () => {
    const all = load(K_BOOK).filter(b => b.date >= fmt(today)).sort((x, y) => (x.date + x.time).localeCompare(y.date + y.time));
    const sec = $('#mybookings'), grid = $('#mbGrid');
    if (!all.length) { sec.classList.add('hidden'); return; }
    sec.classList.remove('hidden');
    $('#mbCount').textContent = all.length + ' reservation' + (all.length > 1 ? 's' : '') + ' saved on this device';
    grid.innerHTML = all.map(b => `
      <article class="mbcard glass" data-tilt="4">
        <span class="mbcard__stamp">CONFIRMED</span>
        <div class="mbcard__top"><span class="mbcard__ref">${b.ref}</span></div>
        <h4>${b.activity}</h4>
        <div class="when">${pretty(b.date)} · ${to12(b.time)}</div>
        <div class="mbcard__rows">
          <div><span>Table</span>${b.table}</div>
          <div><span>Duration</span>${b.duration} hr</div>
          <div><span>Guests</span>${b.guests}</div>
          <div><span>Guest name</span>${b.name}</div>
          ${b.cart && b.cart.length ? `<div><span>Café items</span>${b.cart.length}</div>` : ''}
          <div><span>Total paid</span><b style="color:#fff">₹${b.total.toLocaleString()}</b></div>
        </div>
        <button class="mbcard__cancel" data-cancel="${b.ref}">Cancel reservation</button>
      </article>`).join('');
  };
  $('#mbGrid').addEventListener('click', (e) => {
    const c = e.target.closest('[data-cancel]'); if (!c) return;
    const all = load(K_BOOK).filter(b => b.ref !== c.dataset.cancel); save(K_BOOK, all);
    renderMine(); buildSlots(); renderTables(); updateSummary();
    toast('Reservation cancelled — that slot is open again.');
  });

  /* init */
  renderTray(); buildCal(); buildSlots(); renderTables(); updateSummary(); renderMine();
})();
