/* rollen 사례: 01 표시선 차례로, 02 펼침면 → 설명 상자, 03 걷힘 비교(끌기·키보드), 04 화면 고정(휴대폰 속 긴 상세가 흐르다 세 곳에서 멈춤), 마무리 사진 */
(() => {
  'use strict';
  const page = document.querySelector('.rln-page');
  if (!page) return;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const ease = p => p * p * (3 - 2 * p);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let vh = innerHeight, frame = 0, observer;
  const visible = el => !!(el && el.offsetParent);
  // 장면이 화면 아래로 들어올 때 0, 가운데에 오면 1(G5)
  const progress = el => { const r = el.getBoundingClientRect(); return clamp((vh - r.top) / (vh * 0.5 + r.height * 0.5)); };

  /* ---------- 01 워드마크 ---------- */
  const wms = $$('[data-rln-wm]', page);
  /* ---------- 02 펼침면 → 상자 ---------- */
  const s2 = $('.rln-s2', page);
  const grpThr = { seal: [0.18, 0.5, 0.7], box: [0.18, 0.55] };
  /* ---------- 03 걷힘 비교 ---------- */
  const comps = $$('.rln-cmp', page).map(el => {
    const host = el.closest('.rln-stage, .rln-flow');
    return { el, host, handle: $('.rln-handle', el), afters: $$('.rln-after', host), manual: false, b: -1 };
  });
  function setB(c, v) {
    v = clamp(v, 0, 100);
    if (Math.abs(v - c.b) < 0.05) return;
    c.b = v;
    c.el.style.setProperty('--rln-b', v.toFixed(2));
    c.handle.setAttribute('aria-valuenow', String(Math.round(v)));
    c.handle.setAttribute('aria-valuetext', `완성 구간 ${Math.round(v)}%까지 보임`);
    const done = v >= 99.5;
    c.el.classList.toggle('is-done', done);
    c.host.classList.toggle('is-done', done);
    c.afters.forEach(a => a.classList.toggle('is-on', v >= parseFloat(a.dataset.after) - 0.5));
  }
  comps.forEach(c => {
    let drag = false;
    const fromY = y => { const r = c.el.getBoundingClientRect(); return (y - r.top) / r.height * 100; };
    c.handle.addEventListener('pointerdown', e => { drag = true; c.manual = true; c.handle.setPointerCapture(e.pointerId); e.preventDefault(); });
    c.handle.addEventListener('pointermove', e => { if (drag) setB(c, fromY(e.clientY)); });
    const end = () => { drag = false; };
    c.handle.addEventListener('pointerup', end); c.handle.addEventListener('pointercancel', end);
    c.handle.addEventListener('keydown', e => {
      const step = e.shiftKey ? 20 : 5, k = e.key;
      let v = null;
      if (k === 'ArrowDown' || k === 'ArrowRight') v = c.b + step;
      if (k === 'ArrowUp' || k === 'ArrowLeft') v = c.b - step;
      if (k === 'Home') v = 0;
      if (k === 'End') v = 100;
      if (v !== null) { c.manual = true; setB(c, v); e.preventDefault(); }
    });
  });

  /* ---------- 04 화면 고정 ---------- */
  const pin = $('.rln-live', page);
  const P = pin && {
    stage: $('.rln-pinStage', pin), scr: $('[data-rln-scr]', pin), long: $('.rln-long', pin), box: $('[data-rln-mapbox]', pin),
    stops: pin.dataset.stops.split(',').map(Number), longH: +pin.dataset.long, end: +pin.dataset.end,
    ks: $$('.rln-k', pin), feat: $('.rln-feat', pin), cur: -1, k: -1
  };
  // 진행도 구간: 흐름 0→멈춤1 / 멈춤1 / 흐름 / 멈춤2 / 흐름 / 멈춤3
  const SEG = [[0, .1, 'f', 0, 1], [.1, .32, 'h', 1], [.32, .44, 'f', 1, 2], [.44, .66, 'h', 2], [.66, .74, 'f', 2, 3], [.74, 1.01, 'h', 3]];
  function pinState(p) {
    const at = [0, ...P.stops];
    for (const s of SEG) {
      if (p < s[1]) {
        if (s[2] === 'h') return { pos: at[s[3]], k: s[3] };
        const t = ease(clamp((p - s[0]) / (s[1] - s[0])));
        return { pos: at[s[3]] + (at[s[4]] - at[s[3]]) * t, k: 0 };
      }
    }
    return { pos: at[3], k: 3 };
  }
  function measureNav() {
    const bar = document.querySelector('.p-navSticky .p-navBar');
    page.style.setProperty('--rln-navh', `${bar ? Math.round(bar.getBoundingClientRect().height) : 0}px`);
  }

  /* ---------- 마무리 ---------- */
  const closePic = $('.rln-closePic', page);

  function tick() {
    frame = 0;
    if (document.hidden) return;
    wms.forEach(w => {
      if (!visible(w)) return;
      const p = progress(w);
      w.classList.toggle('is-w', p >= 0.15); w.classList.toggle('is-g1', p >= 0.4);
      w.classList.toggle('is-g2', p >= 0.6); w.classList.toggle('is-g3', p >= 0.8);
    });
    if (s2) {
      $$('.rln-stage, .rln-flow', s2).filter(visible).forEach(host => {
        $$('[data-rln-grp]', host).forEach(g => {
          const name = g.dataset.rlnGrp, th = grpThr[name], p = progress(g);
          g.classList.toggle('is-in', p >= th[0]);
          $$(`.rln-st[data-st="${name}"]`, host).forEach(el => el.classList.toggle('is-on', p >= th[+el.dataset.k]));
        });
      });
    }
    // 03: 화면 높이 62% 선을 지나는 자리까지 완성 구간으로 바뀜
    comps.forEach(c => {
      if (!visible(c.el) || c.manual) return;
      const r = c.el.getBoundingClientRect();
      setB(c, (vh * 0.62 - r.top) / r.height * 100);
    });
    if (P && visible(P.stage)) {
      const r = pin.getBoundingClientRect();
      if (r.bottom > -vh && r.top < vh * 2) {
        const top = parseFloat(getComputedStyle(P.stage).top) || 0;
        const run = Math.max(1, pin.offsetHeight - P.stage.offsetHeight);
        const st = pinState(clamp((top - r.top) / run));
        const k = (r.top - top > 2) ? 0 : st.k; // 고정 전에는 상자 없음
        const scale = P.scr.clientWidth / 750;
        if (Math.abs(st.pos - P.cur) > 0.2) {
          P.cur = st.pos;
          P.long.style.transform = `translate3d(0, ${(-st.pos * scale).toFixed(1)}px, 0)`;
          P.box.style.top = `${(st.pos / P.longH * 100).toFixed(3)}%`;
        }
        if (k !== P.k) {
          P.k = k;
          P.ks.forEach(el => el.classList.toggle('is-on', +el.dataset.k === k));
          P.feat.classList.toggle('is-on', k === 1);
        }
      }
    }
    if (closePic) {
      const p = progress(closePic.parentElement);
      closePic.style.transform = `scale(${(1.25 - 0.25 * p).toFixed(4)})`; // 들어올 때 1.25 → 가운데 1, 스크롤에 그대로 붙음
    }
    frame = requestAnimationFrame(tick);
  }

  function applyMode() {
    cancelAnimationFrame(frame); frame = 0;
    if (observer) observer.disconnect();
    page.classList.toggle('rln-motion', !reduce.matches);
    vh = innerHeight; measureNav();
    if (reduce.matches) {
      comps.forEach(c => setB(c, 100));
      if (closePic) closePic.style.removeProperty('transform');
      return;
    }
    comps.forEach(c => { c.manual = false; });
    if (P) { P.cur = -1; P.k = -1; }
    observer = new IntersectionObserver(entries => entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); observer.unobserve(e.target); }
    }), { rootMargin: '0px 0px -12% 0px', threshold: 0 });
    $$('[data-rln-enter]:not(.is-in)', page).forEach(el => observer.observe(el));
    frame = requestAnimationFrame(tick);
  }

  let rz = 0;
  addEventListener('resize', () => { vh = innerHeight; cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { measureNav(); if (P) P.cur = -1; }); }, { passive: true });
  addEventListener('load', measureNav);
  reduce.addEventListener('change', applyMode);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !reduce.matches && !frame) frame = requestAnimationFrame(tick); });
  applyMode();
})();
