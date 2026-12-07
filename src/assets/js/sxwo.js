/* SuperX·WeatheO 사례: 장면 움직임. 진행도 = 화면 아래로 들어올 때 0 → 요소 가운데가 화면 가운데에 오면 1(G5).
   01 서체 글자 → X·O만 남음 → 최종 심볼(스크롤)
   02 무대 고정(사용자 요청): ① 제안 → ② 다듬기 → ③ 최종 심볼+상자 02 → ④ 그래픽 흐림 → 오른쪽부터 걷힘 → ⑤ 끝+상자 01
   03 무대 고정: ① Type A → ② +B → ③ +C → ④ A 채택(B·C 흐림) → ⑤ 최종 대표 그래픽 → ⑥~⑨ 대표 그래픽 넷(같은 판 자리, v2.1)
   03-b 큰 고리 다섯 분야 색 차례로(스크롤) → 다섯 고리 펼침 · 상자 03 · 04 약한 시차
   고정 진행도 t = (고정 요소 아래끝 - 고정 여백 윗끝) / 고정 여백 높이: 고정 시작 0 → 고정 끝 1
   모바일(v2.1): 고정 요소 = 글 + 단계 줄 + 무대 블록(.sxw-stick). 머리 띠 아래 남은 높이 가운데에 두고, 넘치면 본문을 고정 앞으로 옮김 */
