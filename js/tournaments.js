/* ONE47 · tournaments.js */
(() => {
  'use strict';
  const { $, observeReveals } = window.ONE47;

  /* leaderboard data */
  const players = [
    { n: 'Vikram Nair', g: 'Snooker', w: 24, p: 1480 },
    { n: 'Arjun Khanna', g: 'Snooker', w: 22, p: 1395 },
    { n: 'Tanvir Gill', g: 'Pool', w: 19, p: 1260 },
    { n: 'Rohan Mehta', g: 'Snooker', w: 18, p: 1185 },
    { n: 'Kabir Rao', g: 'PS5 · FIFA', w: 20, p: 1120 },
    { n: 'Dev Bose', g: 'Pool', w: 15, p: 980 },
    { n: 'Sanya Iyer', g: 'PS5 · Tekken', w: 14, p: 910 },
    { n: 'Meera Shah', g: 'Mixed', w: 12, p: 760 },
  ];
  const initials = n => n.split(' ').map(x => x[0]).join('').slice(0, 2).toUpperCase();
  const lb = $('#lbBody');
  if (lb) lb.innerHTML = players.map((p, i) => `
    <tr>
      <td class="lb__rank ${i < 3 ? 'top' : ''}">${String(i + 1).padStart(2, '0')}</td>
      <td><div class="lb__name"><span class="lb__ava">${initials(p.n)}</span>${p.n}</div></td>
      <td><span class="tag--pill">${p.g}</span></td>
      <td style="text-align:right;color:#cbd5e1">${p.w}</td>
      <td class="lb__pts">${p.p.toLocaleString()}</td>
    </tr>`).join('');

  /* tournament cards */
  const T = [
    { name: 'Winter Snooker Masters', game: 'Snooker', status: 'live', players: 8, cap: 8, date: 'In progress · Semi-finals', prize: '₹25,000', fill: 100 },
    { name: 'Friday Night 8-Ball', game: 'American Pool', status: 'soon', players: 22, cap: 32, date: 'Fri · 8:00 PM', prize: '₹12,000', fill: 69 },
    { name: 'PS5 FIFA Cup', game: 'PS5 · Esports', status: 'soon', players: 14, cap: 16, date: 'Sat · 6:00 PM', prize: '₹15,000', fill: 88 },
    { name: 'Tekken Throwdown', game: 'PS5 · Fighting', status: 'soon', players: 9, cap: 16, date: 'Sun · 4:00 PM', prize: '₹10,000', fill: 56 },
    { name: 'Mixed Masters League', game: 'Multi-format', status: 'soon', players: 31, cap: 48, date: 'Next week', prize: '₹18,000', fill: 65 },
    { name: 'Autumn Pool Knockout', game: 'American Pool', status: 'done', players: 32, cap: 32, date: 'Won by T. Gill', prize: '₹12,000', fill: 100 },
  ];
  const cal = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/></svg>`;
  const ppl = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M23 21v-2a4 4 0 0 0-3-3.87M16 3.13A4 4 0 0 1 16 11"/></svg>`;
  const trophy = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M8 21h8M12 17v4M7 4h10v4a5 5 0 0 1-10 0V4z"/></svg>`;
  const label = { live: 'LIVE', soon: 'REGISTERING', done: 'COMPLETED' };
  const grid = $('#tgrid');
  if (grid) grid.innerHTML = T.map(t => `
    <article class="tcard glass reveal" data-tilt="6">
      <div class="tcard__top">
        <span class="tcard__badge ${t.status}">${label[t.status]}</span>
        <span class="tag--pill">${t.game}</span>
      </div>
      <h3>${t.name}</h3>
      <div class="tcard__meta">
        <div>${cal}<span>${t.date}</span></div>
        <div>${trophy}<span>Prize pool ${t.prize}</span></div>
        <div>${ppl}<span>${t.players}/${t.cap} players</span></div>
        <div class="tcard__bar"><i style="width:${t.fill}%"></i></div>
      </div>
      <a class="btn ${t.status === 'done' ? 'btn--line' : 'btn--primary'} btn--full" href="${t.status === 'done' ? '#' : 'booking.html'}" data-magnetic style="margin-top:6px">
        <span>${t.status === 'live' ? 'Watch live' : t.status === 'done' ? 'View results' : 'Register now'}</span></a>
    </article>`).join('');

  observeReveals(grid);

  /* re-apply tilt/magnetic to freshly injected nodes */
  const reduce = window.ONE47.reduce, coarse = window.ONE47.coarse;
  if (!reduce && !coarse) {
    const { lerp } = window.ONE47;
    document.querySelectorAll('#tgrid [data-tilt]').forEach(el => {
      const max = parseFloat(el.dataset.tilt) || 6; let raf = null, trx = 0, tryy = 0, rx = 0, ry = 0;
      const render = () => { rx = lerp(rx, trx, 0.14); ry = lerp(ry, tryy, 0.14);
        el.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg)`;
        if (Math.abs(rx - trx) > 0.02 || Math.abs(ry - tryy) > 0.02) raf = requestAnimationFrame(render); else raf = null; };
      el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        tryy = (px - .5) * max * 2; trx = -(py - .5) * max * 2;
        el.style.setProperty('--mx', px * 100 + '%'); el.style.setProperty('--my', py * 100 + '%');
        if (!raf) raf = requestAnimationFrame(render); });
      el.addEventListener('pointerleave', () => { trx = 0; tryy = 0; if (!raf) raf = requestAnimationFrame(render); });
    });
  }

  /* live score flicker (dummy realtime feel) */
  const scoreA = $('#scoreA'), scoreB = $('#scoreB'), brA = $('#brA'), brB = $('#brB');
  let a = 4, b = 3;
  setInterval(() => {
    if (Math.random() > 0.6) {
      if (Math.random() > 0.5 && a < 5) a++; else if (b < 5) b++;
      if (a === 5 || b === 5) { a = Math.floor(Math.random() * 3) + 2; b = Math.floor(Math.random() * 3) + 2; }
      [scoreA, brA].forEach(e => e && (e.textContent = a));
      [scoreB, brB].forEach(e => e && (e.textContent = b));
      [scoreA, brA].forEach(e => { if (e) { e.style.color = '#22D3EE'; setTimeout(() => e.style.color = '', 500); } });
    }
  }, 3200);
})();
