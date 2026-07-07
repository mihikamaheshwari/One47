/* =========================================================
   ONE47 · core.js — shared engine for every page
   ONE master rAF loop (cursor + parallax + dust) for performance.
   Interaction-only loops (magnetic, tilt) spin up briefly then stop.
   ========================================================= */
(() => {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  const pointer = { x: innerWidth / 2, y: innerHeight / 2, nx: 0, ny: 0 };
  addEventListener('pointermove', (e) => {
    pointer.x = e.clientX; pointer.y = e.clientY;
    pointer.nx = (e.clientX / innerWidth - 0.5) * 2;
    pointer.ny = (e.clientY / innerHeight - 0.5) * 2;
  }, { passive: true });

  /* ---------- registry of per-frame tasks (single loop) ---------- */
  const tasks = [];
  let running = false, visible = true;
  const runLoop = () => {
    for (let i = 0; i < tasks.length; i++) tasks[i]();
    if (running && visible) requestAnimationFrame(runLoop);
  };
  const start = () => { if (!running && visible) { running = true; requestAnimationFrame(runLoop); } };
  const addTask = (fn) => { tasks.push(fn); start(); };
  document.addEventListener('visibilitychange', () => {
    visible = !document.hidden;
    if (visible) { running = true; requestAnimationFrame(runLoop); } else running = false;
  });

  /* =========================================================
     CURSOR
     ========================================================= */
  if (!coarse && $('#cursor')) {
    const cursor = $('#cursor'), dotEl = $('.cursor__dot'), ringEl = $('.cursor__ring');
    const dot = { x: pointer.x, y: pointer.y }, ring = { x: pointer.x, y: pointer.y };
    addTask(() => {
      dot.x = lerp(dot.x, pointer.x, 0.35); dot.y = lerp(dot.y, pointer.y, 0.35);
      ring.x = lerp(ring.x, pointer.x, 0.16); ring.y = lerp(ring.y, pointer.y, 0.16);
      dotEl.style.transform = `translate(${dot.x}px,${dot.y}px) translate(-50%,-50%)`;
      ringEl.style.transform = `translate(${ring.x}px,${ring.y}px) translate(-50%,-50%)`;
    });
    addEventListener('pointerdown', () => cursor.classList.add('is-down'));
    addEventListener('pointerup', () => cursor.classList.remove('is-down'));
    const sel = 'a,button,[data-tilt],[data-magnetic],input,select,textarea,.chip,.cell';
    document.addEventListener('pointerover', (e) => { if (e.target.closest(sel)) cursor.classList.add('is-hover'); });
    document.addEventListener('pointerout', (e) => { if (e.target.closest(sel)) cursor.classList.remove('is-hover'); });
  }

  /* =========================================================
     PARALLAX (depth layers + aurora) — folded into master loop
     ========================================================= */
  const depthEls = $$('[data-depth]');
  const auroras = $$('.aurora');
  if (!coarse && !reduce && (depthEls.length || auroras.length)) {
    let px = 0, py = 0;
    addTask(() => {
      px = lerp(px, pointer.nx, 0.06); py = lerp(py, pointer.ny, 0.06);
      for (const el of depthEls) {
        const d = parseFloat(el.dataset.depth) * 100;
        el.style.transform = `translate3d(${-px * d}px,${-py * d}px,0)`;
      }
    });
  }

  /* =========================================================
     DUST — sparse canvas particles, capped dpr, in master loop
     ========================================================= */
  const cv = $('#dust');
  if (cv && !reduce) {
    const ctx = cv.getContext('2d', { alpha: true });
    let w, h, parts = [], dpr = Math.min(devicePixelRatio || 1, 1.5);
    const resize = () => {
      w = cv.width = innerWidth * dpr; h = cv.height = innerHeight * dpr;
      cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px';
      const count = clamp(Math.floor(innerWidth / 34), 14, 46);
      parts = Array.from({ length: count }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        r: (Math.random() * 1.4 + 0.4) * dpr,
        vx: (Math.random() - 0.5) * 0.10 * dpr,
        vy: (Math.random() - 0.5) * 0.10 * dpr,
        a: Math.random() * 0.45 + 0.1, tw: Math.random() * 6.28
      }));
    };
    resize();
    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(resize, 200); });
    addTask(() => {
      ctx.clearRect(0, 0, w, h);
      const drift = pointer.nx * 0.18 * dpr;
      for (const p of parts) {
        p.x += p.vx + drift; p.y += p.vy; p.tw += 0.02;
        if (p.x < 0) p.x = w; else if (p.x > w) p.x = 0;
        if (p.y < 0) p.y = h; else if (p.y > h) p.y = 0;
        ctx.beginPath();
        ctx.fillStyle = `rgba(140,190,255,${p.a * (0.6 + 0.4 * Math.sin(p.tw))})`;
        ctx.arc(p.x, p.y, p.r, 0, 6.283);
        ctx.fill();
      }
    });
  }

  /* =========================================================
     NAV
     ========================================================= */
  const nav = $('#nav');
  if (nav) {
    const rail = $('#scrollProgress'), burger = $('#burger');
    const sections = $$('section[id]'), navLinks = $$('.nav__links a[href^="#"]');
    burger?.addEventListener('click', () => {
      const open = nav.classList.toggle('is-open'); burger.setAttribute('aria-expanded', open);
    });
    $$('.nav__links a').forEach(a => a.addEventListener('click', () => {
      nav.classList.remove('is-open'); burger?.setAttribute('aria-expanded', 'false');
    }));
    let ticking = false;
    const onScroll = () => {
      const y = scrollY;
      nav.classList.toggle('is-scrolled', y > 40);
      if (rail) { const hh = document.documentElement.scrollHeight - innerHeight; rail.style.width = (hh > 0 ? (y / hh) * 100 : 0) + '%'; }
      if (sections.length && navLinks.length) {
        let cur = '';
        for (const s of sections) if (y >= s.offsetTop - innerHeight * 0.4) cur = s.id;
        navLinks.forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === '#' + cur));
      }
      ticking = false;
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
    onScroll();
  }

  /* =========================================================
     REVEAL ON SCROLL (with optional stagger via data-reveal-group)
     ========================================================= */
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) if (en.isIntersecting) {
      const el = en.target;
      const delay = el.dataset.delay ? parseInt(el.dataset.delay) : 0;
      if (delay) setTimeout(() => el.classList.add('in'), delay); else el.classList.add('in');
      io.unobserve(el);
    }
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  const observeReveals = (root = document) => $$('.reveal:not(.in)', root).forEach(el => io.observe(el));
  observeReveals();

  /* auto-stagger children of [data-stagger] */
  $$('[data-stagger]').forEach(group => {
    const step = parseInt(group.dataset.stagger) || 70;
    $$('.reveal', group).forEach((el, i) => { if (!el.dataset.delay) el.dataset.delay = i * step; });
  });

  /* =========================================================
     COUNTERS
     ========================================================= */
  const countUp = (el) => {
    const target = parseFloat(el.dataset.count);
    const suffix = el.dataset.suffix || '';
    const dur = 1500, start = performance.now(), ease = t => 1 - Math.pow(1 - t, 3);
    const dec = (el.dataset.count.indexOf('.') > -1) ? 1 : 0;
    const step = (now) => {
      const t = clamp((now - start) / dur, 0, 1);
      const v = target * ease(t);
      el.textContent = (dec ? v.toFixed(1) : Math.round(v)) + (t === 1 ? suffix : '');
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const cio = new IntersectionObserver((entries) => {
    for (const en of entries) if (en.isIntersecting) { countUp(en.target); cio.unobserve(en.target); }
  }, { threshold: 0.5 });
  $$('[data-count]').forEach(el => reduce ? (el.textContent = el.dataset.count + (el.dataset.suffix || '')) : cio.observe(el));

  /* =========================================================
     MAGNETIC BUTTONS
     ========================================================= */
  if (!coarse && !reduce) $$('[data-magnetic]').forEach(el => {
    let raf = null, tx = 0, ty = 0, cx = 0, cy = 0;
    const render = () => {
      cx = lerp(cx, tx, 0.2); cy = lerp(cy, ty, 0.2);
      el.style.transform = `translate(${cx}px,${cy}px)`;
      if (Math.abs(cx - tx) > 0.1 || Math.abs(cy - ty) > 0.1) raf = requestAnimationFrame(render); else raf = null;
    };
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      tx = (e.clientX - (r.left + r.width / 2)) * 0.32;
      ty = (e.clientY - (r.top + r.height / 2)) * 0.32;
      if (!raf) raf = requestAnimationFrame(render);
    });
    el.addEventListener('pointerleave', () => { tx = 0; ty = 0; if (!raf) raf = requestAnimationFrame(render); });
  });

  /* =========================================================
     3D TILT + moving glass highlight
     ========================================================= */
  if (!coarse && !reduce) $$('[data-tilt]').forEach(el => {
    const max = parseFloat(el.dataset.tilt) || 7;
    let raf = null, trx = 0, tryy = 0, rx = 0, ry = 0;
    const render = () => {
      rx = lerp(rx, trx, 0.14); ry = lerp(ry, tryy, 0.14);
      el.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg)`;
      if (Math.abs(rx - trx) > 0.02 || Math.abs(ry - tryy) > 0.02) raf = requestAnimationFrame(render); else raf = null;
    };
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      tryy = (px - 0.5) * max * 2; trx = -(py - 0.5) * max * 2;
      el.style.setProperty('--mx', px * 100 + '%'); el.style.setProperty('--my', py * 100 + '%');
      if (!raf) raf = requestAnimationFrame(render);
    });
    el.addEventListener('pointerleave', () => { trx = 0; tryy = 0; if (!raf) raf = requestAnimationFrame(render); });
  });

  /* =========================================================
     SMOOTH ANCHORS
     ========================================================= */
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', (e) => {
    const id = a.getAttribute('href'); if (id.length < 2) return;
    const t = $(id); if (!t) return;
    e.preventDefault();
    scrollTo({ top: t.getBoundingClientRect().top + scrollY - 74, behavior: reduce ? 'auto' : 'smooth' });
  }));

  /* =========================================================
     TOAST (shared helper)
     ========================================================= */
  let toastEl = $('#toast'), toastT;
  const toast = (msg) => {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'toast'; toastEl.id = 'toast'; document.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('show'), 4200);
  };

  /* expose small API for page scripts */
  window.ONE47 = { reduce, coarse, lerp, clamp, $, $$, pointer, addTask, observeReveals, toast };
})();
