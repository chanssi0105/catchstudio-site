(() => {
  'use strict';
  const page=document.querySelector('.odc-page');
  if(!page)return;
  const $=(s,r=page)=>r.querySelector(s),$$=(s,r=page)=>[...r.querySelectorAll(s)];
  const clamp=v=>Math.max(0,Math.min(1,v));
  const reduce=matchMedia('(prefers-reduced-motion: reduce)'),mobile=matchMedia('(max-width:768px)');
  const scene2=$('.odc-scene2'),pin=$('.odc-pin'),covers=$$('.odc-covers picture');
  const seed=covers.map((_,i)=>({x:(i%2?1:-1)*(120+(i*97)%220),y:160+(i*53)%180,r:(i*37)%14-7}));
  const comparisons=$$('.odc-compare').map(el=>({el,input:$('input',el),manual:false,pair:el.closest('.odc-pair')}));
  const strips=$$('.odc-strip'),color=$('.odc-color .odc-big'),bleed=$('.odc-bleed'),inset=$('.odc-inset');
  const alternatives=$$('.odc-alternatives figure'),final=$('.odc-final'),art=$('.odc-variationArt'),figures=$$('figure',art),closing=$('.odc-closingPhoto picture');
  const motionEls=[...covers,...strips,color,$('picture',bleed),inset,...alternatives,final,...figures,closing];
  let frame=0,timer=0,lastScroll=0,vh=innerHeight,observer;
  const geometry=new Map();
  const targets=[$('.odc-covers'),...strips.map(el=>el.parentNode),color,bleed,...alternatives,final,...$$('.odc-pair'),art,closing];
  const progress=(el,end=.5)=>{
    const r=geometry.get(el);if(!r)return 0;
    return clamp((vh-(r.top-scrollY))/(vh*(1-end)+r.height*.5));
  };
  const request=()=>{if(!reduce.matches&&!frame&&!document.hidden)frame=requestAnimationFrame(tick);};
  function setCompare(item,value){
    value=Math.max(0,Math.min(100,value));
    item.el.style.setProperty('--odc-split',`${value}%`);
    item.input.value=String(Math.round(value));
    item.input.setAttribute('aria-valuetext',`기획안 ${Math.round(value)}%, 완성 ${Math.round(100-value)}%`);
  }
  comparisons.forEach(item=>{
    item.input.addEventListener('input',()=>{
      item.manual=true;setCompare(item,+item.input.value);
      if(item.pair)$('.odc-note',item.pair).classList.toggle('is-shown',+item.input.value<=1);
    });
  });
  function measure(){
    vh=innerHeight;
    if(!mobile.matches&&!reduce.matches){scene2.style.height=`${vh*2.6}px`;pin.style.height=`${vh}px`;}
    else{scene2.style.removeProperty('height');pin.style.removeProperty('height');}
    [...targets,scene2].forEach(el=>{let top=0;for(let node=el;node;node=node.offsetParent)top+=node.offsetTop;geometry.set(el,{top,height:el.offsetHeight});});
    request();
  }
  const queueMeasure=()=>{clearTimeout(timer);timer=setTimeout(()=>{if(performance.now()-lastScroll<160){queueMeasure();return;}measure();},180);};
  function tick(){
    frame=0;if(reduce.matches||document.hidden)return;
    const m=mobile.matches,p1=progress($('.odc-covers'),.55),distance=m?.5:1;
    covers.forEach((el,i)=>{const t=1-p1,s=seed[i];el.style.transform=`translate(${s.x*t*distance}px,${s.y*t*distance}px) rotate(${s.r*t}deg)`;});
    const r=geometry.get(scene2),p2=clamp((scrollY-r.top)/Math.max(1,r.height-vh));
    comparisons.forEach(item=>{
      if(m&&!item.pair)return;
      const p=item.pair?progress(item.pair,.45):p2;
      if(!item.manual)setCompare(item,100-p*100);
      if(item.pair)$('.odc-note',item.pair).classList.toggle('is-shown',+item.input.value<=1);
    });
    strips.forEach((el,i)=>{const p=progress(el.parentNode);el.style.transform=`translateX(${(i%2?1:-1)*(p-.5)*(m?260:520)}px)`;});
    color.style.transform=`scale(${.92+.08*progress(color)})`;
    const pg=progress(bleed);
    $('picture',bleed).style.transform=`translateY(${(.5-pg)*-90*distance}px) scale(1.06)`;
    inset.style.transform=`translateY(${(.5-pg)*260*distance}px)`;
    alternatives.forEach((el,i)=>{const p=progress(el,.6);el.style.transform=`translateY(${(1-p)*(80+i*60)*distance}px)`;el.style.opacity=.3+.7*p;});
    final.style.transform=`scale(${.88+.12*progress(final)})`;final.style.transformOrigin='right center';
    if(!m){const p=progress(art);figures.forEach((el,i)=>{if(!i){el.style.opacity=1-p*.35;return;}el.style.transform=`translateX(${(i===1?-260:-620)*(1-p)}px) scale(${.6+.4*p})`;});}
    closing.style.transform=m?'':`scale(${1+.04*progress(closing)})`;
  }
  function applyMode(){
    cancelAnimationFrame(frame);frame=0;if(observer)observer.disconnect();
    page.classList.toggle('odc-motion',!reduce.matches);
    motionEls.forEach(el=>['transform','transform-origin','opacity'].forEach(p=>el.style.removeProperty(p)));
    comparisons.forEach(item=>{item.manual=false;setCompare(item,reduce.matches?0:50);});
    if(reduce.matches){
      $$('[data-odc-enter]').forEach(el=>el.classList.add('is-in'));
      $$('.odc-note').forEach(el=>el.classList.add('is-shown'));
    }else{
      observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('is-in');observer.unobserve(e.target);}}),{rootMargin:'0px 0px -15% 0px',threshold:0});
      $$('[data-odc-enter]:not(.is-in)').forEach(el=>observer.observe(el));
    }
    measure();
  }
  addEventListener('scroll',()=>{lastScroll=performance.now();request();},{passive:true});
  addEventListener('resize',queueMeasure,{passive:true});
  reduce.addEventListener('change',applyMode);mobile.addEventListener('change',applyMode);
  document.addEventListener('visibilitychange',request);
  $$('img').forEach(el=>{if(!el.complete)el.addEventListener('load',queueMeasure,{once:true});});
  if(document.fonts)document.fonts.ready.then(queueMeasure);
  applyMode();
})();
