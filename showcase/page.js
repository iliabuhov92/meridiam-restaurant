import {createFloorplan} from '../panorama-tour/floorplan.js?v=14';
/* Preview page: shared panorama entry, independent menu and local demo reservations. */
const $=s=>document.querySelector(s);
history.scrollRestoration='auto';
const frame=$('#tour-frame'),page=$('#page'),hero=$('.hero'),motion=$('#motion'),back=$('#tour-return');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let paused=reduced.matches,ready=false,failed=false,mode='home',entry=0,lastTrigger=null,savedScroll=0,pendingTimer=0;
let frameStarted=false;
function startFrame(){if(!frameStarted){frameStarted=true;frame.src=frame.dataset.src}}
const post=(type,extra={})=>frame.contentWindow?.postMessage({type:'meridiam:'+type,...extra},location.origin);
const tourURL=view=>new URL('../panorama-tour/?view='+encodeURIComponent(view)+'&v=19',location.href);
function syncMotion(){
 document.documentElement.classList.toggle('motion-paused',paused||reduced.matches);
 document.querySelectorAll('[data-motion]').forEach(b=>{b.setAttribute('aria-pressed',String(paused));b.setAttribute('aria-label',paused?'Включить анимацию':'Отключить анимацию');b.firstElementChild.textContent=paused?'▷':'Ⅱ'});
 // The presentation uses its own images. Its hidden panorama must never render in the background.
 post('motion',{paused:paused||reduced.matches||document.hidden||(mode!=='tour'&&mode!=='entering')});
}
document.querySelectorAll('[data-motion]').forEach(b=>b.addEventListener('click',()=>{paused=!paused;syncMotion();window.dispatchEvent(new Event('meridiam:motion-change'))}));
reduced.addEventListener('change',()=>{paused=reduced.matches;syncMotion();window.dispatchEvent(new Event('meridiam:motion-change'))});
document.addEventListener('visibilitychange',syncMotion);
function urlFor(view){const u=new URL(location.href);view?u.searchParams.set('tour',view):u.searchParams.delete('tour');return u}
function begin(view,push=true){
 offer.hidden=true;if(push)history.pushState({previewTour:true},'',urlFor(view));
 mode='entering';syncMotion();page.inert=true;document.body.classList.add('entering');
 post('enter',{view,instant:reduced.matches||savedScroll>innerHeight*.2});
 clearTimeout(pendingTimer);pendingTimer=setTimeout(()=>{if(mode==='entering')location.assign(tourURL(view))},10000);
}
async function openTour(view,trigger,push=true){
 if(mode!=='home')return;
 startFrame();
 window.dispatchEvent(new Event('meridiam:stop-scroll'));
 lastTrigger=trigger||$('[data-tour]');savedScroll=scrollY;
 if(failed){location.assign(tourURL(view));return}
 const token=++entry;mode='waiting';lastTrigger.setAttribute('aria-busy','true');
 if(!ready)$('#tour-loading').showModal();
 const start=performance.now();while(!ready&&!failed&&performance.now()-start<20000){await new Promise(r=>setTimeout(r,80));if(token!==entry)return}
 $('#tour-loading').close();
 if(!ready){location.assign(tourURL(view));return}begin(view,push);
}
import {invitation} from '../panorama-tour/experience.js?v=19';
const offer=document.querySelector('#tour-offer');
let discussOnReturn=false,offered=false;
function discussProject(){
 offer.hidden=true;
 window.dispatchEvent(new Event('meridiam:stop-scroll'));
 document.querySelector('#contact').scrollIntoView({block:'start',behavior:'instant'});
 document.querySelector('#contact-method').focus({preventScroll:true});
}
offer.firstElementChild.onclick=discussProject;
offer.lastElementChild.onclick=()=>{offer.hidden=true};
if(location.hash==='#contact')window.addEventListener('load',()=>requestAnimationFrame(discussProject),{once:true});
function returnHome(){
 ++entry;clearTimeout(pendingTimer);mode='home';page.inert=false;frame.inert=true;frame.setAttribute('aria-hidden','true');
 document.body.classList.remove('entering','touring','tour-dialog');back.hidden=true;lastTrigger?.removeAttribute('aria-busy');
 post('preview');syncMotion();if(tables.length)updateTables();document.title='Меридиам — сайты, которые передают атмосферу ресторана';
 window.scrollTo({top:savedScroll,behavior:'instant'});lastTrigger?.focus({preventScroll:true});
 if(discussOnReturn){discussOnReturn=false;offered=true;requestAnimationFrame(discussProject)}
 else if(!offered){offer.hidden=false;offered=true}
}
function goBack(){if(history.state?.previewTour)history.back();else{history.replaceState(null,'',urlFor(null));returnHome()}}
window.addEventListener('message',e=>{
 if(e.source!==frame.contentWindow||e.origin!==location.origin)return;
 const m=e.data||{};
 if(m.type==='meridiam:discuss'&&mode==='tour'){discussOnReturn=true;goBack();return}
 if(m.type==='meridiam:dialog')syncTourDialogs();
 else if(m.type==='meridiam:ready'){
  ready=true;failed=false;document.body.classList.add('preview-ready');syncMotion();
  const view=new URLSearchParams(location.search).get('tour');if(view&&mode==='home')openTour(view,null,false);
 }else if(m.type==='meridiam:failed'){failed=true;ready=false;document.body.classList.remove('preview-ready')}
 else if(m.type==='meridiam:entered'){
  clearTimeout(pendingTimer);mode='tour';syncTourDialogs();document.body.classList.remove('entering');document.body.classList.add('touring');frame.inert=false;frame.removeAttribute('aria-hidden');back.hidden=false;lastTrigger?.removeAttribute('aria-busy');post('focus');history.replaceState(history.state,'',urlFor(m.view));document.title='Меридиам · Прогулка';
 }else if(m.type==='meridiam:view'&&mode==='tour')history.replaceState(history.state,'',urlFor(m.view));
 else if(m.type==='meridiam:home')goBack();
});
// Read the same-origin tour directly so controls hide before the next paint.
function syncTourDialogs(){
 const open=!!frame.contentDocument?.querySelector('dialog[open]');
 document.body.classList.toggle('tour-dialog',open&&mode==='tour');
}
const dialogs=new MutationObserver(syncTourDialogs);
frame.addEventListener('load',()=>{
 dialogs.disconnect();
 const root=frame.contentDocument?.body;
 if(root){
  dialogs.observe(root,{childList:true});
  root.querySelectorAll('dialog').forEach(dialog=>dialogs.observe(dialog,{attributeFilter:['open']}));
 }
 syncTourDialogs();
 post('ping');
});
document.querySelectorAll('[data-tour]').forEach(a=>a.addEventListener('click',e=>{if(e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();openTour(a.dataset.tour,a)}));
back.addEventListener('click',goBack);
function cancelTourLoad(){++entry;mode='home';lastTrigger?.removeAttribute('aria-busy');$('#tour-loading').close()}
$('#cancel-tour-load').addEventListener('click',cancelTourLoad);
$('#tour-loading').addEventListener('cancel',cancelTourLoad);
for(const a of document.querySelectorAll('[data-tour]'))a.addEventListener('pointerenter',startFrame,{once:true});
window.addEventListener('popstate',()=>{const view=new URLSearchParams(location.search).get('tour');if(view){if(mode==='home')openTour(view,null,false);else if(ready)begin(view,false)}else if(mode!=='home')returnHome()});

import {dishArt,bindDishes,seatPhoto} from '../panorama-tour/dish-card.js?v=12';
let venue;
const menu=$('#menu-dialog'),search=$('#menu-search'),filters=$('#menu-filters'),items=$('#menu-items');
bindDishes(items,()=>dishes);
let dishes=[],category='Все блюда',menuLoaded=false;
const money=n=>new Intl.NumberFormat('ru-RU',{style:'currency',currency:'RUB',maximumFractionDigits:0}).format(n);
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function renderMenu(){
 const q=search.value.trim().toLocaleLowerCase('ru-RU').replaceAll('ё','е');
 const visible=dishes.filter(d=>(category==='Все блюда'||category===d.category)&&`${d.name} ${d.description}`.toLocaleLowerCase('ru-RU').replaceAll('ё','е').includes(q));
 filters.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.category===category)));
 items.innerHTML=visible.length?visible.map(d=>`<article class="menu-item">${dishArt(d)}<h3>${escape(d.name)}</h3><p>${escape(d.description)}</p><strong>${money(d.price)}</strong></article>`).join(''):'<p role="status">Блюда не найдены. Измените запрос или выберите другую категорию.</p>';
}
async function loadMenu(){
 if(menuLoaded)return;
 try{const url=new URL('../panorama-tour/menu.json',location.href),data=JSON.parse(document.querySelector('#dining-data').textContent);dishes=data.dishes.map(d=>({...d,imageURL:d.image?new URL(d.image,url).href:''}));filters.innerHTML=['Все блюда',...new Set(dishes.map(d=>d.category))].map(c=>`<button type="button" data-category="${escape(c)}" aria-pressed="${c===category}">${escape(c)}</button>`).join('');menuLoaded=true;renderMenu()}
 catch{items.innerHTML='<p role="status">Не удалось загрузить блюда. Можно скачать меню в PDF или открыть меню позже.</p>'}
}
document.querySelectorAll('[data-menu]').forEach(b=>b.addEventListener('click',()=>{window.dispatchEvent(new Event('meridiam:stop-scroll'));menu.showModal();loadMenu()}));
menu.querySelector('.close').addEventListener('click',()=>menu.close());
menu.addEventListener('click',e=>{if(e.target!==menu)return;const r=menu.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)menu.close()});
search.addEventListener('input',renderMenu);
filters.addEventListener('click',e=>{const b=e.target.closest('button');if(b){category=b.dataset.category;search.value='';renderMenu()}});
$('#menu-to-book').addEventListener('click',()=>{menu.close();openBooking()});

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
 try{const all=stored();all.push(booking);localStorage.setItem(key,JSON.stringify(all));ownBookingId=booking.id;$('#cancel-demo').hidden=false;seatPhoto(receipt,venue,booking.table,'../panorama-tour/');$('#receipt-message').textContent=`Тестовая бронь сохранена: ${booking.table} · ${booking.date.split('-').reverse().join('.')} · ${booking.time} · гостей: ${booking.guests}. Заявка ресторану не отправлена.`}
 catch{$('#cancel-demo').hidden=true;$('#receipt-message').textContent='Браузер не разрешил сохранить тестовую бронь. Попробуйте изменить настройки хранения.'}
 receipt.hidden=false;updateTables();
 if(ownBookingId===booking.id){bookingDialog.close();invitation(venue,booking,[],$('#cancel-demo'),discussProject)}
});
$('#cancel-demo').addEventListener('click',()=>{if(!ownBookingId)return;try{localStorage.setItem(key,JSON.stringify(stored().filter(b=>b.id!==ownBookingId)));ownBookingId=null;receipt.querySelector(".seat-photo")?.remove();$('#cancel-demo').hidden=true;$('#receipt-message').textContent='Тестовая бронь отменена.';updateTables()}catch{$('#receipt-message').textContent='Не удалось отменить тестовую бронь: доступ к хранилищу ограничен.'}});
window.addEventListener('storage',e=>{if(e.key===key)updateTables()});
document.querySelectorAll('[data-book-zone]').forEach(b=>b.addEventListener('click',()=>{zone.value=b.dataset.bookZone;receipt.hidden=true;updateTables();openBooking()}));
fetch('../panorama-tour/scene.json?v=19').then(r=>{if(!r.ok)throw Error('Scene unavailable');return r.json()}).then(s=>{venue=s;tables=s.tables;updateTables();setupPlan(s)}).catch(()=>{availability.textContent='Не удалось загрузить столы. Обновите страницу или откройте план в прогулке.';confirm.disabled=true});
syncMotion();

