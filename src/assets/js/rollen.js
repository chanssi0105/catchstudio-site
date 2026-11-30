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
  // 휴대폰 화면(.rln-scr)은 실제 스크롤 영역: 페이지 스크롤이 위치를 정하고(아래 구간표), 휴대폰 위에서 직접 스크롤하면
  // 그 위치에 맞는 페이지 위치로 함께 옮겨(고정 중일 때) 설명 상자·전체 지도 칸도 같이 바뀜. 끝에 닿으면 휠·터치는 페이지로 넘어감.
  const pin = $('.rln-live', page);
  const P = pin && {
    stage: $('.rln-pinStage', pin), scr: $('[data-rln-scr]', pin), box: $('[data-rln-mapbox]', pin),
    stops: pin.dataset.stops.split(',').map(Number), longH: +pin.dataset.long,
    ks: $$('.rln-k', pin), feat: $('.rln-feat', pin), k: -1, lastY: -1, expect: -1, user: 0, pos: 0
  };
  // 구간(화면 높이 배수): 흐름 0→멈춤1 / 멈춤1 / 흐름 / 멈춤2 / 흐름 / 멈춤3 / 상세 끝까지 흐름 / 끝(고정 풀림). 멈춤은 0.3 화면 높이만 머묾
  const SEGV = [['f', 0, 1, .8], ['h', 1, .3], ['f', 1, 2, 1.7], ['h', 2, .3], ['f', 2, 3, .6], ['h', 3, .3], ['f', 3, 4, 1.6], ['h', 4, .05]];
  const SEG = (() => { const tot = SEGV.reduce((a, s) => a + s[s.length - 1], 0); let acc = 0;
    return SEGV.map(s => { const a = acc / tot; acc += s[s.length - 1]; return { a, b: acc / tot, f: s[0] === 'f', x: s[1], y: s[2] }; }); })();
  const WIN = 260; // 멈춤 자리 ±260px(긴 상세 750폭 기준) 안이면 그 상자를 보임(휴대폰 안에서 직접 스크롤할 때도 같은 규칙)
  const scale = () => P.scr.clientWidth / 750;
  const maxPos = () => Math.max(P.stops[2], (P.scr.scrollHeight - P.scr.clientHeight) / scale());
  const at = () => [0, ...P.stops, maxPos()];
  function pinPos(p) {
    const A = at();
    for (const s of SEG) if (p < s.b) return s.f ? A[s.x] + (A[s.y] - A[s.x]) * ease(clamp((p - s.a) / (s.b - s.a))) : A[s.x];
    return A[4];
  }
  function pinProg(pos) { // 위치 → 진행도(흐름 구간 안에서 smoothstep 역함수)
    const A = at();
    for (const s of SEG) {
      if (!s.f || pos < A[s.x] || pos > A[s.y]) continue;
      const t = (pos - A[s.x]) / Math.max(1, A[s.y] - A[s.x]); let lo = 0, hi = 1;
      for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (ease(m) < t) lo = m; else hi = m; }
      return s.a + (lo + hi) / 2 * (s.b - s.a);
    }
    return pos <= 0 ? 0 : 1;
  }
  function pinGeo() { const r = pin.getBoundingClientRect(); const top = parseFloat(getComputedStyle(P.stage).top) || 0;
    return { r, top, run: Math.max(1, pin.offsetHeight - P.stage.offsetHeight) }; }
  function showPos(pos, pinned) {
    P.pos = pos;
    P.box.style.top = (pos / P.longH * 100).toFixed(3) + '%';
    let k = 0; if (pinned) P.stops.forEach((st, i) => { if (Math.abs(pos - st) <= WIN) k = i + 1; });
    if (k !== P.k) { P.k = k; P.ks.forEach(el => el.classList.toggle('is-on', +el.dataset.k === k)); P.feat.classList.toggle('is-on', k === 1); }
  }
  if (P) P.scr.addEventListener('scroll', () => {
    if (reduce.matches) return;
    if (Math.abs(P.scr.scrollTop - P.expect) <= 1) return; // 페이지 스크롤이 옮긴 것
    P.user = performance.now();
    const pos = P.scr.scrollTop / scale(); const g = pinGeo();
    const pinned = g.r.top <= g.top + 1 && g.r.bottom >= g.top + P.stage.offsetHeight - 1;
    showPos(pos, pinned);
    if (pinned) { // 고정 중이면 페이지도 같은 진행도 자리로(보이는 화면은 그대로, 상자·지도만 맞춰짐)
      const y = Math.round(scrollY + g.r.top - g.top + pinProg(pos) * g.run);
      P.lastY = y; scrollTo(0, y);
    }
  }, { passive: true });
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
      const g = pinGeo();
      if (g.r.bottom > -vh && g.r.top < vh * 2 && scrollY !== P.lastY) {
        P.lastY = scrollY;
        if (performance.now() - P.user > 250) { // 휴대폰 안을 직접 스크롤하는 중이 아니면 페이지 스크롤이 위치를 정함
          const pos = pinPos(clamp((g.top - g.r.top) / g.run));
          const v = pos * scale(); P.expect = Math.round(v); P.scr.scrollTop = v;
          showPos(pos, g.r.top - g.top <= 2);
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
    if (P) { P.lastY = -1; P.k = -1; }
    observer = new IntersectionObserver(entries => entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); observer.unobserve(e.target); }
    }), { rootMargin: '0px 0px -12% 0px', threshold: 0 });
    $$('[data-rln-enter]:not(.is-in)', page).forEach(el => observer.observe(el));
    frame = requestAnimationFrame(tick);
  }

  let rz = 0;
  addEventListener('resize', () => { vh = innerHeight; cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { measureNav(); if (P) P.lastY = -1; }); }, { passive: true });
  addEventListener('load', measureNav);
  reduce.addEventListener('change', applyMode);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !reduce.matches && !frame) frame = requestAnimationFrame(tick); });
  applyMode();
})();
