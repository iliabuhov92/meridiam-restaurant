/* Preview page: shared panorama entry, independent menu and local demo reservations. */
const $=s=>document.querySelector(s);
const frame=$('#tour-frame'),page=$('#page'),hero=$('.hero'),motion=$('#motion'),back=$('#tour-return');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let paused=reduced.matches,visibleHero=true,visibleInvite=false,ready=false,failed=false,mode='home',entry=0,lastTrigger=null,savedScroll=0,pendingTimer=0;
const post=(type,extra={})=>frame.contentWindow?.postMessage({type:'meridiam:'+type,...extra},location.origin);
const tourURL=view=>new URL('../panorama-tour/?view='+encodeURIComponent(view),location.href);
function syncMotion(){
 document.querySelectorAll('[data-motion]').forEach(b=>{b.setAttribute('aria-pressed',String(paused));b.setAttribute('aria-label',paused?'Включить анимацию':'Приостановить анимацию');b.firstElementChild.textContent=paused?'▷':'Ⅱ'});
 post('motion',{paused:paused||reduced.matches||document.hidden||(!visibleHero&&!visibleInvite&&mode==='home')});
}
new IntersectionObserver(([e])=>{visibleHero=e.isIntersecting;syncMotion()},{threshold:.05}).observe(hero);
new IntersectionObserver(([e])=>{visibleInvite=e.isIntersecting;syncMotion()},{threshold:.15}).observe($('#explore'));
document.querySelectorAll('[data-motion]').forEach(b=>b.addEventListener('click',()=>{paused=!paused;syncMotion()}));
reduced.addEventListener('change',()=>{paused=reduced.matches;syncMotion()});
document.addEventListener('visibilitychange',syncMotion);
function urlFor(view){const u=new URL(location.href);view?u.searchParams.set('tour',view):u.searchParams.delete('tour');return u}
function begin(view,push=true){
 if(push)history.pushState({previewTour:true},'',urlFor(view));
 mode='entering';page.inert=true;document.body.classList.add('entering');
 post('enter',{view,instant:reduced.matches||savedScroll>innerHeight*.2});
 clearTimeout(pendingTimer);pendingTimer=setTimeout(()=>{if(mode==='entering')location.assign(tourURL(view))},10000);
}
async function openTour(view,trigger,push=true){
 if(mode!=='home')return;
 lastTrigger=trigger||$('[data-tour]');savedScroll=scrollY;
 if(failed){location.assign(tourURL(view));return}
 const token=++entry;mode='waiting';lastTrigger.setAttribute('aria-busy','true');
 const start=performance.now();while(!ready&&!failed&&performance.now()-start<5000){await new Promise(r=>setTimeout(r,80));if(token!==entry)return}
 if(!ready){location.assign(tourURL(view));return}begin(view,push);
}
function returnHome(){
 ++entry;clearTimeout(pendingTimer);mode='home';page.inert=false;frame.inert=true;frame.setAttribute('aria-hidden','true');
 document.body.classList.remove('entering','touring');back.hidden=true;lastTrigger?.removeAttribute('aria-busy');
 post('preview');syncMotion();if(tables.length)updateTables();document.title='Меридиам — ваш вечер начинается здесь';
 window.scrollTo({top:savedScroll,behavior:'instant'});lastTrigger?.focus({preventScroll:true});
}
function goBack(){if(history.state?.previewTour)history.back();else{history.replaceState(null,'',urlFor(null));returnHome()}}
window.addEventListener('message',e=>{
 if(e.source!==frame.contentWindow||e.origin!==location.origin)return;
 const m=e.data||{};
 if(m.type==='meridiam:ready'){
  ready=true;failed=false;document.body.classList.add('preview-ready');syncMotion();
  const view=new URLSearchParams(location.search).get('tour');if(view&&mode==='home')openTour(view,null,false);
 }else if(m.type==='meridiam:failed'){failed=true;ready=false;document.body.classList.remove('preview-ready')}
 else if(m.type==='meridiam:entered'){
  clearTimeout(pendingTimer);mode='tour';document.body.classList.remove('entering');document.body.classList.add('touring');frame.inert=false;frame.removeAttribute('aria-hidden');back.hidden=false;lastTrigger?.removeAttribute('aria-busy');post('focus');history.replaceState(history.state,'',urlFor(m.view));document.title='Меридиам · Прогулка';
 }else if(m.type==='meridiam:view'&&mode==='tour')history.replaceState(history.state,'',urlFor(m.view));
 else if(m.type==='meridiam:home')goBack();
});
frame.addEventListener('load',()=>post('ping'));
document.querySelectorAll('[data-tour]').forEach(a=>a.addEventListener('click',e=>{if(e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();openTour(a.dataset.tour,a)}));
back.addEventListener('click',goBack);
window.addEventListener('popstate',()=>{const view=new URLSearchParams(location.search).get('tour');if(view){if(mode==='home')openTour(view,null,false);else if(ready)begin(view,false)}else if(mode!=='home')returnHome()});
window.addEventListener('pointermove',e=>{if(mode==='home'&&visibleHero&&!paused&&!reduced.matches&&matchMedia('(hover:hover)').matches)post('pointer',{x:e.clientX/innerWidth-.5,y:e.clientY/innerHeight-.5})},{passive:true});
document.addEventListener('mouseleave',()=>post('pointer',{x:0,y:0}));

const menu=$('#menu-dialog'),search=$('#menu-search'),filters=$('#menu-filters'),items=$('#menu-items');
let dishes=[],category='Все блюда',menuLoaded=false;
const money=n=>new Intl.NumberFormat('ru-RU',{style:'currency',currency:'RUB',maximumFractionDigits:0}).format(n);
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function renderMenu(){
 const q=search.value.trim().toLocaleLowerCase('ru-RU').replaceAll('ё','е');
 const visible=dishes.filter(d=>(category==='Все блюда'||category===d.category)&&`${d.name} ${d.description}`.toLocaleLowerCase('ru-RU').replaceAll('ё','е').includes(q));
 filters.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.category===category)));
 items.innerHTML=visible.length?visible.map(d=>`<article class="menu-item"><img src="${escape(d.imageURL)}" alt="${escape(d.name)}"><h3>${escape(d.name)}</h3><p>${escape(d.description)}</p><strong>${money(d.price)}</strong></article>`).join(''):'<p role="status">Блюда не найдены. Измените запрос или выберите другую категорию.</p>';
}
async function loadMenu(){
 if(menuLoaded)return;
 try{const url=new URL('../panorama-tour/menu.json',location.href),response=await fetch(url);if(!response.ok)throw Error('Menu unavailable');const data=await response.json();dishes=data.dishes.map(d=>({...d,imageURL:new URL(d.image,url).href}));filters.innerHTML=['Все блюда',...new Set(dishes.map(d=>d.category))].map(c=>`<button type="button" data-category="${escape(c)}" aria-pressed="${c===category}">${escape(c)}</button>`).join('');menuLoaded=true;renderMenu()}
 catch{items.innerHTML='<p role="status">Не удалось загрузить блюда. Можно скачать меню в PDF или открыть меню позже.</p>'}
}
document.querySelectorAll('[data-menu]').forEach(b=>b.addEventListener('click',()=>{menu.showModal();loadMenu()}));
menu.querySelector('.close').addEventListener('click',()=>menu.close());
menu.addEventListener('click',e=>{if(e.target!==menu)return;const r=menu.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)menu.close()});
search.addEventListener('input',renderMenu);
filters.addEventListener('click',e=>{const b=e.target.closest('button');if(b){category=b.dataset.category;renderMenu()}});
$('#menu-to-book').addEventListener('click',()=>{menu.close();$('#booking').scrollIntoView({behavior:reduced.matches?'instant':'smooth'});$('#date').focus({preventScroll:true})});

