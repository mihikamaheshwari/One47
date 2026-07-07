/* =========================================================
   ONE47 · main.js — HOMEPAGE specifics (core.js loaded first)
   ========================================================= */
(() => {
  'use strict';
  const { reduce, $, $$, clamp, addTask, toast } = window.ONE47;

  /* hero title words */
  const heroTitle = $('.hero__title');
  setTimeout(() => heroTitle?.classList.add('in'), 250);

  /* hero scroll "camera push" — folded into master loop, gated to hero range */
  const stage = $('[data-parallax-scene]');
  if (stage && !reduce) {
    addTask(() => {
      const y = scrollY;
      if (y < innerHeight * 1.25) {
        const p = y / innerHeight;
        stage.style.transform = `translateY(${p * 60}px) scale(${1 - p * 0.04})`;
        stage.style.opacity = String(clamp(1 - p * 0.9, 0, 1));
      }
    });
  }

  /* journey fill + stagger */
  const jTrack = $('#journeyTrack'), jFill = $('#journeyFill');
  if (jTrack && jFill) {
    const jio = new IntersectionObserver((entries) => {
      for (const en of entries) if (en.isIntersecting) {
        jFill.style.width = '100%'; jio.unobserve(en.target);
        $$('.jstep', jTrack).forEach((s, i) => setTimeout(() => s.classList.add('in'), i * 120));
      }
    }, { threshold: 0.35 });
    jio.observe(jTrack);
  }

  /* live board clock */
  const clock = $('#boardClock');
  const tick = () => { if (clock) { const d = new Date(); clock.textContent = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); } };
  tick(); setInterval(tick, 20000);

  /* membership billing toggle */
  const opts = $$('.billing__opt'), pill = $('#billingPill');
  const movePill = (btn) => { if (pill) { pill.style.width = btn.offsetWidth + 'px'; pill.style.transform = `translateX(${btn.offsetLeft - 5}px)`; } };
  const setBilling = (mode) => {
    $$('[data-monthly]').forEach(b => b.textContent = mode === 'yearly' ? b.dataset.yearly : b.dataset.monthly);
    $$('[data-per]').forEach(p => p.textContent = mode === 'yearly' ? '/yr' : '/mo');
    opts.forEach(o => { const on = o.dataset.billing === mode; o.classList.toggle('is-active', on); o.setAttribute('aria-selected', on); });
  };
  opts.forEach(o => o.addEventListener('click', () => { setBilling(o.dataset.billing); movePill(o); }));
  if (opts[0]) requestAnimationFrame(() => movePill(opts[0]));
  addEventListener('resize', () => { const a = $('.billing__opt.is-active'); if (a) movePill(a); });

})();
