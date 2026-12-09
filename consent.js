/* V86: Basic Consent Mode — bez pobierania tagów Google przed zgodą. */
(()=>{'use strict';
 const KEY='kamyk_consent_v1',GA='G-499ZNBDBCK';
 let state=null, tagStarted=false, lastFocus=null;
 const $=(q)=>document.querySelector(q);
 const panel=$('#cookie-panel'), settings=$('#cookie-settings'), back=$('#cookie-backdrop'), pref=$('#cookie-analytics'), status=$('#cookie-current-choice');
 const valid=v=>v==='accepted'||v==='rejected';
 const read=()=>{try{const d=JSON.parse(localStorage.getItem(KEY)||'null');return d&&d.version===1&&valid(d.analytics)?d.analytics:null;}catch(e){return null;}};
 const store=v=>{try{localStorage.setItem(KEY,JSON.stringify({version:1,analytics:v,updated:new Date().toISOString()}));}catch(e){/* zgoda działa także bez pamięci lokalnej */}};
 function cleanGoogleCookies(){
   ['_ga','_gid','_gat','_ga_'+GA.slice(2)].forEach(n=>{
     ['','; domain='+location.hostname,'; domain=.'+location.hostname.replace(/^www\./,'')].forEach(domain=>{
       document.cookie=encodeURIComponent(n)+'=; Max-Age=0; path=/; SameSite=Lax'+domain;
     });
   });
 }
 function startAnalytics(){
   if(tagStarted||state!=='accepted')return;
   tagStarted=true;
   window.dataLayer=window.dataLayer||[];
   window.gtag=window.gtag||function(){window.dataLayer.push(arguments);};
   window.gtag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
   window.gtag('consent','update',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
   window.gtag('js',new Date());
   window.gtag('config',GA,{allow_google_signals:false,allow_ad_personalization_signals:false});
   const s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(GA);s.dataset.consentLoaded='true';document.head.appendChild(s);
 }
 function hidePanels(){
   panel.hidden=true;settings.hidden=true;back.hidden=true;document.body.classList.remove('cookie-dialog-open');
   if(lastFocus&&document.contains(lastFocus)){lastFocus.focus();}lastFocus=null;
 }
 function showPanel(){panel.hidden=false;settings.hidden=true;back.hidden=true;document.body.classList.remove('cookie-dialog-open');}
 function openSettings(){
   lastFocus=document.activeElement;
   pref.checked=(state==='accepted');
   if(status) status.textContent=state==='accepted'?'Analityczne: zaakceptowane':state==='rejected'?'Analityczne: odrzucone':'Analityczne: brak decyzji';
   panel.hidden=true;back.hidden=false;settings.hidden=false;document.body.classList.add('cookie-dialog-open');
   $('#cookie-save')?.focus();
 }
 function choose(v){
   if(!valid(v))return;
   const before=state;state=v;store(v);hidePanels();
   if(v==='accepted')startAnalytics();
   if(v==='rejected' && (before==='accepted'||tagStarted)){
     if(typeof window.gtag==='function')window.gtag('consent','update',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
     cleanGoogleCookies();
     // Strona jest odświeżana, aby skrypt analityczny nie działał po wycofaniu zgody.
     location.reload();
   }
 }
 state=read();
 if(state==='accepted')startAnalytics(); else if(state===null)showPanel();
 $('#cookie-accept')?.addEventListener('click',()=>choose('accepted'));
 $('#cookie-reject')?.addEventListener('click',()=>choose('rejected'));
 $('#cookie-preferences')?.addEventListener('click',openSettings);
 document.querySelectorAll('[data-cookie-settings]').forEach(x=>x.addEventListener('click',openSettings));
 $('#cookie-save')?.addEventListener('click',()=>choose(pref.checked?'accepted':'rejected'));
 $('#cookie-settings-reject')?.addEventListener('click',()=>choose('rejected'));
 $('#cookie-settings-accept')?.addEventListener('click',()=>choose('accepted'));
 $('#cookie-close')?.addEventListener('click',()=>{if(state!==null)hidePanels();else choose('rejected');});
 document.addEventListener('keydown',e=>{
   if(settings.hidden)return;
   if(e.key==='Escape'){e.preventDefault();if(state!==null)hidePanels();else choose('rejected');}
   if(e.key==='Tab'){
     const focusables=[...settings.querySelectorAll('button:not([disabled]),input:not([disabled]),a[href]')].filter(el=>el.offsetParent!==null);
     if(!focusables.length)return;
     const i=focusables.indexOf(document.activeElement);
     if(e.shiftKey && (i<=0)){e.preventDefault();focusables[focusables.length-1].focus();}
     if(!e.shiftKey && i===focusables.length-1){e.preventDefault();focusables[0].focus();}
   }
 });
 // Zliczamy intencję kontaktu, a nie wykonane połączenie ani rezerwację.
 function event(name){if(state==='accepted' && typeof window.gtag==='function')window.gtag('event',name,{transport_type:'beacon'});}
 document.addEventListener('click',e=>{
   const link=e.target.closest('a[href]');if(!link)return;
   const href=link.getAttribute('href')||'';
   if(/^tel:/i.test(href))event('click_phone');
   else if(/^mailto:/i.test(href))event('click_email');
   else if(/^https:\/\/(?:wa\.me|api\.whatsapp\.com|web\.whatsapp\.com)\//i.test(href))event('click_whatsapp');
 },true);
 document.getElementById('inquiry-form')?.addEventListener('submit',e=>{
   const form=e.currentTarget,arrival=form.querySelector('[name="date"]')?.value,departure=form.querySelector('[name="departure"]')?.value;
   if(arrival&&departure&&departure>arrival)event('click_whatsapp');
 },true);
})();
