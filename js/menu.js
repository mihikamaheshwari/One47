/* ONE47 · menu.js */
(() => {
  'use strict';
  const { $, $$, toast, observeReveals, reduce, coarse, lerp } = window.ONE47;

  const ITEMS = [
    // Small Plates
    { c: 'Small Plates', n: 'Loaded Nachos', d: 'Cheddar, jalapeño, salsa, sour cream', p: 240, v: true, tag: 'Shareable' },
    { c: 'Small Plates', n: 'Peri Peri Wings', d: 'Six-piece, house peri rub, lime aioli', p: 290, v: false, tag: 'Spicy' },
    { c: 'Small Plates', n: 'Cheese Garlic Bread', d: 'Mozzarella, roasted garlic butter', p: 180, v: true },
    { c: 'Small Plates', n: 'Chilli Paneer', d: 'Crisp tossed paneer, bell pepper, scallion', p: 260, v: true, tag: 'Chef’s pick' },
    // Mains
    { c: 'Mains', n: 'One47 Signature Burger', d: 'Double patty, smoked cheese, house sauce, fries', p: 320, v: false, tag: 'Bestseller' },
    { c: 'Mains', n: 'Truffle Mushroom Pasta', d: 'Penne, cream, parmesan, truffle oil', p: 340, v: true },
    { c: 'Mains', n: 'Butter Chicken Bowl', d: 'Slow-cooked, basmati, house naan', p: 360, v: false },
    { c: 'Mains', n: 'Margherita Pizza', d: '12" wood-fired, basil, San Marzano', p: 300, v: true },
    { c: 'Mains', n: 'Paneer Tikka Wrap', d: 'Charred paneer, mint chutney, slaw', p: 220, v: true },
    // Gaming Combos
    { c: 'Gaming Combos', n: 'Solo Grind', d: '1 main + fries + soft drink', p: 380, v: true, tag: 'Value' },
    { c: 'Gaming Combos', n: 'Duo Drop', d: '2 mains + nachos + 2 cold brews', p: 690, v: false, tag: 'For two' },
    { c: 'Gaming Combos', n: 'Squad Feast', d: '4 mains + 2 sides + pitcher', p: 1290, v: false, tag: 'For four' },
    // Beverages
    { c: 'Beverages', n: 'Cold Brew Tower', d: 'Slow-steeped, over ice, 1L', p: 260, v: true },
    { c: 'Beverages', n: 'Blue Lagoon Cooler', d: 'Citrus, mint, soda, blue curaçao syrup', p: 190, v: true, tag: 'Signature' },
    { c: 'Beverages', n: 'Classic Cappuccino', d: 'Double shot, velvet milk', p: 140, v: true },
    { c: 'Beverages', n: 'Fresh Lime Soda', d: 'Sweet, salt or mixed', p: 90, v: true },
    // Desserts
    { c: 'Desserts', n: 'Molten Lava Cake', d: 'Warm chocolate, vanilla scoop', p: 210, v: true, tag: 'Warm' },
    { c: 'Desserts', n: 'Biscoff Cheesecake', d: 'Baked, caramel crumb', p: 230, v: true },
    { c: 'Desserts', n: 'Brownie Sundae', d: 'Fudge brownie, ice cream, nuts', p: 200, v: true },
  ];

  const cats = ['All', ...[...new Set(ITEMS.map(i => i.c))]];
  const filterEl = $('#menufilter');
  filterEl.innerHTML = cats.map((c, i) => `<button data-cat="${c}" class="${i === 0 ? 'is-active' : ''}">${c}</button>`).join('');

  const plus = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>`;
  const grid = $('#menugrid');
  const render = (cat) => {
    const list = cat === 'All' ? ITEMS : ITEMS.filter(i => i.c === cat);
    grid.innerHTML = list.map((it, idx) => `
      <article class="mitem glass reveal" data-tilt="5" data-delay="${idx * 45}">
        <div class="mitem__l">
          <div class="mitem__name"><span class="${it.v ? 'veg' : 'nonveg'}"></span>${it.n}</div>
          <p class="mitem__desc">${it.d}</p>
          ${it.tag ? `<span class="mitem__tag">${it.tag}</span>` : ''}
        </div>
        <div class="mitem__r">
          <div class="mitem__price"><span class="c">₹</span>${it.p}</div>
          <button class="mitem__add" data-add="${it.p}" data-name="${it.n}" aria-label="Add ${it.n}">${plus}</button>
        </div>
      </article>`).join('');
    observeReveals(grid);
    wireTilt();
    wireAdd();
  };

  /* filter */
  filterEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cat]'); if (!b) return;
    $$('#menufilter button').forEach(x => x.classList.remove('is-active'));
    b.classList.add('is-active');
    render(b.dataset.cat);
  });

  /* cart — persisted so it carries into the booking page */
  const K_CART = 'one47_cart';
  const loadCart = () => { try { return JSON.parse(localStorage.getItem(K_CART) || '[]'); } catch { return []; } };
  const saveCart = (c) => localStorage.setItem(K_CART, JSON.stringify(c));
  const dock = $('#cartdock'), cEl = $('#cartCount'), tEl = $('#cartTotal');
  const refreshDock = () => {
    const cart = loadCart();
    cEl.textContent = cart.length;
    tEl.textContent = '₹' + cart.reduce((s, i) => s + (+i.price || 0), 0).toLocaleString();
    dock.classList.toggle('show', cart.length > 0);
  };
  const wireAdd = () => $$('[data-add]', grid).forEach(btn => btn.addEventListener('click', () => {
    const cart = loadCart();
    cart.push({ name: btn.dataset.name, price: parseInt(btn.dataset.add) });
    saveCart(cart); refreshDock();
    btn.style.transform = 'scale(.85)'; setTimeout(() => btn.style.transform = '', 160);
    toast(`${btn.dataset.name} added — it’ll carry into your booking`);
  }));
  refreshDock();

  /* tilt for injected cards */
  const wireTilt = () => { if (reduce || coarse) return;
    $$('[data-tilt]', grid).forEach(el => {
      const max = parseFloat(el.dataset.tilt) || 5; let raf = null, trx = 0, tryy = 0, rx = 0, ry = 0;
      const render2 = () => { rx = lerp(rx, trx, .14); ry = lerp(ry, tryy, .14);
        el.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg)`;
        if (Math.abs(rx - trx) > .02 || Math.abs(ry - tryy) > .02) raf = requestAnimationFrame(render2); else raf = null; };
      el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        tryy = (px - .5) * max * 2; trx = -(py - .5) * max * 2;
        el.style.setProperty('--mx', px * 100 + '%'); el.style.setProperty('--my', py * 100 + '%');
        if (!raf) raf = requestAnimationFrame(render2); });
      el.addEventListener('pointerleave', () => { trx = 0; tryy = 0; if (!raf) raf = requestAnimationFrame(render2); });
    });
  };

  render('All');
})();
