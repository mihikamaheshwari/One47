/* ONE47 · admin.js — owner console (client-side demo, localStorage-backed) */
(() => {
  'use strict';
  const { $, $$, toast } = window.ONE47;
  const PIN = '1470';
  const store = (k, v) => v === undefined
    ? JSON.parse(localStorage.getItem('one47_' + k) || 'null')
    : localStorage.setItem('one47_' + k, JSON.stringify(v));

  /* ---------- gate ---------- */
  const gate = $('#gate'), con = $('#console');
  const unlock = () => { gate.style.display = 'none'; con.style.display = 'grid'; boot(); };
  if (sessionStorage.getItem('one47_admin') === '1') unlock();
  const tryPin = () => {
    if ($('#pin').value === PIN) { sessionStorage.setItem('one47_admin', '1'); unlock(); }
    else { toast('Incorrect PIN'); $('#pin').value = ''; $('#pin').focus(); gate.querySelector('.gate__card').animate(
      [{ transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(0)' }], { duration: 260 }); }
  };
  $('#pinBtn').addEventListener('click', tryPin);
  $('#pin').addEventListener('keydown', e => { if (e.key === 'Enter') tryPin(); });
  $('#pin')?.focus();

  /* ---------- nav ---------- */
  const titles = { dashboard: 'Dashboard', bookings: 'Bookings', tables: 'Live Tables', menu: 'Menu Manager', tournaments: 'Tournaments', members: 'Members' };
  const goto = (p) => {
    $$('.anav').forEach(n => n.classList.toggle('is-active', n.dataset.page === p));
    $$('.apage').forEach(s => s.classList.toggle('is-active', s.dataset.page === p));
    $('#pageTitle').textContent = titles[p];
    $('#aside').classList.remove('open');
  };
  $$('.anav').forEach(n => n.addEventListener('click', () => goto(n.dataset.page)));
  document.addEventListener('click', e => { const g = e.target.closest('[data-goto]'); if (g) goto(g.dataset.goto); });
  $('#amenu')?.addEventListener('click', () => $('#aside').classList.toggle('open'));

  /* ---------- clock ---------- */
  const clock = $('#clock');
  const tick = () => { const d = new Date(); clock.textContent = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };

  /* ---------- data ---------- */
  const guests = ['Aarav S.', 'Priya M.', 'Kabir R.', 'Isha T.', 'Rohan V.', 'Neha G.', 'Dev B.', 'Sanya I.', 'Vikram N.', 'Meera S.', 'Arjun K.', 'Tanvir G.'];
  const acts = [['Snooker', 300], ['American Pool', 250], ['PS5 Gaming', 200], ['Indoor Games', 120]];
  const tablesList = ['Snooker · T1', 'Snooker · T2', 'Snooker · T3', 'Pool · A', 'Pool · B', 'PS5 · A', 'PS5 · B', 'PS5 · C', 'PS5 · D', 'Chess', 'Carrom', 'Darts', 'Board Nook'];
  const statuses = [['ok', 'Confirmed'], ['wait', 'Pending'], ['ok', 'Checked-in'], ['off', 'Completed']];
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const pad = n => String(n).padStart(2, '0');

  const boot = () => {
    tick(); setInterval(tick, 20000);

    /* revenue chart */
    const rev = [28, 34, 41, 30, 52, 68, 43];
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const max = Math.max(...rev);
    $('#chart').innerHTML = rev.map((v, i) => `<div class="chart__bar" data-v="₹${v}K" style="height:0" data-h="${(v / max) * 100}"><span>${days[i]}</span></div>`).join('');
    requestAnimationFrame(() => $$('#chart .chart__bar').forEach((b, i) => setTimeout(() => b.style.height = b.dataset.h + '%', i * 80)));

    /* popular activities (animated bars) */
    const pop = [['Snooker', 42], ['PS5 Gaming', 28], ['American Pool', 19], ['Indoor Games', 11]];
    $('#popular').innerHTML = pop.map(([n, p]) => `
      <div style="margin-bottom:16px">
        <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:7px"><span>${n}</span><b style="font-family:var(--font);color:#cbd5e1">${p}%</b></div>
        <div class="tcard__bar"><i style="width:0" data-w="${p}"></i></div>
      </div>`).join('');
    requestAnimationFrame(() => $$('#popular i[data-w]').forEach((el, i) => setTimeout(() => el.style.width = el.dataset.w + '%', 200 + i * 90)));

    /* peak hours */
    const peak = [['11–14', 30], ['14–17', 45], ['17–20', 72], ['20–23', 100], ['23–01', 66]];
    $('#peak').innerHTML = peak.map(([n, p]) => `
      <div style="margin-bottom:14px"><div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:7px"><span>${n}</span><b style="font-family:var(--font);color:#cbd5e1">${p}%</b></div>
      <div class="tcard__bar"><i style="width:0" data-w="${p}"></i></div></div>`).join('');
    requestAnimationFrame(() => $$('#peak i[data-w]').forEach((el, i) => setTimeout(() => el.style.width = el.dataset.w + '%', 300 + i * 90)));

    /* recent bookings (dashboard) */
    const mkRows = (n) => Array.from({ length: n }, (_, i) => {
      const [a, rate] = rnd(acts); const [sc, st] = rnd(statuses);
      return { g: rnd(guests), phone: '+91 9' + Math.floor(100000000 + Math.random() * 899999999), a, table: rnd(tablesList), rate, time: `${pad(11 + (i % 12))}:00`, date: `0${(i % 7) + 1} Jul`, sc, st };
    });
    const recent = mkRows(5);
    $('#recentBk').innerHTML = recent.map(r => `<tr><td>${r.g}</td><td>${r.a}</td><td>${r.time}</td><td><span class="badge ${r.sc}">${r.st}</span></td></tr>`).join('');

    /* full bookings */
    const all = mkRows(14);
    $('#bkCount').textContent = all.length + ' bookings today';
    const renderBk = () => $('#bkBody').innerHTML = all.map((r, i) => `
      <tr data-i="${i}"><td>${r.g}</td><td style="color:var(--muted)">${r.phone}</td><td>${r.a}</td><td>${r.table}</td><td>${r.date} · ${r.time}</td><td>₹${r.rate}</td>
      <td><span class="badge ${r.sc}">${r.st}</span></td>
      <td><button class="iconbtn" data-confirm="${i}" title="Mark confirmed"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6L9 17l-5-5"/></svg></button>
      <button class="iconbtn danger" data-cancel="${i}" title="Cancel"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg></button></td></tr>`).join('');
    renderBk();
    $('#bkBody').addEventListener('click', e => {
      const cf = e.target.closest('[data-confirm]'), cn = e.target.closest('[data-cancel]');
      if (cf) { const i = +cf.dataset.confirm; all[i].sc = 'ok'; all[i].st = 'Confirmed'; renderBk(); toast(`${all[i].g}'s booking confirmed`); }
      if (cn) { const i = +cn.dataset.cancel; all[i].sc = 'off'; all[i].st = 'Cancelled'; renderBk(); toast(`${all[i].g}'s booking cancelled`); }
    });

    /* live tables (toggle) */
    let tstate = store('tables');
    if (!tstate) { tstate = tablesList.map((t, i) => ({ name: t, free: i % 3 !== 1 })); store('tables', tstate); }
    const occ = () => tstate.filter(t => !t.free).length;
    const renderTiles = () => {
      $('#amap').innerHTML = tstate.map((t, i) => `
        <div class="atile ${t.free ? 'is-free' : ''}">
          <div class="atile__row"><span class="atile__name">${t.name}</span><span class="toggle ${t.free ? 'on' : ''}" data-t="${i}"></span></div>
          <div class="atile__meta">${t.free ? 'Available now' : 'Occupied · in play'}</div>
        </div>`).join('');
      $('#occNow').textContent = occ();
    };
    renderTiles();
    $('#amap').addEventListener('click', e => {
      const tg = e.target.closest('[data-t]'); if (!tg) return;
      const i = +tg.dataset.t; tstate[i].free = !tstate[i].free; store('tables', tstate); renderTiles();
      toast(`${tstate[i].name} marked ${tstate[i].free ? 'Available' : 'Occupied'}`);
    });

    /* menu manager */
    let menu = store('menu');
    if (!menu) { menu = [
      { n: 'One47 Signature Burger', c: 'Mains', p: 320, on: true },
      { n: 'Truffle Mushroom Pasta', c: 'Mains', p: 340, on: true },
      { n: 'Loaded Nachos', c: 'Small Plates', p: 240, on: true },
      { n: 'Squad Feast Combo', c: 'Combos', p: 1290, on: true },
      { n: 'Cold Brew Tower', c: 'Beverages', p: 260, on: true },
      { n: 'Molten Lava Cake', c: 'Desserts', p: 210, on: false },
    ]; store('menu', menu); }
    const renderMenu = () => $('#menuBody').innerHTML = menu.map((m, i) => `
      <tr><td>${m.n}</td><td><span class="tag--pill">${m.c}</span></td>
      <td><input class="mini-input" style="width:90px" type="number" value="${m.p}" data-price="${i}"></td>
      <td><span class="toggle ${m.on ? 'on' : ''}" data-avail="${i}"></span></td>
      <td><button class="iconbtn danger" data-del="${i}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg></button></td></tr>`).join('');
    renderMenu();
    $('#menuBody').addEventListener('click', e => {
      const av = e.target.closest('[data-avail]'), dl = e.target.closest('[data-del]');
      if (av) { const i = +av.dataset.avail; menu[i].on = !menu[i].on; store('menu', menu); renderMenu(); toast(`${menu[i].n} ${menu[i].on ? 'available' : 'hidden from menu'}`); }
      if (dl) { const i = +dl.dataset.del; const nm = menu[i].n; menu.splice(i, 1); store('menu', menu); renderMenu(); toast(`${nm} removed`); }
    });
    $('#menuBody').addEventListener('change', e => {
      const pr = e.target.closest('[data-price]'); if (pr) { menu[+pr.dataset.price].p = +pr.value; store('menu', menu); toast('Price updated'); }
    });
    $('#addItem').addEventListener('click', () => {
      const n = prompt('Item name?'); if (!n) return;
      const p = parseInt(prompt('Price (₹)?') || '0') || 0;
      menu.unshift({ n, c: 'New', p, on: true }); store('menu', menu); renderMenu(); toast(`${n} added to menu`);
    });

    /* tournaments manager */
    let tourns = store('tourns');
    if (!tourns) { tourns = [
      { n: 'Winter Snooker Masters', g: 'Snooker', pl: '8/8', prize: '₹25,000', sc: 'ok', st: 'Live' },
      { n: 'Friday Night 8-Ball', g: 'Pool', pl: '22/32', prize: '₹12,000', sc: 'wait', st: 'Registering' },
      { n: 'PS5 FIFA Cup', g: 'PS5', pl: '14/16', prize: '₹15,000', sc: 'wait', st: 'Registering' },
      { n: 'Autumn Pool Knockout', g: 'Pool', pl: '32/32', prize: '₹12,000', sc: 'off', st: 'Completed' },
    ]; store('tourns', tourns); }
    const renderTourn = () => $('#tournBody').innerHTML = tourns.map((t, i) => `
      <tr><td>${t.n}</td><td><span class="tag--pill">${t.g}</span></td><td>${t.pl}</td><td>${t.prize}</td>
      <td><span class="badge ${t.sc}">${t.st}</span></td>
      <td><button class="iconbtn danger" data-tdel="${i}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg></button></td></tr>`).join('');
    renderTourn();
    $('#tournBody').addEventListener('click', e => { const d = e.target.closest('[data-tdel]'); if (d) { const i = +d.dataset.tdel; const nm = tourns[i].n; tourns.splice(i, 1); store('tourns', tourns); renderTourn(); toast(`${nm} deleted`); } });
    $('#addTourn').addEventListener('click', () => {
      const n = prompt('Tournament name?'); if (!n) return;
      const g = prompt('Game (Snooker / Pool / PS5)?') || 'Snooker';
      tourns.unshift({ n, g, pl: '0/16', prize: '₹10,000', sc: 'wait', st: 'Registering' }); store('tourns', tourns); renderTourn(); toast(`${n} created`);
    });

    /* members */
    const tiers = ['Silver', 'Gold', 'Elite'];
    $('#memBody').innerHTML = Array.from({ length: 8 }, (_, i) => {
      const g = rnd(guests), t = rnd(tiers), pts = Math.floor(Math.random() * 4000 + 500);
      return `<tr><td>${g}</td><td><span class="tag--pill">${t}</span></td><td style="color:var(--muted)">${['Jan','Feb','Mar','Apr','May'][i%5]} 2026</td><td>${pts.toLocaleString()}</td><td style="color:var(--muted)">0${(i%9)+1} Aug</td></tr>`;
    }).join('');
  };
})();
