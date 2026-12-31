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
    // Each selected one-hour slot belongs to one day. Keep the selection when changing days or steps.
    const days=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
    const weekdays=['09:00–10:00','10:00–11:00','11:00–12:00','15:00–16:00','16:00–17:00','17:00–18:00','18:00–19:00','19:00–20:00'];
    const weekends=['07:00–08:00','08:00–09:00','09:00–10:00','10:00–11:00','11:00–12:00','12:00–13:00'];
    const dayTabs=[...$('request-day-tabs').querySelectorAll('button[data-day]')];
    const slots=$('request-time-slots'), scheduleInput=$('request-schedule');
    const summary=$('request-weekly-summary'), weeklyHours=$('request-weekly-hours');
    const selected=Object.fromEntries(days.map(day=>[day,new Set()]));
    let activeDay=days[0];
    const allowedFor=day=>days.indexOf(day)<5?weekdays:weekends;
    function clockLabel(time) {
      const [hour,minute]=time.split(':').map(Number);
      return (hour%12||12)+':'+String(minute).padStart(2,'0')+(hour<12?' AM':' PM');
    }
    function slotLabel(slot) {return slot.split('–').map(clockLabel).join(' – ');}
    function updateSchedule() {
      const chosen={};let total=0;
      summary.replaceChildren();
      for(const day of days) {
        const values=allowedFor(day).filter(slot=>selected[day].has(slot));
        if(!values.length)continue;
        chosen[day]=values;
        total+=values.length;
        const li=document.createElement('li');
        const name=document.createElement('strong');
        name.textContent=day+' ('+values.length+' h): ';
        li.append(name,document.createTextNode(values.map(slotLabel).join(', ')));
        summary.append(li);
      }
      weeklyHours.textContent=total+' h';
      scheduleInput.value=total?JSON.stringify(chosen):'';
      for(const button of dayTabs){
        const day=button.dataset.day, hours=selected[day].size;
        button.setAttribute('aria-pressed',String(day===activeDay));
        button.classList.toggle('has-slots',hours>0);
        button.textContent=day.slice(0,3)+(hours?' · '+hours:'');
        button.setAttribute('aria-label',day+(hours?', '+hours+' hours selected':', no hours selected'));
      }
      return total;
    }
    function showDay(day) {
      activeDay=day;
      $('request-active-day').textContent=day;
      slots.replaceChildren();
      for(const slot of allowedFor(day)) {
        const button=document.createElement('button');
        button.type='button';button.className='request-slot';
        button.textContent=slotLabel(slot);
        button.setAttribute('aria-pressed',String(selected[day].has(slot)));
        button.addEventListener('click',()=>{
          if(selected[day].has(slot))selected[day].delete(slot);else selected[day].add(slot);
          button.setAttribute('aria-pressed',String(selected[day].has(slot)));
          updateSchedule();
          if(scheduleInput.value && feedback.textContent==='Please select at least one preferred time slot.')message('');
        });
        slots.append(button);
      }
      updateSchedule();
    }
    dayTabs.forEach(button=>button.addEventListener('click',()=>showDay(button.dataset.day)));
    showDay(activeDay);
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
      if(!updateSchedule()){e.preventDefault();message('Please select at least one preferred time slot.');dayTabs.find(b=>b.dataset.day===activeDay).focus();return;}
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
  // One JSONP request updates both the header and the footer. No duplicate visitor increment.
  const counters=[$('brighton-visit-count-top'),$('brighton-visit-count')].filter(Boolean);
  const statuses=[$('brighton-visit-status-top'),$('brighton-visit-status')].filter(Boolean);
  function counterStatus(value){statuses.forEach(el=>{el.textContent=value;});}
  if(!counters.length||!connected){counterStatus('Counter not connected');return;}
  counterStatus('Loading counter…');
  let sessionId;
  try {
    sessionId=sessionStorage.getItem('brighton-visit-session');
    if(!sessionId){sessionId=crypto.randomUUID();sessionStorage.setItem('brighton-visit-session',sessionId);}
  }catch(_){sessionId=crypto.randomUUID();}
  let done=false;
  const script=document.createElement('script');
  const timer=setTimeout(()=>{if(!done){done=true;counterStatus('Counter unavailable');script.remove();}},12000);
  window.brightonVisitResult=function(result){
    if(done)return;
    done=true;clearTimeout(timer);script.remove();
    if(result && Number.isSafeInteger(result.count) && result.count>=0){
      counters.forEach(el=>{el.textContent=new Intl.NumberFormat('en').format(result.count);});
      counterStatus('Since counter activation');
    }else counterStatus('Counter unavailable');
  };
  script.onerror=()=>{if(!done){done=true;clearTimeout(timer);counterStatus('Counter unavailable');script.remove();}};
  script.src=ENDPOINT+'?action=visit&callback=brightonVisitResult&session='+encodeURIComponent(sessionId)+'&t='+Date.now();
  document.head.appendChild(script);
})();
