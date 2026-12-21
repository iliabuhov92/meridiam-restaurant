import {mountCinema} from './cinema.js?v=12';
import {END,clamp,frameAt,mobileFrameAt,workFrameAt} from './story-model.mjs?v=10';
export function mountStory({isStatic}){
 const root=document.documentElement,runway=document.querySelector('#presentation'),stage=runway.querySelector('.story-stage');
 const chapters=[...runway.querySelectorAll('.presentation-copy')],anchors=[...runway.querySelectorAll('[data-stop]')];
 const nav=[...runway.querySelectorAll('[data-nav]')],art=Object.fromEntries([...runway.querySelectorAll('[data-art]')].map(e=>[e.dataset.art,e]));
 const hall=runway.querySelector('.story-hall'),shade=runway.querySelector('.room-shade'),pin=runway.querySelector('.story-pin');
 const fields=[...runway.querySelectorAll('.story-fields,.reservation-menu,.reservation-note')],dishLabel=runway.querySelector('.dish-label'),map=runway.querySelector('.browser-table');
 const tags=[...runway.querySelectorAll('.browser-tags span')],build=[...runway.querySelectorAll('[data-build]')],caption=runway.querySelector('.story-caption');
 const names=['АТМОСФЕРА · МЕРИДИАМ','ВАШЕ МЕСТО · М07','ВАШ ВЕЧЕР · 19:00','МЕНЮ · ПРЕДВКУШЕНИЕ','ВАШ РЕСТОРАН · ВАШ САЙТ','МЕРИДИАМ · ОТ ИДЕИ ДО ЗАПУСКА'];
 const processTitle=document.querySelector('#process-title'),processDescription=chapters[5].querySelector('.chapter-description');
 const originalProcess=[processTitle.innerHTML,processDescription.textContent];
 const processCopy=[['Концепция.<br><em>С вашего характера.</em>','Определяем задачи сайта, атмосферу и путь гостя. Согласовываем основу проекта.'],['Дизайн.<br><em>В каждой детали.</em>','Показываем макеты для телефона и компьютера. Вместе выбираем, как представить зал, блюда и столики.'],['Возможности.<br><em>Всё связано.</em>','Гость выбирает стол и блюда за один визит на сайт. Отдельно согласуем подключение вашей системы бронирования или CRM.'],['Запуск.<br><em>Готово к встрече.</em>','Проверяем сайт на разных экранах, публикуем и передаём вам готовый проект.']];
 const mobileVisual=runway.querySelector('.mobile-visual'),artboard=runway.querySelector('.mobile-artboard'),workNav=runway.querySelector('.mobile-work-nav');
 const workVisual=runway.querySelector('.work-visual'),workBoard=runway.querySelector('.work-artboard'),workPanels=[...runway.querySelectorAll('[data-work-panel]')],featureCards=[...runway.querySelectorAll('[data-feature]')],featureDots=[...runway.querySelectorAll('.feature-progress i')];
 let lastWorkStep=-1,lastFeature=-1,lastWorkFrame='';
 const mobileCopies=[...chapters];
 for(let i=1;i<4;i++){
  const copy=chapters[5].cloneNode(true);copy.classList.add('mobile-work-copy');copy.hidden=true;
  copy.removeAttribute('id');copy.removeAttribute('aria-labelledby');
  copy.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));
  copy.querySelector('h2').innerHTML=processCopy[i][0];copy.querySelector('.chapter-description').textContent=processCopy[i][1];
  chapters[5].parentElement.append(copy);mobileCopies.push(copy);
 }
 const mobilePanels=[...artboard.querySelectorAll('[data-mobile-scene]')];
 const backdrop=document.createElement('div');backdrop.className='mobile-backdrop';backdrop.setAttribute('aria-hidden','true');stage.prepend(backdrop);
 let lastScene=-1,layoutDirty=true,layoutPasses=0,lastDesktopProgress=-1,lastMobileFrame='',mobileLayouts=[];

 const stops=[0,1.2,2.25,3.3,4.4,5.25];
 const ids=['top','possibilities','evening','cuisine','scope','process'];
 let raf=0,start=0,distance=1,width=0,height=0,mobile=false,active=-1,staticMode=true,lastWidth=0;

 function measure(){
  layoutDirty=true;lastDesktopProgress=-1;
  width=stage.clientWidth;height=stage.clientHeight;mobile=width<=800;
  start=runway.getBoundingClientRect().top+window.scrollY;
  distance=Math.max(1,runway.offsetHeight-height);
  if(!mobile)fitDesktopWork();
  anchors.forEach((a,i)=>a.style.top=`${mobile?(i?i+.12:0)/9*distance:stops[i]/END*distance}px`);
  runway.querySelectorAll('[data-process-stop]').forEach(a=>a.style.top=`${a.dataset.processStop==="3"?distance:mobile?(5+Number(a.dataset.processStop)+.12)/9*distance:(5.12+Number(a.dataset.processStop))/END*distance}px`);
 }
 function featureAt(index){
  if(index===lastFeature)return;lastFeature=index;
  featureCards.forEach((e,i)=>e.classList.toggle('is-active',i===index));
  featureDots.forEach((e,i)=>e.classList.toggle('is-active',i===index));
  runway.querySelector('[data-feature-label]').textContent=['Прогулка по ресторану','Меню заведения','Выбор своего стола','Планирование вечера'][index];
  runway.dataset.feature=String(index);
 }
 function workStep(step){
  if(step===lastWorkStep)return;lastWorkStep=step;
  processTitle.innerHTML=processCopy[step][0];processDescription.textContent=processCopy[step][1];
  [...workNav.children].forEach((e,i)=>i===step?e.setAttribute('aria-current','step'):e.removeAttribute('aria-current'));
  runway.dataset.workStep=String(step);
 }
 function desktopWork(p,f){
  const shown=f.visible>0;
  workVisual.hidden=!shown;workNav.hidden=!shown;
  if(!shown)return;
  workStep(f.step);featureAt(f.feature);
  workVisual.style.opacity=f.visible;workVisual.style.translate=`0 ${(1-f.visible)*35}px`;
  workNav.style.opacity=f.visible;
  workPanels.forEach((e,i)=>{e.style.opacity=f.panels[i].opacity;e.style.transform=`translateY(${f.panels[i].y}px)`;e.style.visibility=f.panels[i].opacity?'visible':'hidden'});
  const copy=chapters[5];copy.style.opacity=Number(copy.style.opacity)*f.copy;
 }
 function fitDesktopWork(){
  const top=Math.max(100,height*.15),scale=Math.min(width*.5/640,(height-top-145)/450);
  workVisual.style.left='45%';workVisual.style.top=`${top}px`;workVisual.style.width=`${640*scale}px`;workVisual.style.height=`${450*scale}px`;
  workBoard.style.setProperty('--work-scale',scale);workNav.style.top=`${top+450*scale+22}px`;
 }
 function rect(el,v,inset=1){
  let [x,y,w,h]=v;
  if(mobile){
   const scale=Math.max(.4,(height*.48-80)/(height*.5));
   y+=(80/height*100+y*scale-y)*inset;h*=1+(scale-1)*inset;
  }el.style.transform=`translate3d(${x*width/100}px,${y*height/100}px,0)`;
  el.style.width=`${w*width/100}px`;el.style.height=`${h*height/100}px`;
 }
 function opacity(el,n){el.style.opacity=n.toFixed(4)}
 function paint(){
  raf=0;if(staticMode||document.hidden||document.querySelector('#page').inert)return;
  const raw=(window.scrollY-start)/distance*END;
  if(mobile){paintMobile(raw);return}
  const bounded=clamp(raw,0,END);if(bounded===lastDesktopProgress&&!layoutDirty)return;
  const work=workFrameAt(bounded),signature=JSON.stringify([work.step,work.visible,work.panels,work.copy,work.feature]);
  if(bounded>=5.12&&lastDesktopProgress>=5.12&&signature===lastWorkFrame&&!layoutDirty)return;
  lastWorkFrame=signature;
  lastDesktopProgress=bounded;layoutDirty=false;
  const state=frameAt(bounded,false);
  for(const key of ['room','reservation','dish','browser','build']){rect(art[key],state[key],key==='room'?state.hall:1);opacity(art[key],state[key+'Opacity'])}
  art.room.style.borderRadius=`${state.hall*24}px ${state.hall*4}px ${state.hall*40}px ${state.hall*4}px`;
  opacity(hall,state.hall);opacity(shade,state.shade);opacity(pin,state.pin);fields.forEach(e=>opacity(e,state.fields));opacity(dishLabel,state.dishLabel);opacity(map,state.map);
  art.build.style.setProperty('--build-progress',state.buildProgress);
  build.forEach((e,i)=>e.classList.toggle('is-highlighted',i<=state.buildProgress*3+.05));
  tags.forEach((e,i)=>e.classList.toggle('is-highlighted',i===Math.floor(clamp((state.p-4)/.9)*3)));
  state.chapters.forEach((s,i)=>{opacity(chapters[i],s.opacity);chapters[i].style.transform=`translate3d(0,${s.y}px,0)`});
  if(active!==state.active){
   active=state.active;caption.textContent=names[active];
   chapters.forEach((e,i)=>{e.inert=i!==active;e.classList.toggle('is-current',i===active);e.setAttribute('aria-hidden',String(i!==active))});
   nav.forEach((e,i)=>i===active?e.setAttribute('aria-current','step'):e.removeAttribute('aria-current'));
  }
  desktopWork(bounded,work);
  runway.dataset.chapter=String(active);runway.dataset.progress=state.p.toFixed(4);
 }
 function measureMobile(){
  const top=86,bottom=height-82;
  // Read sizes once after resize/font changes, never during a scroll transition.
  const sizes=mobileCopies.map(e=>e.offsetHeight),workHeight=Math.max(...sizes.slice(5));
  mobileLayouts=mobileCopies.map((e,i)=>{
   if(!i)return null;
   const isWork=i>=5,rail=isWork?30:0,bw=isWork?640:360,bh=isWork?450:270;
   const available=Math.max(80,bottom-top-(isWork?workHeight:sizes[i])-24-rail);
   const scale=Math.min(width*.86/bw,available/bh),h=bh*scale;
   return {scale,h,w:bw*scale,copyTop:top+h+rail+20};
  });
  mobileCopies.forEach((e,i)=>{if(i)e.style.top=`${mobileLayouts[i].copyTop}px`;else e.style.removeProperty('top')});
  const w=mobileLayouts[5];workVisual.style.cssText=`top:${top}px;height:${w.h}px;width:${w.w}px`;
  workBoard.style.setProperty('--work-scale',w.scale);workNav.style.top=`${top+w.h+8}px`;
  layoutDirty=false;runway.dataset.layoutPasses=String(++layoutPasses);
 }
 function paintMobile(raw){
  const f=mobileFrameAt(raw),scene=f.active;
  const signature=JSON.stringify(f);
  if(signature===lastMobileFrame&&!layoutDirty)return;
  if(layoutDirty)measureMobile();lastMobileFrame=signature;
  const weights=mobileCopies.map((_,i)=>i===f.from?1-f.mix:i===f.to?f.mix:0);
  if(scene!==lastScene){
   lastScene=scene;active=Math.min(5,scene);
   root.dataset.mobileScene=String(scene);runway.dataset.mobileScene=String(scene);runway.dataset.chapter=String(active);
   mobileCopies.forEach((e,i)=>{e.inert=i!==scene;e.classList.toggle('is-current',i===scene);e.setAttribute('aria-hidden',String(i!==scene))});
   nav.forEach((e,i)=>i===active?e.setAttribute('aria-current','step'):e.removeAttribute('aria-current'));
   [...workNav.children].forEach((e,i)=>i===scene-5?e.setAttribute('aria-current','step'):e.removeAttribute('aria-current'));
   runway.dataset.workStep=String(Math.max(0,scene-5));
  }
  mobileCopies.forEach((e,i)=>{
   const incoming=i===f.to&&f.to!==f.from;
   const alpha=i===f.from?1-smoothCopy(f.t/.46):incoming?smoothCopy((f.t-.54)/.46):0;
   e.style.opacity=alpha;e.style.translate=`0 ${incoming?30*(1-f.mix):-22*f.mix}px`;
  });
  backdrop.style.opacity=weights[0];
  const visualWeight=weights.slice(1,5).reduce((a,b)=>a+b,0),workWeight=weights.slice(5).reduce((a,b)=>a+b,0);
  mobileVisual.hidden=visualWeight===0;workVisual.hidden=workWeight===0;workNav.hidden=workWeight===0;workNav.inert=scene<5;
  if(visualWeight){
   const relevant=[f.from,f.to].filter((i,j,a)=>i>0&&i<5&&a.indexOf(i)===j);
   const blend=key=>relevant.reduce((sum,i)=>sum+mobileLayouts[i][key]*weights[i],0)/visualWeight;
   mobileVisual.style.cssText=`top:86px;height:${blend('h')}px;width:${blend('w')}px;opacity:${visualWeight}`;
   artboard.style.transform=`scale(${blend('scale')})`;
  }
  mobilePanels.forEach(e=>{
   const i=Number(e.dataset.mobileScene),w=i<5?weights[i]:0;e.hidden=w===0;
   if(w){e.style.opacity=w/visualWeight;e.style.transform=`translateY(${i===f.from?-20*f.mix:32*(1-f.mix)}px)`}
  });
  workVisual.style.opacity=workWeight;workVisual.style.translate='none';workNav.style.opacity=workWeight;
  workPanels.forEach((e,i)=>{
   const n=i+5,w=weights[n];e.style.opacity=workWeight?w/workWeight:0;e.style.visibility=w?'visible':'hidden';
   e.style.transform=`translateY(${n===f.from?-20*f.mix:32*(1-f.mix)}px)`;
  });
  featureAt(f.feature);
  runway.dataset.progress=clamp(raw,0,END).toFixed(4);runway.dataset.mobileBlend=f.mix.toFixed(4);
 }
 function smoothCopy(t){t=clamp(t);return t*t*(3-2*t)}
 function schedule(){if(!raf&&!staticMode)raf=requestAnimationFrame(paint)}
 function configure(){
  const previous=staticMode,current=Math.max(0,active);staticMode=isStatic()||matchMedia('(max-height:480px)').matches;
  mobile=stage.clientWidth<=800;lastScene=-1;lastMobileFrame='';lastWorkStep=-1;lastFeature=-1;workVisual.hidden=true;workNav.hidden=true;workNav.inert=false;root.classList.toggle('story-mobile',mobile&&!staticMode);
  processTitle.innerHTML=mobile&&!staticMode?processCopy[0][0]:originalProcess[0];processDescription.textContent=mobile&&!staticMode?processCopy[0][1]:originalProcess[1];
  mobileCopies.forEach((e,i)=>{e.style.removeProperty('top');e.style.removeProperty('translate');if(i>=6)e.hidden=!(mobile&&!staticMode)});
  root.classList.toggle('story-ready',!staticMode);root.classList.toggle('story-reading',staticMode);active=-1;
  // Native anchor targets live at scroll checkpoints in motion mode, and on real content in reading mode.
  anchors.forEach((e,i)=>{e.removeAttribute('id');chapters[i].removeAttribute('id');(staticMode?chapters[i]:e).id=ids[i]});
  if(staticMode){active=current;chapters.forEach(e=>{e.inert=false;e.removeAttribute('aria-hidden');e.style.removeProperty('opacity');e.style.removeProperty('transform')});}
  else{measure();paint();}
  if(previous!==staticMode&&window.scrollY>20){
   const target=staticMode?chapters[current]:anchors[current];target.scrollIntoView({block:'start',behavior:'instant'});schedule();
  }
 }
 mountCinema(()=>staticMode?[]:[0,...(mobile?[1.12,2.12,3.12,4.12,5.12]:stops.slice(1)),6.12,7.08,7.25,7.43,7.61,END].map(p=>start+p/END*distance));
 nav.forEach(a=>a.dataset.label=a.getAttribute('aria-label').split(': ').pop());
 window.addEventListener('scroll',schedule,{passive:true});
 window.addEventListener('resize',()=>{
  const w=document.documentElement.clientWidth;
  if(w!==lastWidth){lastWidth=w;configure();}else if(!staticMode&&stage.clientHeight!==height){measure();schedule();}
 },{passive:true});
 window.addEventListener('meridiam:motion-change',configure);
 window.addEventListener('pageshow',()=>{if(!staticMode){measure();schedule()}});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule()});
 document.fonts?.ready.then(()=>{layoutDirty=true;schedule()});
 lastWidth=document.documentElement.clientWidth;configure();
 // Honor direct links after native targets have acquired their enhanced positions.
 if(location.hash&&[...ids,'process-design','process-features','process-launch'].includes(location.hash.slice(1)))requestAnimationFrame(()=>{document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior:'instant'});schedule()});
}
