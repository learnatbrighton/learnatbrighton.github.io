/* Brighton admissions and aggregate visitor counter. */
(() => {
  'use strict';
  // Published Brighton Registration System web app URL.
  const ENDPOINT = "https://script.google.com/macros/s/AKfycbyb3M1TPN2G5jzUMLksjTsDg38CqvZb53vv7ykz-0t9hxCoUALWPZl85dK8XtKAoiOy/exec";
  const connected = /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(ENDPOINT);
  const $ = id => document.getElementById(id);
  const form = $('brighton-request-form');
  if (form) {
    const contact = $('request-contact-fields'), preferences = $('request-preference-fields');
    const expand = $('request-expand'), panel = $('request-preference-panel');
    const next = $('request-continue'), back = $('request-back'), submit = $('request-submit');
    const email = $('request-email'), confirmation = $('request-email-confirm');
    const feedback = $('request-feedback'), fallback = $('request-fallback');
    let stage = 1;
    if (connected) form.action = ENDPOINT;
    function message(text) {feedback.textContent = text || ''; feedback.hidden = !text;}
    function matchEmail() {
      const a=email.value.trim().toLowerCase(), b=confirmation.value.trim().toLowerCase();
      confirmation.setCustomValidity(b && a !== b ? 'The email addresses must match.' : '');
    }
    [email,confirmation].forEach(e=>e.addEventListener('input',matchEmail));
    function validateContact() {
      matchEmail();
      for(const field of contact.querySelectorAll('input')) {
        if(field.value && field.value.trim()==='' && field.required) {
          field.setCustomValidity('Please enter a name.');
          field.addEventListener('input',()=>field.setCustomValidity(''),{once:true});
        }
        if(!field.reportValidity()) return false;
      }
      return true;
    }
    function render(to, focus=true) {
      stage=to;
      const second=stage===2;
      // Keep form values enabled for submission; first panel is hidden on stage 2.
      contact.hidden=second;
      panel.hidden=!second; preferences.disabled=!second;
      expand.setAttribute('aria-expanded',String(second));
      $('request-step-one').toggleAttribute('aria-current',!second);
      $('request-step-two').toggleAttribute('aria-current',second);
      $(second?'request-step-two':'request-step-one').setAttribute('aria-current','step');
      next.hidden=second;back.hidden=!second;submit.hidden=!second;
      submit.disabled=!connected;
      fallback.hidden=connected || !second;
      message(second&&!connected?'Online requests are not yet connected. Please contact Brighton on WhatsApp.':'');
      if(focus) (second?$('request-age'):$('request-first')).focus();
    }
    function advance() { if(validateContact()) render(2); }
    expand.addEventListener('click',()=>stage===1?advance():render(1));
    next.addEventListener('click',advance);
    back.addEventListener('click',()=>render(1));
    form.addEventListener('submit',e=>{
      if(stage!==2){e.preventDefault();advance();return;}
      if(!connected){e.preventDefault();message('Online requests are not yet connected. Please contact Brighton on WhatsApp.');return;}
      // The browser performs a normal POST to the school's Apps Script (not a URL query).
      matchEmail();
      if(!email.validity.valid||!confirmation.validity.valid){e.preventDefault();render(1);validateContact();return;}
      submit.disabled=true;submit.textContent='Sending…';
    });
    $('request-privacy-link').addEventListener('click',e=>{e.preventDefault();$('request-privacy').open=true;$('request-privacy').scrollIntoView({block:'nearest'});});
    document.addEventListener('brighton-level-result',e=>{
      const level=$('request-level');
      if(level && !level.value){
        const value=e.detail?.level==='Starter'?'Starter / Pre-A1':e.detail?.level;
        if([...level.options].some(x=>x.value===value))level.value=value;
      }
    });
    render(1,false);
  }
  // No fake count or personal data in the JSONP request. A browser session is counted at most once
  // while the server's short-lived deduplication token is cached.
  const count=$('brighton-visit-count'),status=$('brighton-visit-status');
  if(!count||!status||!connected)return;
  status.textContent='Loading counter…';
  let sessionId;
  try {
    sessionId=sessionStorage.getItem('brighton-visit-session');
    if(!sessionId){sessionId=crypto.randomUUID();sessionStorage.setItem('brighton-visit-session',sessionId);}
  }catch(_){sessionId=crypto.randomUUID();}
  let done=false;
  const script=document.createElement('script');
  const timer=setTimeout(()=>{if(!done){done=true;status.textContent='Counter unavailable';script.remove();}},12000);
  window.brightonVisitResult=function(result){
    if(done)return;
    done=true;clearTimeout(timer);script.remove();
    if(result && Number.isSafeInteger(result.count) && result.count>=0){
      count.textContent=new Intl.NumberFormat('en').format(result.count);
      status.textContent='Since counter activation';
    }else status.textContent='Counter unavailable';
  };
  script.onerror=()=>{if(!done){done=true;clearTimeout(timer);status.textContent='Counter unavailable';script.remove();}};
  script.src=ENDPOINT+'?action=visit&callback=brightonVisitResult&session='+encodeURIComponent(sessionId)+'&t='+Date.now();
  document.head.appendChild(script);
})();
