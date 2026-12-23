import {seatPhoto} from './dish-card.js?v=12';

export function ambience(){
 const button=document.querySelector('#sound');
 const buffers=new Map();
 let context,channel,enabled=false,view='',version=0;
 function stop(){
  if(!channel)return;
  const {gain,source}=channel,now=context.currentTime;
  gain.gain.cancelScheduledValues(now);
  gain.gain.setTargetAtTime(0,now,.15);
  source.stop(now+.8);channel=null;delete button.dataset.track;
 }
 async function sync(){
  const id=++version;
  const audible=enabled&&!document.hidden&&!document.documentElement.classList.contains('embedded-preview');
  button.setAttribute('aria-pressed',String(enabled));
  button.setAttribute('aria-label',enabled?'Выключить звуки ресторана':'Включить звуки ресторана');
  if(!audible){stop();return}
  const key=view.startsWith('terrace')?'lake':['entrance','waiting','host'].includes(view)?'street':'room';
  const level=view.startsWith('vip') ? .14 : view==='bar' ? .42 : .3;
  try{
   context??=new AudioContext();
   await context.resume();
   if(id!==version)return;
   if(channel?.key===key){channel.gain.gain.setTargetAtTime(level,context.currentTime,.3);return}
   if(!buffers.has(key))buffers.set(key,fetch(new URL(key+'.mp3?v=19',import.meta.url)).then(r=>{
    if(!r.ok)throw Error();return r.arrayBuffer()
   }).then(bytes=>context.decodeAudioData(bytes)).catch(error=>{buffers.delete(key);throw error}));
   const buffer=await buffers.get(key);if(id!==version)return;
   const gain=context.createGain(),source=context.createBufferSource();
   source.buffer=buffer;source.loop=true;
   source.connect(gain);gain.connect(context.destination);
   gain.gain.value=0;gain.gain.setTargetAtTime(level,context.currentTime,.24);
   stop();source.start();channel={key,gain,source};button.dataset.track=key;
  }catch{
   if(id!==version)return;
   enabled=false;sync();
   const status=document.querySelector('#status');status.textContent='Звук недоступен. Попробуйте ещё раз.';
   setTimeout(()=>{if(status.textContent.startsWith('Звук'))status.textContent=''},3500);
  }
 }
 button.onclick=()=>{enabled=!enabled;sync()};
 document.addEventListener('visibilitychange',sync);
 window.addEventListener('pagehide',()=>{version++;stop()});
 window.addEventListener('pageshow',sync);
 new MutationObserver(sync).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
 return name=>{view=name;sync()};
}

export function invitation(scene,b,dishes,cancel,discuss){
 const dialog=document.createElement('dialog');
 dialog.id='evening';dialog.setAttribute('aria-labelledby','evening-title');
 dialog.innerHTML=`<button class="dismiss" aria-label="Закрыть" autofocus>×</button>
 <div class="evening-info"><small>МЕРИДИАМ　 /　 ДЕМО</small>
 <h2 id="evening-title">Ваш вечер</h2><p class="location"></p>
 <dl><div><dt>Дата</dt><dd></dd></div><div><dt>Время</dt><dd></dd></div><div><dt>Гостей</dt><dd></dd></div></dl>
 <p class="preorder"></p><p role="status">Тестовая бронь сохранена в этом браузере. Ресторан её не получит.</p>
 <button class="undo">Отменить тестовую бронь</button>
 <section><strong>Так может выглядеть и ваш ресторан</strong><p>Соединим прогулку по вашему залу, меню и выбор стола на одном сайте.</p><button class="discuss">Обсудить мой проект ↗</button></section></div>`;
 const find=s=>dialog.querySelector(s);
 seatPhoto(dialog,scene,b.table,new URL('./',import.meta.url).href);
 const table=scene.tables.find(t=>t.id===b.table);
 const [x,y]=table.plan;
 const zone=scene.zones.find(({bounds:[l,t,r,u]})=>x>=l&&x<=r&&y>=t&&y<=u);
 find('.location').textContent=(zone?.label||'Ресторан')+' · Стол '+b.table;
 const date=new Date(b.date+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'short'});
 dialog.querySelectorAll('dd').forEach((dd,i)=>dd.textContent=[date,b.time,b.guests][i]);
 find('.preorder').textContent=dishes.join(' · ');
 find('.dismiss').onclick=()=>dialog.close();
 find('.undo').onclick=()=>{
  cancel.click();
  if(cancel.hidden){find('[role=status]').textContent='Тестовая бронь отменена.';find('.undo').hidden=true}
  else find('[role=status]').textContent='Не удалось отменить бронь. Попробуйте ещё раз.';
 };
 find('.discuss').onclick=()=>{dialog.close();discuss()};
 dialog.onclose=()=>dialog.remove();
 document.body.append(dialog);dialog.showModal();
}
