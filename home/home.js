const motion=document.querySelector('#motion'),frame=document.querySelector('#tour-frame'),enter=document.querySelector('.enter');
const preference=matchMedia('(prefers-reduced-motion: reduce)'),pointer=matchMedia('(hover: hover) and (pointer: fine)');
const homeUI=[...document.querySelectorAll('.header,.intro,.footer,.skip')];
let paused=preference.matches,previewReady=false,previewFailed=false,entering=false,touring=false,entryRequest=0;
let waiters=[];
function postTour(type,extra={}){frame.contentWindow?.postMessage({type:'meridiam:'+type,...extra},location.origin)}
function update(){
 document.body.classList.toggle('paused',paused);motion.setAttribute('aria-pressed',String(paused));
 const label=paused?'Включить анимацию':'Приостановить анимацию';motion.setAttribute('aria-label',label);motion.title=label;postTour('motion',{paused});
}
function setHomeInert(value){homeUI.forEach(e=>e.inert=value)}
function addressFor(view){const u=new URL(location.href);view?u.searchParams.set('tour',view):u.searchParams.delete('tour');return u}
function begin(view,{push=false,instant=false}={}){
 entering=true;touring=false;setHomeInert(true);document.body.classList.add('entering');
 if(push)history.pushState({meridiamEntry:true},'',addressFor(view));
 postTour('enter',{view,instant:instant||preference.matches});
}
function returnHome(){
 ++entryRequest;entering=touring=false;setHomeInert(false);frame.inert=true;frame.setAttribute('aria-hidden','true');
 document.body.classList.remove('entering','touring');enter.removeAttribute('aria-busy');document.title='МЕРИДИАМ — ваш вечер начинается здесь';
 postTour('preview');update();enter.focus({preventScroll:true});
}
function waitForPreview(){
 if(previewReady||previewFailed)return Promise.resolve(previewReady);
 return new Promise(resolve=>{const timer=setTimeout(()=>{waiters=waiters.filter(fn=>fn!==done);resolve(false)},5000);function done(ok){clearTimeout(timer);resolve(ok)}waiters.push(done)});
}
window.addEventListener('message',e=>{
 if(e.source!==frame.contentWindow||e.origin!==location.origin)return;
 const m=e.data||{};
 if(m.type==='meridiam:ready'){
  previewReady=true;previewFailed=false;document.body.classList.add('preview-ready');update();
  const pending=waiters;waiters=[];pending.forEach(fn=>fn(true));
  const view=new URLSearchParams(location.search).get('tour');if(view&&!entering&&!touring)begin(view,{instant:true});
 }else if(m.type==='meridiam:failed'){
  previewFailed=true;previewReady=false;document.body.classList.remove('preview-ready');const pending=waiters;waiters=[];pending.forEach(fn=>fn(false));
  if(entering)location.assign(enter.href);
 }else if(m.type==='meridiam:entered'){
  entering=false;touring=true;document.body.classList.remove('entering');document.body.classList.add('touring');
  frame.inert=false;frame.removeAttribute('aria-hidden');enter.removeAttribute('aria-busy');postTour('focus');
  document.title='МЕРИДИАМ · Интерактивная прогулка';history.replaceState(history.state,'',addressFor(m.view));
 }else if(m.type==='meridiam:view'&&(entering||touring))history.replaceState(history.state,'',addressFor(m.view));
 else if(m.type==='meridiam:home'){
  if(history.state?.meridiamEntry)history.back();else{history.replaceState(null,'',addressFor(null));returnHome()}
 }
});
frame.addEventListener('load',()=>postTour('ping'));
enter.addEventListener('click',async e=>{
 if(e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||previewFailed)return;
 e.preventDefault();if(entering)return;
 const token=++entryRequest;entering=true;enter.setAttribute('aria-busy','true');
 const ready=await waitForPreview();if(token!==entryRequest)return;
 if(!ready){location.assign(enter.href);return}
 begin('terrace',{push:true});
});
window.addEventListener('popstate',()=>{
 const view=new URLSearchParams(location.search).get('tour');
 if(view){if(previewReady)begin(view,{instant:true})}else returnHome();
});
motion.addEventListener('click',()=>{paused=!paused;update()});
preference.addEventListener('change',()=>{paused=preference.matches;update()});
window.addEventListener('pointermove',e=>{
 if(paused||preference.matches||!pointer.matches||entering||touring)return;
 const x=e.clientX/innerWidth-.5,y=e.clientY/innerHeight-.5;
 document.documentElement.style.setProperty('--mx',`${x*-9}px`);document.documentElement.style.setProperty('--my',`${y*-6}px`);postTour('pointer',{x,y});
},{passive:true});
document.addEventListener('mouseleave',()=>{document.documentElement.style.setProperty('--mx','0px');document.documentElement.style.setProperty('--my','0px');postTour('pointer',{x:0,y:0})});
document.addEventListener('visibilitychange',()=>{document.body.classList.toggle('page-hidden',document.hidden);postTour('motion',{paused:paused||document.hidden})});
window.addEventListener('pageshow',e=>{if(e.persisted){entering=false;enter.removeAttribute('aria-busy');postTour('ping')}});
update();
