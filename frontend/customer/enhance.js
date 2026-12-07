/* Senior Master Carwash - premium interaction layer. Purely additive: it never touches booking logic.
   Each feature is wrapped so one failure cannot stop the others. */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const root = document.documentElement;
  const safe = (fn) => { try { fn(); } catch (e) { console.warn('enhance:', e); } };

  /* Loader (a CSS fallback hides it after 3s even if this never runs) */
  function loader() {
    const el = $('.page-loader'); if (!el) return;
    const hide = () => el.classList.add('done');
    setTimeout(hide, reduce ? 0 : 600);
    window.addEventListener('pageshow', hide);
  }

  /* Scroll: progress bar, header state, back-to-top, active nav, hero parallax (one rAF-throttled handler) */
  function scrollFx() {
    const bar = $('.scroll-progress'), top = $('.to-top'), head = $('.site-header'), hero = $('.hero-video'), hc = $('.hero-content');
    const links = $$('.nav-menu a[href^="#"]:not(.btn)').map((a) => [a, $(a.getAttribute('href'))]).filter((x) => x[1]);
    let ticking = false;
    function update() {
      ticking = false;
      const y = window.scrollY, max = root.scrollHeight - innerHeight;
      if (bar) bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(y / max, 1) : 0) + ')';
      if (top) top.classList.toggle('show', y > 700);
      if (head) head.classList.toggle('scrolled', y > 40);
      if (!reduce && hero && y < innerHeight * 1.2) {
        hero.style.transform = 'translate3d(0,' + (y * 0.08).toFixed(1) + 'px,0)';
        if (hc) hc.style.translate = '0 ' + (y * 0.15).toFixed(1) + 'px';
      }
      let cur = null; const line = innerHeight * 0.4;
      links.forEach(([a, s]) => { const r = s.getBoundingClientRect(); if (r.top <= line && r.bottom > line) cur = a; });
      links.forEach(([a]) => { if (a === cur) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    }
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    addEventListener('resize', update); update();
  }

  /* Text reveal: split headline into words */
  function textReveal() {
    if (reduce) return;
    const h = $('.hero h1'); if (!h) return;
    const words = h.textContent.trim().split(/\s+/); h.textContent = '';
    words.forEach((w, i) => {
      const o = document.createElement('span'); o.className = 'word';
      const n = document.createElement('span'); n.textContent = w; n.style.setProperty('--i', i);
      o.appendChild(n); h.appendChild(o); h.appendChild(document.createTextNode(' '));
    });
  }

  /* Scroll reveal with stagger inside grids */
  function reveal() {
    const items = [];
    $$('.section > .container > :is(h2,p.note,.narrow > *), #about .narrow > *, .eyebrow').forEach((el) => items.push([el, 0]));
    $$('.grid, .stats, .faq, .booking-layout').forEach((g) => $$(':scope > *', g).forEach((el, i) => items.push([el, Math.min(i, 5)])));
    $$('.dash').forEach((el) => items.push([el, 0]));
    if (reduce || !('IntersectionObserver' in window)) { $$('h2').forEach((h) => h.classList.add('in')); return; }
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    items.forEach(([el, d]) => {
      el.classList.add('reveal');
      el.style.setProperty('--d', d); io.observe(el);
    });
  }

  /* Animated counters */
  function counters() {
    const els = $$('[data-count]'); if (!els.length) return;
    const run = (el) => {
      const src = el.dataset.countFrom && $('#' + el.dataset.countFrom);
      const to = Number(src ? src.textContent : el.dataset.count) || 0;
      if (reduce) { el.textContent = to; return; }
      const t0 = performance.now(), dur = 1400;
      (function step(t) { const p = Math.min((t - t0) / dur, 1); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); })(t0);
    };
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { run(e.target); io.unobserve(e.target); } }), { threshold: 0.6 });
    els.forEach((el) => io.observe(el));
  }

  /* FAQ: smooth open/close on native <details> */
  function faq() {
    $$('.faq details').forEach((d) => {
      const s = $('summary', d), body = $('.faq-body', d); let anim;
      s.addEventListener('click', (e) => {
        if (reduce) return; e.preventDefault();
        if (anim) anim.cancel();
        if (!d.open) {
          d.open = true;
          anim = body.animate({ height: ['0px', body.scrollHeight + 'px'] }, { duration: 350, easing: 'cubic-bezier(.22,1,.36,1)' });
          anim.onfinish = () => { anim = null; };
        } else {
          anim = body.animate({ height: [body.offsetHeight + 'px', '0px'] }, { duration: 280, easing: 'ease-in' });
          anim.onfinish = () => { d.open = false; anim = null; };
        }
      });
    });
  }

  /* Ripple on every button */
  function ripple() {
    document.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('.btn'); if (!b || b.disabled || reduce) return;
      const r = b.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2, s = document.createElement('span');
      s.className = 'ripple'; s.style.cssText = 'width:' + d + 'px;height:' + d + 'px;left:' + (e.clientX - r.left - d / 2) + 'px;top:' + (e.clientY - r.top - d / 2) + 'px';
      b.appendChild(s); setTimeout(() => s.remove(), 650);
    });
  }

  /* Fine-pointer effects: spotlight, tilt, magnetic, custom cursor */
  function pointerFx() {
    if (!fine || reduce) return;
    root.classList.add('has-cursor');
    const dot = Object.assign(document.createElement('div'), { className: 'cursor-dot' });
    const ring = Object.assign(document.createElement('div'), { className: 'cursor-ring' });
    const glow = Object.assign(document.createElement('div'), { className: 'cursor-glow' });
    document.body.append(glow, ring, dot);
    let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y;
    (function loop() { rx += (x - rx) * 0.2; ry += (y - ry) * 0.2; ring.style.transform = 'translate3d(' + rx + 'px,' + ry + 'px,0)'; glow.style.transform = 'translate3d(' + rx + 'px,' + ry + 'px,0)'; requestAnimationFrame(loop); })();
    const hot = 'a,button,summary,select,.slot,[role="tab"],label[for]';
    document.addEventListener('pointermove', (e) => {
      x = e.clientX; y = e.clientY; dot.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
      const t = e.target;
      ring.classList.toggle('hot', !!(t.closest && t.closest(hot)));
      ring.classList.toggle('hide', !!(t.closest && t.closest('input,textarea')));
      const c = t.closest && t.closest('.card,.table-wrap,.summary');
      if (c) { const r = c.getBoundingClientRect(); c.style.setProperty('--sx', (x - r.left) + 'px'); c.style.setProperty('--sy', (y - r.top) + 'px'); }
    }, { passive: true });
    document.documentElement.addEventListener('mouseleave', () => ring.classList.add('hide'));
    document.documentElement.addEventListener('mouseenter', () => ring.classList.remove('hide'));

    /* 3D tilt on package and benefit cards */
    $$('#packages .card, #why .card').forEach((c) => {
      c.addEventListener('pointermove', (e) => {
        const r = c.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
        c.style.transform = 'perspective(900px) rotateX(' + (-py * 6).toFixed(2) + 'deg) rotateY(' + (px * 6).toFixed(2) + 'deg) translateY(-3px)';
      });
      c.addEventListener('pointerleave', () => { c.style.transform = ''; });
    });

    /* Magnetic buttons */
    $$('.btn').forEach((b) => {
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        b.style.setProperty('--mx', ((e.clientX - r.left - r.width / 2) * 0.18).toFixed(1) + 'px');
        b.style.setProperty('--my', ((e.clientY - r.top - r.height / 2) * 0.25).toFixed(1) + 'px');
      });
      b.addEventListener('pointerleave', () => { b.style.removeProperty('--mx'); b.style.removeProperty('--my'); });
    });
  }

  /* Form feedback: green/red field state while typing (messages remain handled by script.js) */
  function formFeedback() {
    const form = $('#booking-form'); if (!form) return;
    const touched = new Set(), fields = $$('input[required],select[required]', form);
    const ok = (el) => el.id === 'contactNumber' ? /^(09|\+?639)\d{9}$/.test(el.value.replace(/[\s-]/g, '')) : el.value.trim() !== '';
    const paint = () => fields.forEach((el) => {
      const t = touched.has(el) && !el.disabled;
      el.classList.toggle('is-valid', t && ok(el)); el.classList.toggle('is-invalid', t && !ok(el));
    });
    ['blur', 'change', 'input'].forEach((ev) => form.addEventListener(ev, (e) => { if (fields.includes(e.target) && (ev !== 'input' || touched.has(e.target))) { if (ev !== 'input') touched.add(e.target); } paint(); }, true));
    form.addEventListener('reset', () => { touched.clear(); setTimeout(paint, 0); });
  }

  /* Save-Data: do not autoplay the 3.6 MB hero video */
  function saveData() {
    const c = navigator.connection, v = $('#hero-video');
    if (c && c.saveData && v) { v.removeAttribute('autoplay'); v.pause(); }
  }

  [loader, textReveal, scrollFx, reveal, counters, faq, ripple, pointerFx, formFeedback, saveData].forEach(safe);
})();