(() => {
  'use strict';
  const page = document.querySelector('.sxw-page');
  if (!page) return;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const ease = x => x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const pcMq = matchMedia('(min-width: 1200px)');
  let vh = innerHeight, frame = 0, observer;
  const visible = el => !!(el && el.offsetParent !== null && el.getClientRects().length);
  const progress = el => { const r = el.getBoundingClientRect(); return clamp((vh - r.top) / (vh * .5 + r.height * .5)); };
  const span = (p, a, b) => ease(clamp((p - a) / (b - a)));

  const morphs = $$('[data-sxw-morph] .sxw-fig', page);
  const pins = $$('[data-sxw-pin]', page).map(el => ({ el, view: $('.sxw-pinView', el), spaces: $$('.sxw-pinSpace', el), stg: $('[data-sxw-stage]', el) }))
    .map(p => ({ ...p, kind: p.stg.dataset.sxwStage, labs: $$('.sxw-steps__lab', p.stg), dots: $$('.sxw-steps__dot', p.stg),
      stick: $('.sxw-stick', p.el), wrap: $('.sxw-stgWrap', p.el), desc: $('.sxw-head .sxw-desc', p.el) }))
    .map(p => ({ ...p, head: p.desc && p.desc.parentNode }));
  const tiles = $$('[data-sxw-tiles]', page);
  const ringBlk = $('[data-sxw-ring]', page);
  const ringImgs = ringBlk ? $$('.sxw-ring__i', ringBlk) : [];
  const domNames = ringBlk ? $$('.sxw-dom', ringBlk).map(d => $$('.sxw-dom__n', d)) : [];
  const prodSets = ringBlk ? $$('.sxw-prod', ringBlk).map(d => $$('.sxw-prod__p', d)) : [];
  const box3 = $('[data-sxw-box3]', page);
  const rows = $$('[data-sxw-row]', page);
  const pars = $$('[data-sxw-par]', page);
  let ringIdx = 0;

  // 무대 상태 적용: st(1~5), 단계 줄 지금 칸, 02는 걷힘 --r
  function setStage(p, st, r) {
    if (p.stg.dataset.st !== String(st)) p.stg.dataset.st = st;
    const cur = p.kind === 'x' ? (st === 1 ? 0 : st === 2 ? 1 : 2) : (st < 5 ? 0 : 1);
    if (p.cur !== cur) { p.cur = cur; [...p.labs, ...p.dots].forEach(el => el.classList.toggle('is-cur', +el.dataset.i === cur)); }
    if (r != null) p.stg.style.setProperty('--r', r.toFixed(3));
  }
  function pinTick(p) {
    const stick = pcMq.matches ? p.view : p.stick;
    const sp = p.spaces.find(visible);
    if (!sp) return;
    const a = stick.getBoundingClientRect(), b = sp.getBoundingClientRect();
    const t = clamp((a.bottom - b.top) / b.height);
    if (p.kind === 'x') {
      const r = clamp((t - .6) / .26);
      const st = t < .17 ? 1 : t < .36 ? 2 : t < .55 ? 3 : r < 1 ? 4 : 5;
      setStage(p, st, st >= 4 ? r : 0);
    } else {
      // 고정 4.5화면 기준 경계(화면 수 ÷ 4.5): ①~④ 약 0.4~0.5화면씩, ⑤ 지구 0.6, ⑥~⑧ 각 0.55, ⑨는 남은 길이 + 고정이 풀리며 올라가는 동안
      const O = [.089, .189, .289, .4, .533, .656, .778, .9];
      let st = 1; while (st <= O.length && t >= O[st - 1]) st++;
      setStage(p, st);
    }
  }

  // 모바일 고정 블록: 위 = 사이트 머리 띠 아래, 아래 = 하단 띠 위. 블록(본문 포함)이 남은 높이 - 여유 16px을 넘으면 본문을 고정 앞으로 옮김
  const hdr = document.querySelector('.site-header'), nav = document.querySelector('.p-navSticky');
  function descBack(p) { if (p.desc && p.desc.parentNode !== p.head) { p.head.appendChild(p.desc); p.desc.classList.remove('is-out'); } }
  function layoutM() {
    const on = !pcMq.matches && !reduce.matches;
    pins.forEach(p => {
      if (!p.stick) return;
      if (!on) { descBack(p); p.stick.style.removeProperty('--stTop'); return; }
      const top = hdr ? Math.max(0, hdr.getBoundingClientRect().bottom) : 0, bot = nav ? nav.offsetHeight : 0;
      const avail = innerHeight - top - bot;
      descBack(p);
      if (p.desc && p.stick.offsetHeight > avail - 16) { p.wrap.parentNode.insertBefore(p.desc, p.wrap); p.desc.classList.add('is-out'); }
      p.stick.style.setProperty('--stTop', `${Math.round(top + Math.max(8, (avail - p.stick.offsetHeight) / 2))}px`);
    });
  }

  function setRing(i) {
    if (i === ringIdx) return; ringIdx = i;
    ringImgs.forEach((el, k) => el.classList.toggle('is-cur', k === i));
    domNames.forEach(list => list.forEach((el, k) => el.classList.toggle('is-cur', k === i)));
    prodSets.forEach(list => list.forEach((el, k) => { el.classList.toggle('is-cur', k === i); el.setAttribute('aria-hidden', k === i ? 'false' : 'true'); }));
    ringImgs.forEach((el, k) => { const im = $('img', el); if (im) im.alt = k === i ? `WeatheO ${domNames[0][k].textContent} 분야 로고` : ''; });
  }
  // 모바일 03: 상자 03의 세로 선 = 상자 위 끝에서 큰 고리의 점(고리 위 끝 + 199/390 폭) 높이까지
  function line3() {
    if (!box3 || !ringBlk) return;
    if (pcMq.matches) { box3.style.removeProperty('--l3'); return; }
    const ring = $('.sxw-ring', ringBlk), M = ringBlk.clientWidth / 390;
    // offsetTop 기준(나타나기 이동 translate의 영향을 받지 않게)
    box3.style.setProperty('--l3', `${Math.max(0, box3.offsetTop - (ring.offsetTop + 199 * M)).toFixed(1)}px`);
  }

  function tick() {
    frame = 0;
    if (document.hidden) return;
    morphs.forEach(f => {
      if (!visible(f)) return;
      const p = progress(f);
      f.style.setProperty('--m1', span(p, 0, .28).toFixed(3));
      f.style.setProperty('--m2', span(p, .3, .55).toFixed(3));
      f.style.setProperty('--m3', span(p, .6, .9).toFixed(3));
    });
    pins.forEach(pinTick);
    tiles.forEach(t => { if (visible(t) && progress(t) >= .35) t.classList.add('is-on'); });
    if (ringBlk && visible(ringBlk)) {
      const ring = $('.sxw-ring', ringBlk);
      const q = clamp((progress(ring) - .3) / .65); // 고리가 대부분 보일 때부터 바뀌어 가운데에서 끝(G5)
      setRing(Math.min(4, Math.floor(q * 5)));
      if (q >= 1) { ringBlk.classList.add('is-done'); if (box3) box3.classList.add('is-on'); rows.forEach(r => r.classList.add('is-on')); }
    }
    rows.forEach(r => { if (visible(r) && progress(r) >= .7) { r.classList.add('is-on'); if (box3) box3.classList.add('is-on'); if (ringBlk) ringBlk.classList.add('is-done'); } });
    pars.forEach(el => {
      if (!visible(el)) return;
      const k = parseFloat(el.dataset.sxwPar) || 1, unit = pcMq.matches ? innerWidth / 1920 : Math.min(innerWidth, 760) / 390 * .5;
      el.style.translate = `0 ${((1 - progress(el)) * 48 * k * unit).toFixed(1)}px`;
    });
    frame = requestAnimationFrame(tick);
  }

  function endState() {
    morphs.forEach(el => ['--m1', '--m2', '--m3'].forEach(k => el.style.removeProperty(k)));
    pins.forEach(p => setStage(p, 5, 1));
    pars.forEach(el => { el.style.translate = ''; });
    ringIdx = -1; setRing(0);
    $$('[data-sxw-enter]', page).forEach(el => el.classList.add('is-in'));
  }

  function applyMode() {
    cancelAnimationFrame(frame); frame = 0;
    if (observer) observer.disconnect();
    vh = innerHeight;
    // 처음 숨김 상태로 바뀔 때는 전환을 끔(지연이 걸린 요소가 보인 채 남지 않게)
    page.classList.add('sxw-init');
    page.classList.toggle('sxw-motion', !reduce.matches);
    void page.offsetHeight;
    requestAnimationFrame(() => requestAnimationFrame(() => page.classList.remove('sxw-init')));
    layoutM();
    if (reduce.matches) { endState(); line3(); return; }
    observer = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); observer.unobserve(e.target); }
    }), { rootMargin: '0px 0px -12% 0px', threshold: 0 });
    $$('[data-sxw-enter]:not(.is-in)', page).forEach(el => observer.observe(el));
    line3();
    frame = requestAnimationFrame(tick);
  }
  addEventListener('scroll', () => { if (!frame && !reduce.matches) frame = requestAnimationFrame(tick); }, { passive: true });
  let rz = 0;
  addEventListener('resize', () => { vh = innerHeight; cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { layoutM(); line3(); }); }, { passive: true });
  addEventListener('load', () => { layoutM(); line3(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { layoutM(); line3(); });
  pcMq.addEventListener('change', layoutM);
  if (window.ResizeObserver && ringBlk) new ResizeObserver(line3).observe(ringBlk);
  reduce.addEventListener('change', applyMode);
  pcMq.addEventListener('change', line3);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !reduce.matches && !frame) frame = requestAnimationFrame(tick); });
  applyMode();
})();
