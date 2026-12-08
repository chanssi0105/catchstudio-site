/* =========================================================
   contact.js (Clean v1.5) - FULL (i18n + dedup/refactor)
   - About hero splitWords 적용(data-split-words)
   - hero: 첫 페인트 후 is-animated 트리거
   - Panel 1개 고정 + Feed 누적 + 클릭 편집
   - Feed 순서: 일정 -> 이메일 -> 이름
   - Edit 후: 원래 작성중이던 단계로 복귀(returnTo)
   - 버튼 화살표 추가 + 마지막 버튼 primary
   - date 입력: 지난 날짜 선택 불가(min=오늘)
   - ✅ 페이지 진입 후 몇 초 있다가 본문(폼)으로 자동 스크롤(once, smooth)
   - ✅ 문의 전송 시 hidden 주입
   - ✅ KO/EN i18n (documentElement.lang === "en")
========================================================= */
(() => {
  document.documentElement.classList.add("is-js");

  const $=(s,r=document)=>r.querySelector(s);
  const $$=(s,r=document)=>[...r.querySelectorAll(s)];
  const prefersReduce=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const isEN=(document.documentElement.lang||"").toLowerCase().startsWith("en");

  const I18N={
    ko:{
      keyLabel:{name:"이름", email:"이메일", schedule:"일정", message:"세부사항"},
      feedEdit:"수정",
      ariaEdit:(label)=>`${label} 수정`,
      btnNext:"다음",
      btnSubmit:"이야기 나누기",
      btnSending:"보내는 중",
      btnDone:"보내기 완료",
      scheduleLegend:"Catch Studio 일정에 맞추어 일정을 조율할 수 있나요?",
      scheduleYes:"가능해요",
      scheduleNo:"어려워요",
      scheduleUnknown:"아직 모르겠어요",
      scheduleHint:"가능한 일정을 선택해주세요.",
      scheduleFrom:"시작 일",
      scheduleTo:"종료 일",
      msgPlaceholder:"프로젝트명(가칭), 목표, 필요한 범위 등을 편하게 작성해 주세요. (10자 이상 기입)",
      scheduleAdjustPrefix:"일정 조율",
      scheduleAdjustYes:"가능",
      scheduleAdjustNo:"불가",
      scheduleAdjustUnknown:"미정",
      modalAria:"문의 접수 완료",
      modalTitle:"접수 완료",
      modalDesc:"내용 잘 받았어요. 빠르게 답장드릴게요!",
      modalCta:"프로젝트 보러가기"
    },
    en:{
      keyLabel:{name:"Name", email:"Email", schedule:"Schedule", message:"Details"},
      feedEdit:"Edit",
      ariaEdit:(label)=>`Edit ${label}`,
      btnNext:"Next",
      btnSubmit:"Send message",
      btnSending:"Sending",
      btnDone:"Sent",
      scheduleLegend:"Can you align the timeline with Catch Studio’s schedule?",
      scheduleYes:"Yes, flexible",
      scheduleNo:"No, fixed dates",
      scheduleUnknown:"Not sure yet",
      scheduleHint:"Select the available date range.",
      scheduleFrom:"Start date",
      scheduleTo:"End date",
      msgPlaceholder:"Share a short brief — project name, goals, scope, and anything helpful. (10+ characters)",
      scheduleAdjustPrefix:"Scheduling",
      scheduleAdjustYes:"Flexible",
      scheduleAdjustNo:"Fixed",
      scheduleAdjustUnknown:"TBD",
      modalAria:"Message sent",
      modalTitle:"Message sent",
      modalDesc:"Got it. I’ll get back to you shortly.",
      modalCta:"View projects"
    }
  };

  const t=isEN?I18N.en:I18N.ko;

  const lockScroll = (()=> {
    let y=0;
    const html=document.documentElement;
    const body=document.body;
    const getSBW=()=>Math.max(0, window.innerWidth - html.clientWidth);

    return {
      on(){
        y=window.scrollY||0;
        const sbw=getSBW();

        body.style.paddingRight = sbw ? `${sbw}px` : "";
        html.classList.add("is-scrollLocked");
        body.classList.add("is-scrollLocked");

        body.style.position="fixed";
        body.style.top=`-${y}px`;
        body.style.left="0";
        body.style.right="0";
        body.style.width="100%";
        body.style.boxSizing="border-box";
      },
      off(){
        body.style.position="";
        body.style.top="";
        body.style.left="";
        body.style.right="";
        body.style.width="";
        body.style.boxSizing="";
        body.style.paddingRight="";

        html.classList.remove("is-scrollLocked");
        body.classList.remove("is-scrollLocked");

        window.scrollTo(0,y);
      }
    };
  })();

  // 버튼 화살표
  const ARROW_SVG=`<svg class="c-arrow" width="22" height="22" viewBox="0 0 22 22" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><path d="M16.9661 9.18144L10.1379 2.3532C9.85916 2.0745 9.72538 1.74934 9.73653 1.37774C9.74768 1.00613 9.89307 0.680978 10.1727 0.402274C10.4514 0.146796 10.7766 0.0130186 11.1482 0.000941246C11.5198 -0.0111361 11.8449 0.122641 12.1236 0.402274L21.3208 9.59949C21.4602 9.73885 21.5591 9.88981 21.6177 10.0524C21.6762 10.215 21.7045 10.3892 21.7027 10.575C21.7008 10.7608 21.6716 10.9349 21.6149 11.0975C21.5582 11.2601 21.4597 11.4111 21.3195 11.5504L12.1222 20.7476C11.8668 21.0031 11.5472 21.1309 11.1635 21.1309C10.7798 21.1309 10.4491 21.0031 10.1713 20.7476C9.8926 20.4689 9.75325 20.1377 9.75325 19.7541C9.75325 19.3704 9.8926 19.0397 10.1713 18.7619L16.9661 11.9685L1.39353 11.9685C0.998702 11.9685 0.66751 11.8347 0.399955 11.5671C0.1324 11.2996 -0.000914508 10.9689 1.4336e-05 10.575C0.00094318 10.1811 0.134721 9.84986 0.401347 9.58138C0.667973 9.3129 0.998702 9.17958 1.39353 9.18144L16.9661 9.18144Z" fill="currentColor"/></svg>`;

  /* ----------------------------------------------------------
     0) About Hero splitWords
  ---------------------------------------------------------- */
  const splitWords=(el)=>{
    const html=el.innerHTML.replace(/<br\s*\/?>/gi,"\n");
    const tmp=document.createElement("div");
    tmp.innerHTML=html;

    const text=(tmp.textContent||"").replace(/[ \t]+/g," ").trim();
    const lines=text.split("\n").map(s=>s.trim()).filter(Boolean);

    el.innerHTML="";
    const frag=document.createDocumentFragment();

    let idx=0;
    lines.forEach((line,lineIndex)=>{
      line.split(" ").forEach((word)=>{
        if(!word) return;
        const w=document.createElement("span");
        w.className="w";
        const i=document.createElement("i");
        i.textContent=word;
        i.style.transitionDelay=`${Math.min(idx*45,520)}ms`;
        w.appendChild(i);
        frag.appendChild(w);
        frag.appendChild(document.createTextNode(" "));
        idx+=1;
      });
      if(lineIndex<lines.length-1) frag.appendChild(document.createElement("br"));
    });

    el.appendChild(frag);

    if(prefersReduce){
      el.classList.add("is-animated");
    }else{
      requestAnimationFrame(()=>requestAnimationFrame(()=>el.classList.add("is-animated")));
    }
  };

  const heroTitle=$("[data-split-words]");
  if(heroTitle && heroTitle.dataset.splitted!=="1"){
    heroTitle.dataset.splitted="1";
    splitWords(heroTitle);
  }

  /* ----------------------------------------------------------
     boot
  ---------------------------------------------------------- */
  const boot=(tries=60)=>{
    const form=$("[data-contact-form]");
    const panel=$("[data-contact-panel]");
    const feed=$("[data-contact-feed]");
    const viewport=$("[data-contact-viewport]");
    if(!form||!panel||!feed||!viewport){
      if(tries>0) return setTimeout(()=>boot(tries-1),25);
      return;
    }
    init(form,panel,feed,viewport);
  };

  const init=(form,panel,feed,viewport)=>{
    const MSG_MIN=10;
    // Keep these limits/expressions aligned with lambda/index.mjs (UTF-16 units).
    const NAME_RE=/^[^\r\n\u0000]{1,100}$/;
    const EMAIL_RE=/^[^\s@<>\u0000-\u001f\u007f]+@[^\s@<>\u0000-\u001f\u007f]+\.[^\s@<>\u0000-\u001f\u007f]+$/;
    const isNameValid=(v)=>NAME_RE.test((v||"").trim()) && (v||"").length<=100;
    const isEmailValid=(v)=>(v||"").length<=254 && EMAIL_RE.test((v||"").trim());
    const isMsgValid=(v)=>((v||"").trim().length>=MSG_MIN && (v||"").length<=5000);

    const state={name:"",email:"",schedule_flexible:"unknown",schedule_from:"",schedule_to:"",message:""};
    const done={name:false,email:false,schedule:false,message:false};

    const isMobile=window.matchMedia&&window.matchMedia("(pointer: coarse)").matches;

    let active="name";
    let returnTo=null;

    const escapeHtml=(s)=>String(s||"")
      .replace(/&/g,"&amp;")
      .replace(/</g,"&lt;")
      .replace(/>/g,"&gt;")
      .replace(/"/g,"&quot;")
      .replace(/'/g,"&#39;");

    const fieldWrap=(el)=>el?el.closest(".c-field"):null;

    const setStateClass=(wrap,mode,touched)=>{
      if(!wrap) return;
      wrap.classList.toggle("is-touched",!!touched);
      wrap.classList.toggle("is-valid",mode==="valid");
      wrap.classList.toggle("is-invalid",mode==="invalid");
    };

    const nextKey=(k)=>{
      const order=["name","email","schedule","message"];
      const i=order.indexOf(k);
      return order[Math.min(order.length-1,i+1)];
    };

    const keyLabel=(k)=>t.keyLabel[k] || t.keyLabel.message;

    const scheduleOk=()=>{
      if(state.schedule_flexible!=="no") return true;
      if(!state.schedule_from||!state.schedule_to) return false;
      if(state.schedule_from>state.schedule_to) return false;
      return true;
    };

    const scheduleText=()=>{
      const flex=state.schedule_flexible;
      const label=flex==="yes"?t.scheduleAdjustYes:(flex==="no"?t.scheduleAdjustNo:t.scheduleAdjustUnknown);
      const range=(flex==="no" && state.schedule_from && state.schedule_to) ? ` / ${state.schedule_from} ~ ${state.schedule_to}` : "";
      return `${t.scheduleAdjustPrefix}: ${label}${range}`;
    };

    const summaryText=(k)=>{
      if(k==="name") return (state.name||"").trim();
      if(k==="email") return (state.email||"").trim();
      if(k==="schedule") return scheduleText();
      return ((state.message||"").trim().slice(0,80) + (((state.message||"").trim().length>80)?"…":"")) || "";
    };

    // 문의 폼 hidden input 주입
    const ensureHidden=(name,value)=>{
      let el=form.querySelector(`input[type="hidden"][name="${name}"]`);
      if(!el){
        el=document.createElement("input");
        el.type="hidden";
        el.name=name;
        form.appendChild(el);
      }
      el.value=value==null? "" : String(value);
    };

    const validateKey=(k,markTouched=true)=>{
      if(k==="name"){
        const v=state.name||"";
        const w=fieldWrap($("#c-name",panel));
        if(!v){setStateClass(w,"invalid",false);return false;}
        const ok=isNameValid(v);
        setStateClass(w,ok?"valid":"invalid",markTouched);
        return ok;
      }

      if(k==="email"){
        const v=(state.email||"").trim();
        const input=$("#c-email",panel);
        const w=fieldWrap(input);
        if(v && !isEmailValid(v)) input.setCustomValidity("invalid");
        else input.setCustomValidity("");
        if(!v){setStateClass(w,"invalid",false);return false;}
        const ok=isEmailValid(v);
        setStateClass(w,ok?"valid":"invalid",markTouched);
        return ok;
      }

      if(k==="schedule"){
        const from=$("#c-from",panel);
        const to=$("#c-to",panel);
        const wf=fieldWrap(from);
        const wt=fieldWrap(to);

        if(state.schedule_flexible==="no"){
          setStateClass(wf,state.schedule_from?"valid":"invalid",markTouched);
          setStateClass(wt,state.schedule_to?"valid":"invalid",markTouched);
          if(state.schedule_from && state.schedule_to && state.schedule_from>state.schedule_to){
            setStateClass(wt,"invalid",markTouched);
          }
        }
        return scheduleOk();
      }

      {
        const v=state.message||"";
        const w=fieldWrap($("#c-msg",panel));
        if(!v){setStateClass(w,"invalid",false);return false;}
        const ok=isMsgValid(v);
        setStateClass(w,ok?"valid":"invalid",markTouched);
        return ok;
      }
    };

    const renderFeed=()=>{
      const order=["schedule","email","name"];
      feed.innerHTML=order.filter(k=>done[k]).map(k=>{
        const label=keyLabel(k);
        return `<div class="feed-item ${active===k?"is-active":""}" data-edit="${k}" role="button" tabindex="0" aria-label="${escapeHtml(t.ariaEdit(label))}"><div class="feed-top"><div class="feed-key">${escapeHtml(label)}</div><div class="feed-edit">${escapeHtml(t.feedEdit)}</div></div><div class="feed-val">${escapeHtml(summaryText(k))}</div></div>`;
      }).join("");
    };

    const focusFirst=()=>{
      if(isMobile) return;
      const tEl=panel.querySelector("input,textarea,button");
      tEl && tEl.focus({preventScroll:true});
    };

    const setActive=(k,scrollIntoView=false)=>{
      active=k;
      renderPanel();
      renderFeed();

      if(scrollIntoView){
        const panelTop=panel.getBoundingClientRect().top;
        const vpTop=viewport.getBoundingClientRect().top;
        window.scrollBy(0,panelTop-vpTop-10);
      }
      focusFirst();
    };

    const afterCommit=(k)=>{
      done[k]=true;
      renderFeed();

      if(returnTo && returnTo!==k){
        const dest=returnTo;
        returnTo=null;
        return setActive(dest,true);
      }

      const nk=nextKey(k);
      if(nk!==k) setActive(nk,true);
    };

    const tryCommit=(k)=>{
      if(!validateKey(k,true)) return false;
      afterCommit(k);
      return true;
    };

    const getToday=()=>{
      const d=new Date();
      const y=d.getFullYear();
      const m=String(d.getMonth()+1).padStart(2,"0");
      const day=String(d.getDate()).padStart(2,"0");
      return `${y}-${m}-${day}`;
    };

    const bindNext=(key)=>{
      const btn=$("[data-next]",panel);
      btn?.addEventListener("click",()=>tryCommit(key));
    };

    const bindTextField=({key,inputSel,normalize,setValidity,validFn,nextBtnSel="[data-next]"})=>{
      const input=$(inputSel,panel);
      const wrap=fieldWrap(input);
      const btn=$(nextBtnSel,panel);

      const read=()=>{
        const raw=input.value||"";
        const v=normalize?normalize(raw):raw;
        state[key]=v;
        return v;
      };

      const update=(touched=true)=>{
        const v=read();

        if(setValidity) setValidity(input,v);

        if(!v){
          setStateClass(wrap,"invalid",false);
          if(btn) btn.disabled=true;
          return;
        }

        const ok=validFn(v);
        setStateClass(wrap,ok?"valid":"invalid",touched);
        if(btn) btn.disabled=!ok;
      };

      input.addEventListener("input",()=>update(true));
      input.addEventListener("compositionend",()=>update(true));
      input.addEventListener("blur",()=>update(true));

      input.addEventListener("keydown",(e)=>{
        if(e.key==="Enter"){
          e.preventDefault();
          update(true);
          tryCommit(key);
        }
      });

      bindNext(key);
      update(false);
    };

    const bindSchedule=()=>{
      const radios=$$('input[name="schedule_flexible"]',panel);
      const extra=$("[data-schedule-extra]",panel);
      const from=$("#c-from",panel);
      const to=$("#c-to",panel);
      const btn=$("[data-next]",panel);

      const minDate=getToday();
      from.min=minDate;
      to.min=minDate;

      const setExtra=(show)=>{
        extra.setAttribute("aria-hidden",show?"false":"true");
        from.required=!!show;
        to.required=!!show;
        if(!show){
          state.schedule_from="";state.schedule_to="";
          from.value="";to.value="";
        }
      };

      const update=(touched=true)=>{
        const ok=validateKey("schedule",touched);
        btn.disabled=!ok;
      };

      radios.forEach(r=>{
        r.addEventListener("change",()=>{
          state.schedule_flexible=r.value;
          setExtra(state.schedule_flexible==="no");
          update(true);
        });
      });

      from.addEventListener("input",()=>{
        state.schedule_from=from.value||"";
        if(state.schedule_from && state.schedule_from<minDate){state.schedule_from=minDate;from.value=minDate;}
        if(state.schedule_to && state.schedule_to<state.schedule_from){state.schedule_to=state.schedule_from;to.value=state.schedule_to;}
        update(true);
      });

      to.addEventListener("input",()=>{
        state.schedule_to=to.value||"";
        if(state.schedule_to && state.schedule_to<minDate){state.schedule_to=minDate;to.value=minDate;}
        if(state.schedule_from && state.schedule_to<state.schedule_from){state.schedule_to=state.schedule_from;to.value=state.schedule_to;}
        update(true);
      });

      const onEnter=(e)=>{
        if(e.key==="Enter"){
          e.preventDefault();
          update(true);
          tryCommit("schedule");
        }
      };
      from.addEventListener("keydown",onEnter);
      to.addEventListener("keydown",onEnter);

      bindNext("schedule");
      setExtra(state.schedule_flexible==="no");
      update(false);
    };

    const bindMessage=()=>{
      const textarea=$("#c-msg",panel);
      const wrap=fieldWrap(textarea);
      const btn=$("[data-submit]",panel);

      const allOk=()=>{
        return isNameValid(state.name)
          && isEmailValid(state.email)
          && scheduleOk()
          && isMsgValid(state.message);
      };

      const update=(touched=true)=>{
        state.message=textarea.value||"";

        if(!state.message){
          setStateClass(wrap,"invalid",false);
        }else{
          const ok=isMsgValid(state.message);
          setStateClass(wrap,ok?"valid":"invalid",touched);
        }

        if(btn) btn.disabled=!allOk();
      };

      ["input","change","keyup","compositionend","blur"].forEach(evt=>{
        textarea.addEventListener(evt,()=>update(true));
      });

      update(false);
      requestAnimationFrame(()=>update(false));
    };

    const openEdit=(k)=>{
      returnTo=active;
      setActive(k,true);
    };

    feed.addEventListener("click",(e)=>{
      const item=e.target.closest("[data-edit]");
      if(!item) return;
      const k=item.getAttribute("data-edit");
      if(!k) return;
      openEdit(k);
    });

    feed.addEventListener("keydown",(e)=>{
      if(e.key!=="Enter" && e.key!==" ") return;
      const item=e.target.closest("[data-edit]");
      if(!item) return;
      e.preventDefault();
      const k=item.getAttribute("data-edit");
      if(!k) return;
      openEdit(k);
    });

    const renderPanel=()=>{
      if(active==="name"){
        panel.innerHTML=
          `<div class="c-card">`+
            `<label class="c-label" for="c-name">${escapeHtml(t.keyLabel.name)}</label>`+
            `<div class="c-field" data-field="name">`+
              `<input class="c-input" id="c-name" name="name" type="text" maxlength="100" autocomplete="name" placeholder="${escapeHtml(t.keyLabel.name)}" required value="${escapeHtml(state.name)}" />`+
              `<span class="c-status" aria-hidden="true"></span>`+
            `</div>`+
            `<button class="c-next" type="button" data-next>${escapeHtml(t.btnNext)}${ARROW_SVG}</button>`+
          `</div>`;

        bindTextField({
          key:"name",
          inputSel:"#c-name",
          normalize:(v)=>v,
          validFn:isNameValid
        });
        return;
      }

      if(active==="email"){
        panel.innerHTML=
          `<div class="c-card">`+
            `<label class="c-label" for="c-email">${escapeHtml(t.keyLabel.email)}</label>`+
            `<div class="c-field" data-field="email">`+
              `<input class="c-input" id="c-email" name="email" type="text" inputmode="email" maxlength="254" autocomplete="email" placeholder="${escapeHtml(t.keyLabel.email)}" required value="${escapeHtml(state.email)}" />`+
              `<span class="c-status" aria-hidden="true"></span>`+
            `</div>`+
            `<button class="c-next" type="button" data-next>${escapeHtml(t.btnNext)}${ARROW_SVG}</button>`+
          `</div>`;

        bindTextField({
          key:"email",
          inputSel:"#c-email",
          normalize:(v)=>String(v||"").trim(),
          setValidity:(input,v)=>{
            if(v && !isEmailValid(v)) input.setCustomValidity("invalid");
            else input.setCustomValidity("");
          },
          validFn:isEmailValid
        });
        return;
      }

      if(active==="schedule"){
        const showExtra=state.schedule_flexible==="no";
        panel.innerHTML=
          `<div class="c-card">`+
            `<fieldset class="c-fieldset">`+
              `<legend class="c-legend">${escapeHtml(t.scheduleLegend)}</legend>`+
              `<label class="c-chip"><input name="schedule_flexible" type="radio" value="yes" ${state.schedule_flexible==="yes"?"checked":""} />${escapeHtml(t.scheduleYes)}</label>`+
              `<label class="c-chip"><input name="schedule_flexible" type="radio" value="no" ${state.schedule_flexible==="no"?"checked":""} />${escapeHtml(t.scheduleNo)}</label>`+
              `<label class="c-chip"><input name="schedule_flexible" type="radio" value="unknown" ${state.schedule_flexible==="unknown"?"checked":""} />${escapeHtml(t.scheduleUnknown)}</label>`+
              `<div class="c-schedule" data-schedule-extra aria-hidden="${showExtra?"false":"true"}">`+
                `<p class="c-hint">${escapeHtml(t.scheduleHint)}</p>`+
                `<div class="c-row">`+
                  `<div class="c-col">`+
                    `<label class="c-label" for="c-from">${escapeHtml(t.scheduleFrom)}</label>`+
                    `<div class="c-field" data-field="from">`+
                      `<input class="c-input" id="c-from" name="schedule_from" type="date" value="${escapeHtml(state.schedule_from)}" ${showExtra?"required":""} />`+
                      `<span class="c-status" aria-hidden="true"></span>`+
                    `</div>`+
                  `</div>`+
                  `<div class="c-col">`+
                    `<label class="c-label" for="c-to">${escapeHtml(t.scheduleTo)}</label>`+
                    `<div class="c-field" data-field="to">`+
                      `<input class="c-input" id="c-to" name="schedule_to" type="date" value="${escapeHtml(state.schedule_to)}" ${showExtra?"required":""} />`+
                      `<span class="c-status" aria-hidden="true"></span>`+
                    `</div>`+
                  `</div>`+
                `</div>`+
              `</div>`+
            `</fieldset>`+
            `<button class="c-next" type="button" data-next>${escapeHtml(t.btnNext)}${ARROW_SVG}</button>`+
          `</div>`;

        bindSchedule();
        return;
      }

      panel.innerHTML=
        `<div class="c-card">`+
          `<label class="c-label" for="c-msg">${escapeHtml(t.keyLabel.message)}</label>`+
          `<div class="c-field" data-field="message">`+
            `<textarea class="c-textarea" id="c-msg" name="message" rows="6" minlength="10" maxlength="5000" placeholder="${escapeHtml(t.msgPlaceholder)}" required>${escapeHtml(state.message)}</textarea>`+
            `<span class="c-status" aria-hidden="true"></span>`+
          `</div>`+
          `<button class="c-next c-next--primary" type="submit" data-submit disabled>${escapeHtml(t.btnSubmit)}${ARROW_SVG}</button>`+
        `</div>`;

      bindMessage();
    };

    /* ----------------------------------------------------------
       Submit (TEST MODE + REAL MODE)
    ---------------------------------------------------------- */
    (() => {
      const CONTACT_ENDPOINT=form.action;
      const consent=form.querySelector('[data-privacy-consent]');
      const status=form.querySelector('[data-contact-status]');
      const siteKey=(form.dataset.turnstileSiteKey||"").trim();
      let widgetId;
      let sending=false;
      const showError=()=>{
        if(status) status.textContent=isEN
          ? "Unable to send. Check consent and verification, or email catchstudio25@gmail.com."
          : "전송할 수 없습니다. 동의와 봇 검증을 확인하거나 catchstudio25@gmail.com으로 문의해 주세요.";
      };
      const resetCaptcha=()=>{
        if(widgetId!==undefined && window.turnstile) window.turnstile.reset(widgetId);
      };
      const mountCaptcha=()=>{
        try { widgetId=window.turnstile.render(form.querySelector('[data-contact-turnstile]'), {
          sitekey:siteKey, action:'contact', language:isEN?'en':'ko',
          'error-callback':showError,
          'expired-callback':()=>{ resetCaptcha(); },
        }); } catch(_) { showError(); }
      };
      if(siteKey){
        if(window.turnstile) mountCaptcha();
        else {
          window.catchContactTurnstileReady=mountCaptcha;
          const script=document.createElement('script');
          script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?onload=catchContactTurnstileReady&render=explicit';
          script.async=true; script.defer=true; script.onerror=showError;
          document.head.appendChild(script);
        }
      }
      const qs=new URLSearchParams(location.search);
      const isTestMode=(qs.get("test")==="1");

      const DOTS_SVG=`<svg class="c-arrow" width="22" height="22" viewBox="0 0 22 22" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><circle cx="6" cy="11" r="1.8" fill="currentColor"/><circle cx="11" cy="11" r="1.8" fill="currentColor"/><circle cx="16" cy="11" r="1.8" fill="currentColor"/></svg>`;
      const CHECK_SVG=`<svg class="c-arrow" width="22" height="22" viewBox="0 0 22 22" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><path d="M9.1 15.3L4.7 10.9l1.4-1.4 3 3 6.8-6.8 1.4 1.4-8.2 8.2z" fill="currentColor"/></svg>`;

      const getSubmitBtn=()=>panel.querySelector("[data-submit]");

      const setBtnState=(mode)=>{
        const btn=getSubmitBtn();
        if(!btn) return;

        if(mode==="idle"){
          btn.disabled=false;
          btn.innerHTML=`${escapeHtml(t.btnSubmit)}${ARROW_SVG}`;
          btn.removeAttribute("aria-busy");
          btn.dataset.submitState="idle";
          return;
        }

        if(mode==="busy"){
          btn.disabled=true;
          btn.innerHTML=`${escapeHtml(t.btnSending)}${DOTS_SVG}`;
          btn.setAttribute("aria-busy","true");
          btn.dataset.submitState="busy";
          return;
        }

        if(mode==="done"){
          btn.disabled=true;
          btn.innerHTML=`${escapeHtml(t.btnDone)}${CHECK_SVG}`;
          btn.removeAttribute("aria-busy");
          btn.dataset.submitState="done";
        }
      };

      const makeModal=()=>{
        let overlay=document.querySelector("[data-contact-modal]");
        if(overlay) return overlay;

        overlay=document.createElement("div");
        overlay.className="contact-modal";
        overlay.setAttribute("data-contact-modal","");
        overlay.setAttribute("role","dialog");
        overlay.setAttribute("aria-modal","true");
        overlay.setAttribute("aria-label",t.modalAria);

        const card=document.createElement("div");
        card.className="contact-modal__card";

        card.innerHTML=
          `<h3 class="contact-modal__title">${escapeHtml(t.modalTitle)}</h3>`+
          `<p class="contact-modal__desc">${escapeHtml(t.modalDesc)}</p>`+
          `<div class="contact-modal__actions">`+
            `<button type="button" data-modal-cta class="c-next c-next--primary">${escapeHtml(t.modalCta)}${ARROW_SVG}</button>`+
          `</div>`;

        overlay.appendChild(card);
        document.body.appendChild(overlay);

        card.querySelector("[data-modal-cta]")?.addEventListener("click",()=>{
          lockScroll.off();
          location.href=isEN?"/en/":"/";
        });

        return overlay;
      };

      const openModal=()=>{
        const overlay=makeModal();
        lockScroll.on();
        overlay.classList.add("is-open");
      };

      const fail=()=>{
        resetCaptcha();
        showError();
        setBtnState("idle");
      };

      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        if(sending) return;
        if(!consent?.checked){ consent?.reportValidity(); showError(); return; }
        const ok0=isNameValid(state.name);
        const ok1=isEmailValid(state.email);
        const ok2=scheduleOk();
        const ok3=isMsgValid(state.message);

        if(!ok0||!ok1||!ok2||!ok3){
          e.preventDefault();
          if(!ok0) return setActive("name",true);
          if(!ok1) return setActive("email",true);
          if(!ok2) return setActive("schedule",true);
          return setActive("message",true);
        }

        e.preventDefault();
        setBtnState("busy");

        ensureHidden("name", state.name);
        ensureHidden("email", state.email);
        ensureHidden("schedule_flexible", state.schedule_flexible);
        ensureHidden("schedule_from", state.schedule_from);
        ensureHidden("schedule_to", state.schedule_to);

        if(isTestMode){
          const FAIL_RATE=0.0;
          const delay=900;

          setTimeout(()=>{
            const isFail=Math.random()<FAIL_RATE;
            if(isFail){
              fail();
              return;
            }
            setBtnState("done");
            openModal();
          }, delay);

          return;
        }

        sending=true;
        if(status) status.textContent="";
        try{
          if(!CONTACT_ENDPOINT || CONTACT_ENDPOINT.startsWith("__")) throw new Error('endpoint_missing');
          const token=siteKey && widgetId!==undefined && window.turnstile
            ? window.turnstile.getResponse(widgetId) : '';
          if(siteKey && !token) throw new Error('captcha_required');
          // Construct only the allowlisted fields; no Formspree fallback on any error.
          const fd=new URLSearchParams({
            name:state.name, email:state.email, message:state.message,
            schedule_flexible:state.schedule_flexible, schedule_from:state.schedule_from,
            schedule_to:state.schedule_to, _page:location.pathname, _lang:isEN?'en':'ko',
            _gotcha:form.querySelector('[name="_gotcha"]')?.value||'',
            consent:'yes', privacy_version:'2026-12-07',
          });
          if(token) fd.set('cf-turnstile-response',token);
          const res=await fetch(CONTACT_ENDPOINT,{
            method:"POST", body:fd, headers:{Accept:"application/json"},
            signal:AbortSignal.timeout(25000),
          });
          const result=await res.json();
          if(!res.ok || result.ok!==true) throw new Error('send_failed');
          setBtnState("done");
          openModal();
        }catch(_){
          fail();
        }finally{
          sending=false;
        }
      });
    })();

    /* ----------------------------------------------------------
       Auto scroll to contact-body start (once) - CUSTOM SMOOTH
    ---------------------------------------------------------- */
    (() => {
      if(prefersReduce) return;

      let doneOnce=false;

      const getHeaderH=()=>{
        const v=getComputedStyle(document.documentElement).getPropertyValue("--header-h").trim();
        const n=parseFloat(v);
        return Number.isFinite(n)?n:70;
      };

      const SCROLL_DURATION=2000;

      const smoothScrollTo=(targetY,duration)=>{
        const startY=window.scrollY;
        const dist=targetY-startY;
        const startT=performance.now();
        const ease=(t)=>t<.5 ? 4*t*t*t : 1-Math.pow(-2*t+2,3)/2;

        const step=(now)=>{
          const p=Math.min(1,(now-startT)/duration);
          window.scrollTo(0, startY + dist*ease(p));
          if(p<1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      };

      const run=async()=>{
        if(doneOnce) return;
        if(window.scrollY > 10) return;

        const target=document.querySelector(".contact-body");
        if(!target) return;

        const wait=(ms)=>new Promise(r=>setTimeout(r,ms));
        try{
          if(document.fonts && document.fonts.ready) await Promise.race([document.fonts.ready, wait(700)]);
          else await wait(200);
        }catch(_){}
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));

        const headerH=getHeaderH();
        const EXTRA=0;
        const rect=target.getBoundingClientRect();

        const scroller=document.scrollingElement || document.documentElement;
        const maxScroll=scroller.scrollHeight - window.innerHeight;

        let y=window.scrollY + rect.top - headerH - EXTRA;
        y=Math.max(0, Math.min(maxScroll, y));

        doneOnce=true;
        smoothScrollTo(y, SCROLL_DURATION);
      };

      if(document.readyState==="complete"){
        setTimeout(run, 480);
      }else{
        window.addEventListener("load", ()=>setTimeout(run, 480), {once:true});
      }
    })();

    renderPanel();
    renderFeed();
  };

  boot();
})();