// The same architectural plan and table data as the tour; no parallel layout.
const bookingDialog=$('#booking-dialog');
function openBooking(){
 window.dispatchEvent(new Event('meridiam:stop-scroll'));
 updateTables();bookingDialog.showModal();
}
document.querySelectorAll('[data-book]').forEach(b=>b.addEventListener('click',()=>{if(b.dataset.bookTable){zone.value='hall';guests.value='2';updateTables();table.value=b.dataset.bookTable}openBooking()}));
bookingDialog.querySelector('.booking-close').addEventListener('click',()=>bookingDialog.close());
let selectedPlanTable='М07';
function setupPlan(scene){
 createFloorplan(scene,()=> 'aisle',view=>openTour(view,$('#plan')),()=>selectedPlanTable,id=>{selectedPlanTable=id},id=>{
  zone.value='all';guests.value='2';updateTables();table.value=id;receipt.hidden=true;openBooking();
 });
 const openPlan=$('#plan').onclick;
 $('#plan').onclick=()=>{window.dispatchEvent(new Event('meridiam:stop-scroll'));openPlan();startFrame()};
}
for(const dialog of [bookingDialog,$('#floorplan')])dialog.addEventListener('click',e=>{
 if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
});

// A contact draft is prepared locally. Opening mail is an explicit second action.
const projectForm=$('#project-form'),method=$('#contact-method'),contact=$('#contact-value');
let preparedRequest='';
function resetDraft(){$('#lead-result').hidden=true;$('#lead-email').removeAttribute('href');preparedRequest='';$('#copy-status').textContent=''}
method.addEventListener('change',()=>{
 const configs={telegram:['Ваш Telegram','text','@username','off'],email:['Ваша электронная почта','email','name@example.ru','email'],phone:['Ваш телефон','tel','+7 …','tel']};
 const [label,type,placeholder,autocomplete]=configs[method.value];$('#contact-label').textContent=label;contact.type=type;contact.placeholder=placeholder;contact.autocomplete=autocomplete;contact.value='';resetDraft();
});
projectForm.addEventListener('input',resetDraft);
projectForm.addEventListener('submit',e=>{
 e.preventDefault();contact.setCustomValidity(contact.value.trim()?'':'Укажите контакт для ответа.');
 if(!projectForm.reportValidity())return;
 preparedRequest=`Здравствуйте! Хочу обсудить сайт моего ресторана.\n\nСпособ связи: ${method.selectedOptions[0].textContent}\nКонтакт: ${contact.value.trim()}\nРесторан: ${$('#restaurant').value.trim()||'Обсудим при знакомстве'}\n\nЗаинтересовала демонстрация интерактивного ресторана Меридиам.`;
 $('#lead-email').href='mailto:meridiamstudio@mail.ru?subject='+encodeURIComponent('Сайт ресторана — обсудить проект')+'&body='+encodeURIComponent(preparedRequest);
 $('#lead-result').hidden=false;$('#lead-email').focus({preventScroll:true});
});
contact.addEventListener('input',()=>contact.setCustomValidity(''));
$('#copy-request').addEventListener('click',async()=>{
 try{await navigator.clipboard.writeText(preparedRequest);$('#copy-status').textContent='Текст скопирован. Его можно отправить в Telegram или по почте.'}
 catch{$('#copy-status').textContent='Копирование недоступно. Используйте кнопку «Открыть письмо» или прямой контакт Меридиам.'}
});


// The document owns scrolling. The presentation only reads its position.
import {mountStory} from './story.js?v=15';
for(const label of document.querySelectorAll('[data-demo-date]'))label.textContent=new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'short',timeZone:'Europe/Moscow'}).format(new Date());
document.querySelector('[data-try-selection]').addEventListener('click',()=>{selectedPlanTable='М07';$('#plan').click()});
mountStory({isStatic:()=>reduced.matches||paused});

const initialTour=new URLSearchParams(location.search).get('tour');
if(initialTour)openTour(initialTour,null,false);

