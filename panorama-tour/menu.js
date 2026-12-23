import {icon} from './icons.js?v=7ab166e6533f';
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
import {dishArt,bindDishes,seatPhoto} from './dish-card.js?v=12';
import {invitation} from './experience.js?v=19';
export async function initDining(scene){
 const {tables,zones}=scene;bindDishes(document.querySelector('#menu-dishes'),()=>data.dishes);
 const $=s=>document.querySelector(s),embedded=document.querySelector('#dining-data');const data=embedded?JSON.parse(embedded.textContent):await fetch('menu.json?v=12',{signal:AbortSignal.timeout(10000)}).then(r=>{if(!r.ok)throw Error('Menu unavailable');return r.json()});
 let ownBookingId=null;
 const order=new Map(),menu=$('#menu-panel'),details=$('#details'),date=$('#date'),time=$('#time'),guests=$('#guests');let category='Все блюда',query='',selectedTable=tables.find(t=>t.id==='М07');
 const money=n=>new Intl.NumberFormat('ru-RU',{style:'currency',currency:'RUB',maximumFractionDigits:0}).format(n);
 const categoryIcons=['appetizer','leaf','soup','main','pasta','flame','leaf','dessert','wine'];
 const now=new Date();date.min=date.value=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Moscow',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
 const total=()=>data.dishes.reduce((sum,d)=>sum+d.price*(order.get(d.id)||0),0);
 function bookings(){try{const v=JSON.parse(localStorage.getItem('meridiam-photo-bookings'));return Array.isArray(v)?v:[]}catch{return []}}
 function available(){return /^\d{4}-\d{2}-\d{2}$/.test(date.value)&&date.value>=date.min&&!bookings().some(b=>b.table===selectedTable.id&&b.date===date.value&&b.time===time.value)}
 function qty(d){const n=order.get(d.id)||0;return `${n?`<button type="button" data-dish="${d.id}" data-delta="-1" aria-label="Убрать порцию: ${escape(d.name)}">−</button><output aria-label="Количество: ${escape(d.name)}">${n}</output>`:''}<button type="button" data-dish="${d.id}" data-delta="1" aria-label="Добавить: ${escape(d.name)}" ${n===20?'disabled':''}>+</button>`}
 function updateOrder(){
  const count=[...order.values()].reduce((a,b)=>a+b,0);$('#menu-count').hidden=count===0;$('#menu-count').textContent=count;
  $('#menu-total').textContent=money(total());$('#order-caption').textContent=count?`${count} ${count%10===1&&count%100!==11?'порция':count%10>=2&&count%10<=4&&(count%100<12||count%100>14)?'порции':'порций'} · к бронированию ${selectedTable.id}`:'Добавьте блюда к вашему вечеру';
  $('#total').textContent='Предзаказ: '+money(total());$('#availability').textContent=available()?'Стол свободен · демонстрационная доступность':'Выберите другую дату или время';$('#confirm').disabled=!available();
  for(const d of data.dishes){const target=menu.querySelector(`[data-quantity="${d.id}"]`);if(target)target.innerHTML=qty(d)}
 }
 function renderOrder(){
  const dishes=data.dishes.filter(d=>order.get(d.id));$('#dishes').innerHTML=dishes.length?dishes.map(d=>`<div class="order-row">${d.image?'<img src="'+escape(d.image)+'" alt="">':'<span>✦</span>'}<div><p>${escape(d.name)}</p><small>${money(d.price)}</small></div><input type="number" min="0" max="20" step="1" value="${order.get(d.id)}" data-order="${d.id}" aria-label="Порции: ${escape(d.name)}"></div>`).join(''):'<p class="order-empty">Вы можете добавить блюда заранее или выбрать их уже в ресторане.</p>';
 }
 function renderMenu(){
  $('.menu-results').scrollTop=0;
  const dishes=data.dishes.filter(d=>(category==='Все блюда'||d.category===category)&&`${d.name} ${d.description}`.toLocaleLowerCase('ru-RU').replaceAll('ё','е').includes(query.toLocaleLowerCase('ru-RU').replaceAll('ё','е')));
  $('#menu-section').textContent=query?'Результаты поиска':category;$('#menu-result-count').textContent=`${dishes.length} из ${data.dishes.length}`;
  $('#menu-dishes').innerHTML=dishes.length?dishes.map(d=>`<article class="menu-dish" data-menu-dish="${d.id}">${dishArt(d)}<div class="dish-info"><h3>${escape(d.name)}</h3><p>${escape(d.description)}</p><div class="dish-buy"><span class="dish-price">${money(d.price)}</span><div class="quantity" data-quantity="${d.id}">${qty(d)}</div></div></div></article>`).join(''):`<div class="empty-menu">${icon(query?'search':'cutlery')}<h3>${query?'Блюда не найдены':'Раздел пополняется'}</h3><p>${query?'Попробуйте другое название или ингредиент.':'Блюда этой категории пока не добавлены в меню.'}</p><button type="button" id="menu-reset">Все блюда${icon('arrow')}</button></div>`;
 }
 function chooseCategory(name){query='';$('#menu-search').value='';category=name;$('#menu-categories').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.category===name));renderMenu()}
 $('#menu-categories').innerHTML=['Все блюда',...data.categories.filter(c=>data.dishes.some(d=>d.category===c))].map((c,i)=>`<button type="button" data-category="${escape(c)}" aria-pressed="${i===0}">${icon(i?categoryIcons[data.categories.indexOf(c)]:'all')}<span>${escape(c)}</span></button>`).join('');
 $('#menu-categories').onclick=e=>{const b=e.target.closest('[data-category]');if(b)chooseCategory(b.dataset.category)};
 $('#menu-dishes').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.id==='menu-reset'){query='';$('#menu-search').value='';chooseCategory('Все блюда');return}
  if(b.dataset.dish){const id=b.dataset.dish;order.set(id,Math.max(0,Math.min(20,(order.get(id)||0)+Number(b.dataset.delta))));updateOrder();renderOrder();const target=menu.querySelector(`[data-quantity="${id}"] button[data-delta="${b.dataset.delta}"]`)||menu.querySelector(`[data-quantity="${id}"] button`);target?.focus({preventScroll:true})}
 };
 $('#dishes').oninput=e=>{const input=e.target.closest('[data-order]');if(!input)return;const n=Math.max(0,Math.min(20,Math.floor(Number(input.value)||0)));order.set(input.dataset.order,n);input.value=n;updateOrder()};
 $('#menu-search').oninput=e=>{query=e.target.value.trim();renderMenu()};
 $('#search-toggle').onclick=()=>{const box=$('#menu-search-wrap'),open=box.hidden;box.hidden=!open;$('#search-toggle').setAttribute('aria-expanded',open);if(open)$('#menu-search').focus();else{query='';$('#menu-search').value='';renderMenu()}};
 function openMenu(){details.close();renderMenu();menu.showModal()}
 function reserve(){menu.close();renderOrder();updateOrder();details.showModal()}
 $('#menu').onclick=openMenu;$('#close-menu').onclick=()=>menu.close();$('#menu-reserve').onclick=reserve;$('#book').onclick=reserve;$('#edit-menu').onclick=openMenu;$('#close').onclick=()=>details.close();
 for(const dialog of [menu,details,$('#floorplan')])dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()});
 date.oninput=time.onchange=updateOrder;
 $('#cancel-demo-booking').onclick=()=>{try{localStorage.setItem('meridiam-photo-bookings',JSON.stringify(bookings().filter(b=>b.id!==ownBookingId)));ownBookingId=null;$('#cancel-demo-booking').hidden=true;$('#receipt').textContent='Тестовая бронь отменена.';updateOrder()}catch{$('#receipt').textContent='Не удалось отменить тестовую бронь.'}};
 $('#reservation').onsubmit=e=>{e.preventDefault();if(!available()||!$('#reservation').reportValidity())return;const b={id:crypto.randomUUID(),table:selectedTable.id,date:date.value,time:time.value,guests:Number(guests.value),preorder:Object.fromEntries([...order].filter(([,n])=>n>0))};const all=bookings();all.push(b);try{localStorage.setItem('meridiam-photo-bookings',JSON.stringify(all))}catch{$('#receipt').textContent='Браузер не сохранил тестовую бронь. Проверьте разрешение на локальное хранение.';return}ownBookingId=b.id;$('#cancel-demo-booking').hidden=false;$('#receipt').textContent='Тестовая бронь: '+selectedTable.id+' · '+date.value.split('-').reverse().join('.')+' · '+time.value+' · гостей '+guests.value+'. '+data.dishes.filter(d=>order.get(d.id)).map(d=>d.name+' × '+order.get(d.id)).join(', ');seatPhoto($('#receipt'),scene,b.table,'');updateOrder();
 details.close();
 invitation(scene,b,data.dishes.filter(d=>order.get(d.id)).map(d=>d.name+' × '+order.get(d.id)),$('#cancel-demo-booking'),()=>{
  if(parent!==window&&new URLSearchParams(location.search).get('embed')==='home')parent.postMessage({type:'meridiam:discuss'},location.origin);
  else location.assign('../showcase/?v=19#contact');
 })};
 function setTable(id){
  const next=tables.find(t=>t.id===id);if(!next)return;const changed=selectedTable.id!==id;selectedTable=next;details.dataset.table=id;
  const count=Math.min(Number(guests.value)||2,next.seats);guests.replaceChildren();for(let n=1;n<=next.seats;n++){const option=document.createElement('option');option.value=n;option.textContent=n;guests.append(option)}guests.value=count;
  $('#reservation-title').textContent='Стол '+id;const zone=zones.find(z=>next.plan[0]>=z.bounds[0]&&next.plan[0]<=z.bounds[2]&&next.plan[1]>=z.bounds[1]&&next.plan[1]<=z.bounds[3]);$('#reservation-location').textContent=(zone?.label||'')+' · до '+next.seats+' гостей';if(changed){$('#receipt').textContent='';$('#cancel-demo-booking').hidden=true;}renderOrder();updateOrder();
 }
 renderMenu();renderOrder();updateOrder();return {setTable,reserve};
}
