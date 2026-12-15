import {END,clamp,frameAt} from './story-model.mjs?v=4';
export function mountStory({isStatic}){
 const root=document.documentElement,runway=document.querySelector('#presentation'),stage=runway.querySelector('.story-stage');
 const chapters=[...runway.querySelectorAll('.presentation-copy')],anchors=[...runway.querySelectorAll('[data-stop]')];
 const nav=[...runway.querySelectorAll('[data-nav]')],art=Object.fromEntries([...runway.querySelectorAll('[data-art]')].map(e=>[e.dataset.art,e]));
 const hall=runway.querySelector('.story-hall'),shade=runway.querySelector('.room-shade'),pin=runway.querySelector('.story-pin');
 const fields=[...runway.querySelectorAll('.story-fields,.reservation-menu,.reservation-note')],dishLabel=runway.querySelector('.dish-label'),map=runway.querySelector('.browser-table');
 const tags=[...runway.querySelectorAll('.browser-tags span')],build=[...runway.querySelectorAll('[data-build]')],caption=runway.querySelector('.story-caption');
 const names=['АТМОСФЕРА · МЕРИДИАМ','ВАШЕ МЕСТО · М07','ВАШ ВЕЧЕР · 19:00','МЕНЮ · ПРЕДВКУШЕНИЕ','ВАШ РЕСТОРАН · ВАШ САЙТ','МЕРИДИАМ · ОТ ИДЕИ ДО ЗАПУСКА'];
 const stops=[0,1.2,2.25,3.3,4.4,5.35];
 const ids=['top','possibilities','evening','cuisine','scope','process'];
 let raf=0,start=0,distance=1,width=0,height=0,mobile=false,active=-1,staticMode=true,lastWidth=0;

 function measure(){
  width=stage.clientWidth;height=stage.clientHeight;mobile=width<=800;
  start=runway.getBoundingClientRect().top+window.scrollY;
  distance=Math.max(1,runway.offsetHeight-height);
  anchors.forEach((a,i)=>a.style.top=`${stops[i]/END*distance}px`);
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
  raf=0;if(staticMode)return;
  const state=frameAt((window.scrollY-start)/distance*END,mobile);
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
  runway.dataset.chapter=String(active);runway.dataset.progress=state.p.toFixed(4);
 }
 function schedule(){if(!raf&&!staticMode)raf=requestAnimationFrame(paint)}
 function configure(){
  const previous=staticMode,current=Math.max(0,active);staticMode=isStatic()||matchMedia('(max-height:480px)').matches;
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
  if(w!==lastWidth){lastWidth=w;configure();}else if(!staticMode){measure();schedule();}
 },{passive:true});
 window.addEventListener('meridiam:motion-change',configure);
 window.addEventListener('pageshow',()=>{if(!staticMode){measure();schedule()}});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule()});
 lastWidth=document.documentElement.clientWidth;configure();
 // Honor direct links after native targets have acquired their enhanced positions.
 if(location.hash&&ids.includes(location.hash.slice(1)))requestAnimationFrame(()=>{document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior:'instant'});schedule()});
}