const form=$('#quick-booking'),date=$('#date'),time=$('#time'),guests=$('#guests'),zone=$('#zone'),table=$('#table'),availability=$('#availability'),confirm=$('#confirm'),receipt=$('#receipt');
let tables=[],ownBookingId=null;
const key='meridiam-photo-bookings';
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Moscow',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
date.min=date.value=today();
function stored(){try{const a=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(a)?a:[]}catch{return []}}
function tableZone(t){return t.id.startsWith('Т')?'terrace':t.id.startsWith('V')?'vip':'hall'}
const zoneNames={terrace:'Терраса',hall:'Основной зал',vip:'VIP-зал'};
function occupied(t){return stored().some(b=>b.table===t.id&&b.date===date.value&&b.time===time.value)}
function validDate(){date.min=today();return /^\d{4}-\d{2}-\d{2}$/.test(date.value)&&date.value>=date.min}
function updateTables(){
 const previous=table.value,valid=validDate();
 const candidates=tables.filter(t=>t.seats>=Number(guests.value)&&(zone.value==='all'||tableZone(t)===zone.value));
 table.replaceChildren();
 candidates.forEach(t=>{const option=new Option(`${t.id} · ${zoneNames[tableZone(t)]} · до ${t.seats} гостей${occupied(t)?' · занят':''}`,t.id);option.disabled=occupied(t);table.add(option)});
 const old=[...table.options].find(o=>o.value===previous&&!o.disabled),first=[...table.options].find(o=>!o.disabled);
 table.value=(old||first)?.value||'';
 if(!candidates.length)table.add(new Option('Нет столов для этой компании',''));
 confirm.disabled=!valid||!table.value;
 availability.textContent=!valid?'Выберите сегодняшнюю или будущую дату.':!candidates.length?'В этой зоне нет стола нужной вместимости. Выберите VIP-зал или уменьшите число гостей.':!table.value?'На это время столов нет. Попробуйте другое время или дату.':'Стол доступен · демонстрационные данные';
}
for(const el of [date,time,guests,zone])el.addEventListener('change',()=>{receipt.hidden=true;updateTables()});
form.addEventListener('submit',e=>{
 e.preventDefault();if(!form.reportValidity())return;
 const selected=tables.find(t=>t.id===table.value);
 if(!selected||!validDate()||occupied(selected)||selected.seats<Number(guests.value)){updateTables();return}
 const booking={id:"preview-"+crypto.randomUUID(),table:selected.id,date:date.value,time:time.value,guests:Number(guests.value),preorder:{}};
 try{const all=stored();all.push(booking);localStorage.setItem(key,JSON.stringify(all));ownBookingId=booking.id;$('#cancel-demo').hidden=false;$('#receipt-message').textContent=`Тестовая бронь сохранена: ${booking.table} · ${booking.date.split('-').reverse().join('.')} · ${booking.time} · гостей: ${booking.guests}. Заявка ресторану не отправлена.`}
 catch{$('#cancel-demo').hidden=true;$('#receipt-message').textContent='Браузер не разрешил сохранить тестовую бронь. Попробуйте изменить настройки хранения.'}
 receipt.hidden=false;updateTables();
});
$('#cancel-demo').addEventListener('click',()=>{if(!ownBookingId)return;try{localStorage.setItem(key,JSON.stringify(stored().filter(b=>b.id!==ownBookingId)));ownBookingId=null;$('#cancel-demo').hidden=true;$('#receipt-message').textContent='Тестовая бронь отменена.';updateTables()}catch{$('#receipt-message').textContent='Не удалось отменить тестовую бронь: доступ к хранилищу ограничен.'}});
window.addEventListener('storage',e=>{if(e.key===key)updateTables()});
document.querySelectorAll('[data-book-zone]').forEach(b=>b.addEventListener('click',()=>{zone.value=b.dataset.bookZone;receipt.hidden=true;updateTables();$('#booking').scrollIntoView({behavior:reduced.matches?'instant':'smooth'});date.focus({preventScroll:true})}));
fetch('../panorama-tour/scene.json').then(r=>{if(!r.ok)throw Error('Scene unavailable');return r.json()}).then(s=>{tables=s.tables;updateTables()}).catch(()=>{availability.textContent='Не удалось загрузить столы. Обновите страницу или откройте план в прогулке.';confirm.disabled=true});
syncMotion();
