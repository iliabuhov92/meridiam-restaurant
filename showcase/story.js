import {END,clamp,frameAt,mobileSceneAt,workFrameAt} from './story-model.mjs?v=9';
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
 const processCopy=[['Концепция.<br><em>С вашего характера.</em>','Определяем задачи сайта, атмосферу и путь гостя. Согласовываем основу проекта.'],['Дизайн.<br><em>В каждой детали.</em>','Соединяем интерьер, фирменный стиль и движение. Показываем и согласовываем оформление.'],['Возможности.<br><em>Всё связано.</em>','Прогулка, меню, выбор стола и бронирование работают как единый путь гостя.'],['Запуск.<br><em>Готово к встрече.</em>','Проверяем сайт на разных экранах, публикуем и передаём вам готовый проект.']];
 const mobileVisual=runway.querySelector('.mobile-visual'),artboard=runway.querySelector('.mobile-artboard'),workNav=runway.querySelector('.mobile-work-nav');
 const workVisual=runway.querySelector('.work-visual'),workBoard=runway.querySelector('.work-artboard'),workPanels=[...runway.querySelectorAll('[data-work-panel]')],featureCards=[...runway.querySelectorAll('[data-feature]')],featureDots=[...runway.querySelectorAll('.feature-progress i')];
 let lastWorkStep=-1,lastFeature=-1,lastWorkFrame='';
 let lastScene=-1,mobileAnimations=[],layoutDirty=true,layoutPasses=0,lastDesktopProgress=-1;
 function stopMobileMotion(){mobileAnimations.forEach(a=>a.cancel());mobileAnimations=[]}
 function enterMobileScene(direction){
  stopMobileMotion();
  if(isStatic()||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  for(const [el,distance,duration,delay] of [[lastScene>=5?workVisual:mobileVisual,32,480,0],[chapters[active],24,440,50]]){
   if(el.hidden)continue;
   const animation=el.animate([
    {opacity:0,translate:`0 ${distance*direction}px`},
    {opacity:1,translate:'0 0'}
   ],{duration,delay,easing:'cubic-bezier(.22,1,.36,1)',fill:'backwards'});
   mobileAnimations.push(animation);
   animation.onfinish=()=>{animation.cancel();mobileAnimations=mobileAnimations.filter(a=>a!==animation)};
  }
 }

 const stops=[0,1.2,2.25,3.3,4.4,5.25];
 const ids=['top','possibilities','evening','cuisine','scope','process'];
 let raf=0,start=0,distance=1,width=0,height=0,mobile=false,active=-1,staticMode=true,lastWidth=0;

 function measure(){
  layoutDirty=true;lastDesktopProgress=-1;
  width=stage.clientWidth;height=stage.clientHeight;mobile=width<=800;
  start=runway.getBoundingClientRect().top+window.scrollY;
  distance=Math.max(1,runway.offsetHeight-height);
  if(!mobile)fitDesktopWork();
  anchors.forEach((a,i)=>a.style.top=`${mobile?(i+.12)/9*distance:stops[i]/END*distance}px`);
  runway.querySelectorAll('[data-process-stop]').forEach(a=>a.style.top=`${mobile?(5+Number(a.dataset.processStop)+.12)/9*distance:(5.12+Number(a.dataset.processStop))/END*distance}px`);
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
 function paintMobile(raw){
  const state=mobileSceneAt(raw),scene=state.scene;
  if(scene===7)featureAt(clamp(Math.floor((raw/END*9-7)*4),0,3));
  if(scene===lastScene&&!layoutDirty)return;
  const previousScene=lastScene;
  if(lastScene!==scene){
   stopMobileMotion();
   lastScene=scene;active=state.chapter;
   root.dataset.mobileScene=String(scene);
   runway.dataset.chapter=String(active);runway.dataset.mobileScene=String(scene);
   chapters.forEach((e,i)=>{e.inert=i!==active;e.classList.toggle('is-current',i===active);e.setAttribute('aria-hidden',String(i!==active));e.style.opacity=i===active?'1':'0';e.style.transform='none'});
   nav.forEach((e,i)=>i===active?e.setAttribute('aria-current','step'):e.removeAttribute('aria-current'));
   mobileVisual.hidden=scene===0||scene>=5;workVisual.hidden=scene<5;workNav.hidden=scene<5;
   artboard.querySelectorAll('[data-mobile-scene]').forEach(e=>e.hidden=Number(e.dataset.mobileScene)!==scene);
   [...workNav.children].forEach((e,i)=>i===state.process?e.setAttribute('aria-current','step'):e.removeAttribute('aria-current'));
   if(scene>=5){
    workStep(state.process);workVisual.style.opacity='1';workVisual.style.translate='none';workNav.style.opacity='1';
    workPanels.forEach((e,i)=>{e.style.opacity=i===state.process?'1':'0';e.style.transform='none';e.style.visibility=i===state.process?'visible':'hidden'});
   }
  }
  if(scene>0){
   const copyHeight=chapters[active].offsetHeight,top=86,bottom=height-82;
   const rail=scene>=5?30:0,available=Math.max(80,bottom-top-copyHeight-24-rail);
   const isWork=scene>=5,boardWidth=isWork?640:360,boardHeight=isWork?450:270;
   const scale=Math.min((width*.86)/boardWidth,available/boardHeight),artHeight=boardHeight*scale;
   const visual=isWork?workVisual:mobileVisual;
   visual.style.cssText=`top:${top}px;height:${artHeight}px;width:${boardWidth*scale}px`;
   if(isWork)workBoard.style.setProperty('--work-scale',scale);else artboard.style.transform=`scale(${scale})`;
   workNav.style.top=`${top+artHeight+8}px`;
   chapters[active].style.top=`${top+artHeight+rail+20}px`;
  }else chapters[0].style.removeProperty('top');
  if(previousScene>=0&&previousScene!==scene)enterMobileScene(scene>previousScene?1:-1);
  layoutDirty=false;runway.dataset.layoutPasses=String(++layoutPasses);
  runway.dataset.progress=clamp(raw,0,END).toFixed(4);
 }
 function schedule(){if(!raf&&!staticMode)raf=requestAnimationFrame(paint)}
 function configure(){
  stopMobileMotion();
  const previous=staticMode,current=Math.max(0,active);staticMode=isStatic()||matchMedia('(max-height:480px)').matches;
  mobile=stage.clientWidth<=800;lastScene=-1;lastWorkStep=-1;lastFeature=-1;workVisual.hidden=true;workNav.hidden=true;root.classList.toggle('story-mobile',mobile&&!staticMode);
  processTitle.innerHTML=originalProcess[0];processDescription.textContent=originalProcess[1];chapters.forEach(e=>e.style.removeProperty('top'));
  root.classList.toggle('story-ready',!staticMode);root.classList.toggle('story-reading',staticMode);active=-1;
  // Native anchor targets live at scroll checkpoints in motion mode, and on real content in reading mode.
  anchors.forEach((e,i)=>{e.removeAttribute('id');chapters[i].removeAttribute('id');(staticMode?chapters[i]:e).id=ids[i]});
  if(staticMode){active=current;chapters.forEach(e=>{e.inert=false;e.removeAttribute('aria-hidden');e.style.removeProperty('opacity');e.style.removeProperty('transform')});}
  else{measure();paint();}
  if(previous!==staticMode&&window.scrollY>20){
   const target=staticMode?chapters[current]:anchors[current];target.scrollIntoView({block:'start',behavior:'instant'});schedule();
  }
 }
 // Passive observers never cancel a wheel/touch event or change its velocity.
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
