/* 총무노트 사례: 첫 화면 오브제 시차, 장면 나타나기(화면에 들어올 때 시작 → 가운데에서 끝), 첫 화면 오브제 모으기, 02 띠 시차(0.85)·모바일 무대, 04 상자 선, 마무리 흐르는 벽. 화면 고정은 02 모바일 무대 한 곳(12/1 사용자 요청)
   나타나기 기준: data-chn-p(공통) · data-chn-pd(PC만) · data-chn-pm(1199 이하만) */
(() => {
  'use strict';
  const page = document.querySelector('.chn-page');
  if (!page) return;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const pc = matchMedia('(min-width: 1200px)');
  const coarse = matchMedia('(pointer: coarse)');
  let vh = innerHeight, frame = 0, observer;
  const visible = el => !!(el && el.offsetParent !== null && el.getClientRects().length);
  // 화면 아래로 들어올 때 0, 요소 가운데가 화면 가운데에 오면 1(G5)
  const progress = el => { const r = el.getBoundingClientRect(); return clamp((vh - r.top) / (vh * 0.5 + r.height * 0.5)); };

  const hero = $('.chn-hero');
  // 첫 화면 그림 상자는 제목 아래 남은 높이에 맞춤: 제목이 좁은 화면에서 세 줄이 되어도 겹치지 않게 실제 제목 아래 끝을 잼(CSS 값은 두 줄 기준 대체값)
  const heroMob = matchMedia('(max-width:768px), (max-width:1199px) and (max-aspect-ratio:85/100)');
  function heroFit() {
    const t = hero && $('.chn-heroTitle', hero); if (!t) return;
    let y = 0, el = t; while (el && el !== hero) { y += el.offsetTop; el = el.offsetParent; }
    const Uh = heroMob.matches ? Math.min(innerWidth / 390, innerHeight / 844) : Math.min(innerWidth / 1920, innerHeight / 1080);
    hero.style.setProperty('--tBot', `${Math.round(y + t.offsetHeight + (heroMob.matches ? 20 : 32) * Uh)}px`);
  }
  const steps = $$('[data-chn-p], [data-chn-pd], [data-chn-pm]', page);
  const pars = $$('[data-chn-par]', page);
  // 02 띠: 스크롤보다 0.15 느리게(띠 가운데가 화면 가운데일 때 0). 테두리·선이 조각 가장자리를 벗어나지 않게 ±60(1920 기준)까지(확대 자리가 나타날 때 선과 조각 가운데 차이 60 이하)
  const s2Strip = $('.chn-s2Strip', page), s2In = s2Strip && $('.chn-s2StripIn', s2Strip);

  /* ---------- 첫 화면: 흩어진 오브제가 스크롤에 따라 명상하는 직장인 둘레(원래 그림)로 모임 ----------
     흩어진 자리 = 원래 자리에서 인물 쪽 반대 방향으로 밀어 낸 화면 가장자리 타원(일부는 화면 밖에 걸침), 제목은 피함.
     아래에서 올라오는 Overview 카드가 인물 가운데를 덮기 전에 다 모이게(PC 약 30%, 모바일 약 25% 스크롤), 반짝이는 조금 늦게 모임. 되감으면 다시 흩어짐 */
  const DR = [-26, 20, -16, 28, -22, 14, 24, -18, 16, -30, 22, -12, 18, -20];
  let gatherEnd = 0;
  const JIT = [1, .9, 1.05, .94, 1.02, .88, 1, .96, 1.06, .92, 1.03, .9, 1, .95];
  function heroScatter() {
    if (!hero) return;
    const art = $('.chn-art', hero), person = $('.chn-pc--person', hero), title = $('.chn-heroTitle', hero);
    if (!art || !person || !title) return;
    const H = hero.getBoundingClientRect(), A = art.getBoundingClientRect(), T = title.getBoundingClientRect();
    const mob = heroMob.matches;
    const W = H.width, Hh = H.height, ax = A.left - H.left, ay = A.top - H.top;
    const ctr = el => ({ x: ax + el.offsetLeft + el.offsetWidth / 2, y: ay + el.offsetTop + el.offsetHeight / 2 });
    const P = ctr(person);
    gatherEnd = Math.max(Hh * .2, (Hh - (H.top + P.y)) * .9); // 카드 위 끝이 인물 가운데에 닿기 조금 전
    const tB = T.bottom - H.top, tL = T.left - H.left, tR = T.right - H.left;
    const cx = W / 2, cy = (tB + Hh) / 2 + (Hh - tB) * .06;
    const rx = W * (mob ? .52 : .56), ry = (Hh - tB) / 2 * (mob ? 1.0 : 1.12);
    $$('.chn-pc--obj, .chn-pc--spark', hero).forEach((el, i) => {
      const cs = getComputedStyle(el);
      const gx = parseFloat(cs.getPropertyValue(mob ? '--mgx' : '--gx')) || 0, gy = parseFloat(cs.getPropertyValue(mob ? '--mgy' : '--gy')) || 0;
      const b = ctr(el), w = el.offsetWidth, h = el.offsetHeight;
      const G = { x: b.x + gx * A.width / 100, y: b.y + gy * A.height / 100 };
      let vx = G.x - P.x, vy = G.y - P.y; if (Math.hypot(vx, vy) < 1) { vx = 0; vy = -1; }
      const j = JIT[i % JIT.length], t = 1 / Math.hypot(vx / (rx * j), vy / (ry * j));
      const S = { x: cx + vx * t, y: cy + vy * t };
      // 제목을 가리지 않게(C8a): 제목 상자 옆·아래로
      if (S.y - h / 2 < tB + 12 && S.x + w / 2 > tL - 12 && S.x - w / 2 < tR + 12) S.y = tB + 12 + h / 2;
      el.style.setProperty('--dsx', `${(S.x - b.x).toFixed(1)}px`); el.style.setProperty('--dsy', `${(S.y - b.y).toFixed(1)}px`);
      el.style.setProperty('--dgx', `${(G.x - b.x).toFixed(1)}px`); el.style.setProperty('--dgy', `${(G.y - b.y).toFixed(1)}px`);
      el.style.setProperty('--dr', `${DR[i % DR.length]}deg`);
    });
  }
  function heroGather() {
    if (!hero || scrollY > vh * 1.3) return;
    const p = clamp(scrollY / (gatherEnd || vh * .3)), ps = clamp((p - .15) / .85);
    const ease = x => x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
    hero.style.setProperty('--e', ease(p).toFixed(4)); hero.style.setProperty('--es', ease(ps).toFixed(4));
  }

  /* ---------- 02 모바일 무대(1199 이하 + 움직임 켬): 화면 높이 sticky 무대, 띠는 계속 위로 흐르고 확대 카드가 떴다 사라짐 ----------
     스크롤 위치 u(무대 위 끝이 화면 위에 닿은 뒤 내린 거리)에 모든 변화를 묶음: 되감기도 같은 경로 */
  const s2 = $('.chn-s2', page);
  const stage = s2 && $('.chn-s2Stage', s2), sticky = s2 && $('.chn-s2Sticky', s2), s2Dim = s2 && $('.chn-s2Dim', s2);
  const cards = s2 ? $$('.chn-s2Z', s2).map(el => ({ el, a: +el.dataset.a, b: +el.dataset.b, x0: +el.dataset.x0, x1: +el.dataset.x1, r: +el.dataset.r })) : [];
  const mobMq = matchMedia('(max-width: 1199px)');
  let st = null;
  const FULL = 13180;
  function stageClear() {
    if (!s2) return;
    s2.classList.remove('chn-s2--stage');
    ['--stw', '--dim'].forEach(k => s2.style.removeProperty(k));
    if (stage) ['--stH', '--stMt', '--stMb'].forEach(k => stage.style.removeProperty(k));
    if (s2In) s2In.style.removeProperty('transform');
    cards.forEach(c => { c.el.classList.remove('is-act'); ['transform', 'width', 'opacity', '--cv'].forEach(k => c.el.style.removeProperty(k)); });
    st = null;
  }
  function stageLayout() {
    if (!stage || !mobMq.matches || reduce.matches) { if (st || (s2 && s2.classList.contains('chn-s2--stage'))) stageClear(); return; }
    s2.classList.add('chn-s2--stage');
    const V = sticky.clientHeight, cw = stage.clientWidth;
    const hd = document.querySelector('.site-header');
    const hdr = hd ? Math.min(120, hd.offsetHeight) : 70;
    const sw = Math.round(Math.min(cw * .58, 320)), H = sw * FULL / 1920;
    s2.style.setProperty('--stw', `${sw}px`); // 기존 모바일 규칙의 --sw(띠 자체에 정의)와 이름을 나눔
    const vc = (hdr + V) / 2, d = 20 / H;
    const cs = cards.map(c => (c.a + c.b) / 2 / FULL);
    // 시간표(스크롤 px): 들어옴 0.5V → 카드마다 창 0.54V(커짐 0.16V · 읽는 시간 0.22V · 줄어듦 0.16V) → 다음 자리까지 이동(남은 거리 비례, 합 0.48V) → 나감 0.25V
    const I = .5 * V, WN = .54 * V, G = .16 * V, GAP = .48 * V, O = .25 * V;
    const dc = cs.slice(1).map((c, i) => Math.max(.001, (c - d) - (cs[i] + d))), sum = dc.reduce((x, y) => x + y, 0);
    const y0 = .6 * V, K = [[0, (vc - y0) / H]], win = [];
    let u = I;
    cs.forEach((c, i) => { K.push([u, c - d]); K.push([u + WN, c + d]); win.push(u); u += WN; if (i < cs.length - 1) u += GAP * dc[i] / sum; });
    u += O; const cEnd = cs[cs.length - 1] + d + O / H; K.push([u, cEnd]);
    const L = u;
    const endBottom = vc - cEnd * H + H; // 끝날 때 띠 아래 끝(무대 안)
    stage.style.setProperty('--stH', `${Math.round(L + V)}px`);
    stage.style.setProperty('--stMt', `${Math.round(40 - y0)}px`);
    stage.style.setProperty('--stMb', `${-Math.round(Math.max(0, V - endBottom - 40))}px`);
    const tg = cards.map(c => {
      const Wc = Math.min(cw, (V - hdr - 33 - 32) / c.r), Hc = Wc * c.r;
      return { W: Wc, H: Hc, x: (cw - Wc) / 2, y: hdr + (V - hdr - 33 - Hc) / 2 + 33 };
    });
    cards.forEach((c, i) => { c.el.style.width = `${tg[i].W.toFixed(1)}px`; });
    st = { V, cw, sw, H, vc, K, win, WN, G, L, tg, last: -1 };
    stageDraw(true);
  }
  function stageDraw(force) {
    if (!st) return;
    const r = stage.getBoundingClientRect();
    if (!force && (r.bottom < -50 || r.top > vh + 50)) return;
    const u = clamp(-r.top, 0, st.L);
    if (!force && u === st.last) return; st.last = u;
    const K = st.K; let c = K[K.length - 1][1];
    for (let i = 1; i < K.length; i++) if (u <= K[i][0]) { const [u0, c0] = K[i - 1], [u1, c1] = K[i]; c = c0 + (c1 - c0) * (u1 > u0 ? (u - u0) / (u1 - u0) : 1); break; }
    const sy = st.vc - c * st.H;
    s2In.style.transform = `translate3d(0,${sy.toFixed(1)}px,0)`;
    const sl = (st.cw - st.sw) / 2, g = st.G / st.WN;
    let dim = 0;
    cards.forEach((cd, i) => {
      const q = (u - st.win[i]) / st.WN;
      const v = q <= 0 || q >= 1 ? 0 : q < g ? q / g : q > 1 - g ? (1 - q) / g : 1;
      const e = v < .5 ? 2 * v * v : 1 - Math.pow(-2 * v + 2, 2) / 2;
      const el = cd.el, t = st.tg[i];
      if (v <= 0) { if (el.classList.contains('is-act')) { el.classList.remove('is-act'); el.style.opacity = '0'; } return; }
      el.classList.add('is-act');
      // 원점: 띠 속 그 구간(가로 x0~x1, 세로 a~b)의 지금 자리
      const ox = sl + st.sw * cd.x0 / 1920, oy = sy + st.H * cd.a / FULL, s0 = (st.sw * (cd.x1 - cd.x0) / 1920) / t.W;
      const x = ox + (t.x - ox) * e, y = oy + (t.y - oy) * e, sc = s0 + (1 - s0) * e;
      el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${sc.toFixed(4)})`;
      el.style.opacity = Math.min(1, v * 4).toFixed(3);
      el.style.setProperty('--cv', clamp((e - .75) / .25).toFixed(3));
      dim = Math.max(dim, e);
    });
    s2.style.setProperty('--dim', dim.toFixed(3));
  }

  /* ---------- 04 상자 → 강조 테두리 선(꺾은선) ---------- */
  const s4 = $('.chn-s4', page);
  const s4L = s4 && { svg: $('.chn-s4Line', s4), path: $('.chn-s4Line path', s4), box: $('.chn-s4Callout', s4), dot: $('.chn-s4Dot', s4) };
  function drawS4() {
    if (!s4L || !pc.matches) return;
    const R = s4.getBoundingClientRect(), b = s4L.box.getBoundingClientRect(), d = s4L.dot.getBoundingClientRect();
    const U = innerWidth / 1920;
    const cx = b.left - R.left, cy = b.top - R.top + 30;
    const dx = d.left + d.width / 2 - R.left, dy = d.top + d.height / 2 - R.top;
    const mx = cx - 60 * U;
    s4L.svg.setAttribute('viewBox', `0 0 ${R.width.toFixed(1)} ${R.height.toFixed(1)}`);
    s4L.path.setAttribute('d', `M${cx.toFixed(1)} ${cy.toFixed(1)}H${mx.toFixed(1)}V${dy.toFixed(1)}H${dx.toFixed(1)}`);
  }

  /* ---------- 마무리 흐르는 벽 ---------- */
  const walls = $$('[data-chn-wall]', page).map(w => {
    const cols = $$('.chn-wall__col', w).map(c => {
      const track = $('.chn-wall__track', c), grp = $('.chn-wall__grp', c);
      if (!track.dataset.looped) { const g = grp.cloneNode(true); g.setAttribute('aria-hidden', 'true'); $$('img', g).forEach(i => { i.alt = ''; }); track.appendChild(g); track.dataset.looped = '1'; }
      return { c, track, grp, speed: parseFloat(c.dataset.speed) || 1, off: parseFloat(getComputedStyle(c).getPropertyValue('--off')) || 0, pos: 0 };
    });
    return { w, cols, on: false };
  });
  let boost = 0, lastY = scrollY, lastT = performance.now();
  function flowWalls(dt) {
    walls.forEach(W => {
      if (!W.on || !visible(W.w)) return;
      const k = W.w.clientWidth / 1380; // PC 1380 기준 속도
      const unit = pc.matches ? innerWidth / 1920 : 1;
      W.cols.forEach(o => {
        const gh = o.grp.offsetHeight; if (!gh) return;
        o.pos = (o.pos + dt * 42 * Math.max(k, .3) * o.speed * (1 + boost)) % gh;
        o.track.style.transform = `translate3d(0,${(o.off * unit - o.pos).toFixed(2)}px,0)`;
      });
    });
  }

  function tick(now) {
    frame = 0;
    if (document.hidden) return;
    const dt = Math.min(.05, (now - lastT) / 1000); lastT = now;
    // 스크롤하면 빨라짐(터치에서는 일정 속도, G5)
    const dy = Math.abs(scrollY - lastY); lastY = scrollY;
    const want = coarse.matches ? 0 : clamp(dy / Math.max(dt, .016) / 900, 0, 3);
    boost += (Math.max(want, 0) - boost) * (want > boost ? .25 : .05);

    if (hero && scrollY < vh * 1.3) { hero.style.setProperty('--sy', Math.round(scrollY)); heroGather(); }
    if (st) stageDraw(false);
    const isPc = pc.matches;
    steps.forEach(el => {
      if (el.classList.contains('is-on') || !visible(el)) return;
      const th = isPc ? (el.dataset.chnPd ?? el.dataset.chnP) : (el.dataset.chnPm ?? el.dataset.chnP);
      if (th === undefined) return;
      if (progress(el) >= parseFloat(th)) {
        el.classList.add('is-on');
        if (isPc && el.dataset.chnAlsoD) $$(el.dataset.chnAlsoD, el.closest('.chn-scene')).forEach(x => x.classList.add('is-on'));
      }
    });
    pars.forEach(el => { if (visible(el)) el.style.setProperty('--par', `${((1 - progress(el)) * 40).toFixed(1)}px`); });
    if (s2In) {
      if (isPc && visible(s2Strip)) {
        const r = s2Strip.getBoundingClientRect(), A = 60 * innerWidth / 1920;
        if (r.bottom > -vh && r.top < vh * 2) s2In.style.setProperty('--sp', `${clamp(-0.15 * (r.top + r.height / 2 - vh / 2), -A, A).toFixed(1)}px`);
      } else s2In.style.removeProperty('--sp'); // 모바일 무대는 transform을 따로 씀
    }
    flowWalls(dt);
    frame = requestAnimationFrame(tick);
  }

  function applyMode() {
    cancelAnimationFrame(frame); frame = 0;
    if (observer) observer.disconnect();
    page.classList.toggle('chn-motion', !reduce.matches);
    vh = innerHeight; drawS4(); heroScatter(); stageLayout();
    if (reduce.matches) {
      if (hero) { hero.style.removeProperty('--e'); hero.style.removeProperty('--es'); }
      steps.forEach(el => el.classList.add('is-on'));
      if (hero) hero.style.removeProperty('--sy');
      if (s2In) s2In.style.removeProperty('--sp');
      walls.forEach(W => W.cols.forEach(o => { o.track.style.removeProperty('transform'); }));
      return;
    }
    observer = new IntersectionObserver(entries => entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); observer.unobserve(e.target); }
    }), { rootMargin: '0px 0px -12% 0px', threshold: 0 });
    $$('[data-chn-enter]:not(.is-in)', page).forEach(el => observer.observe(el));
    const wo = new IntersectionObserver(es => es.forEach(e => { const W = walls.find(x => x.w === e.target); if (W) W.on = e.isIntersecting; }), { rootMargin: '200px 0px' });
    walls.forEach(W => wo.observe(W.w));
    heroGather();
    lastT = performance.now();
    frame = requestAnimationFrame(tick);
  }

  let rz = 0;
  addEventListener('resize', () => { vh = innerHeight; cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { drawS4(); heroFit(); heroScatter(); stageLayout(); }); }, { passive: true });
  addEventListener('load', () => { drawS4(); heroFit(); heroScatter(); stageLayout(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { heroFit(); heroScatter(); stageLayout(); });
  mobMq.addEventListener('change', () => { stageLayout(); heroScatter(); });
  heroFit();
  if (window.ResizeObserver && s4) new ResizeObserver(() => drawS4()).observe(s4);
  reduce.addEventListener('change', applyMode);
  pc.addEventListener('change', drawS4);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !reduce.matches && !frame) { lastT = performance.now(); frame = requestAnimationFrame(tick); } });
  applyMode();
})();
