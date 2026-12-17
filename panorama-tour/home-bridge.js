// The homepage and the walkthrough share this canvas and its decoded panorama.
export async function connectHomeTour({canvas,show,draw,setLife,getPose,setPose,getView,defaultPose,available,reduced}){
 const root=document.documentElement;
 const send=(type,extra={})=>parent.postMessage({type:'meridiam:'+type,...extra},location.origin);
 new MutationObserver(()=>send('dialog',{open:!!document.querySelector('dialog[open]')})).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
 let mode='preview',paused=reduced.matches,phase=0,last=0,raf=0,operation=0,finishEntry=null;
 let pointer={x:0,y:0},offset={x:0,y:0};
 const controls=[...document.querySelectorAll('body>header,.tour-controls,#walk-links,#terrace-tables,#table-hotspot')];
 function lock(locked){root.classList.toggle('embedded-preview',locked);controls.forEach(e=>e.inert=locked)}
 function stop(){cancelAnimationFrame(raf);raf=0;last=0;if(finishEntry){const finish=finishEntry;finishEntry=null;finish()}}
 function previewFrame(now){
  if(mode!=='preview'||paused||document.hidden)return;
  phase+=last?Math.min(50,now-last):0;last=now;
  offset.x+=(pointer.x-offset.x)*.06;offset.y+=(pointer.y-offset.y)*.06;
  const pose=defaultPose();
  setLife(phase/1000,Math.min(1,phase/1500));
  setPose({yaw:pose.yaw+offset.x,pitch:pose.pitch+offset.y,fov:pose.fov+.055+.008*Math.sin(phase/24000*Math.PI*2)});
  draw();raf=requestAnimationFrame(previewFrame);
 }
 function run(){if(reduced.matches){setLife(phase/1000,0);draw()}canvas.dataset.lifeMotion=paused||document.hidden||reduced.matches?'paused':'playing';if(mode!=='preview')return;stop();if(!paused&&!document.hidden)raf=requestAnimationFrame(previewFrame)}
 async function preview(){
  const token=++operation;mode='preview';stop();lock(true);
  for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close();
  if(getView()!=='terrace')await show('terrace',{immediate:true});
  if(token!==operation)return;
  phase=0;pointer={x:0,y:0};offset={x:0,y:0};const pose=defaultPose();setPose({...pose,fov:pose.fov+.055});setLife(0,0);draw();
  canvas.dataset.entryPhase='preview';canvas.dataset.ready='true';send('ready');run();
 }
 async function enter(view,instant=false){
  const token=++operation;mode='entering';stop();lock(true);
  if(view&&view!==getView())await show(view,{immediate:true});
  if(token!==operation)return;
  if(!available()){send('failed');return}
  const from=getPose(),to=defaultPose(),fromLife=reduced.matches?0:Math.min(1,phase/1500);canvas.dataset.entryPhase='moving';canvas.dataset.ready='false';
  const duration=instant||reduced.matches?0:850,start=performance.now();
  await new Promise(resolve=>{finishEntry=resolve;function tick(now){
   if(token!==operation){resolve();return}
   const t=duration&&!reduced.matches?Math.min(1,(now-start)/duration):1,e=t*t*(3-2*t);
   setLife(phase/1000,fromLife*(1-e));
   setPose({yaw:from.yaw+(to.yaw-from.yaw)*e,pitch:from.pitch+(to.pitch-from.pitch)*e,fov:from.fov+(to.fov-from.fov)*e});draw();
   if(t<1)raf=requestAnimationFrame(tick);else{finishEntry=null;resolve()}
  }raf=requestAnimationFrame(tick)});
  if(token!==operation)return;
  mode='tour';setLife(phase/1000,0);lock(false);draw();canvas.dataset.entryPhase='complete';canvas.dataset.ready='true';canvas.focus({preventScroll:true});send('entered',{view:getView()});
 }
 window.addEventListener('message',e=>{
  if(e.source!==parent||e.origin!==location.origin)return;
  const m=e.data||{};
  if(m.type==='meridiam:enter')enter(m.view,!!m.instant);
  else if(m.type==='meridiam:preview')preview();
  else if(m.type==='meridiam:focus')canvas.focus({preventScroll:true});
  else if(m.type==='meridiam:motion'){paused=!!m.paused||reduced.matches;run()}
  else if(m.type==='meridiam:pointer'&&mode==='preview')pointer={x:Math.max(-.5,Math.min(.5,Number(m.x)||0))*.012,y:Math.max(-.5,Math.min(.5,Number(m.y)||0))*.008};
  else if(m.type==='meridiam:ping'&&available())send('ready');
 });
 document.addEventListener('visibilitychange',run);
 reduced.addEventListener('change',()=>{paused=reduced.matches;run()});
 window.addEventListener('resize',()=>{if(mode==='preview'){const pose=defaultPose();setPose({...pose,fov:pose.fov+.055});draw()}});
 document.querySelector('body>header a').addEventListener('click',e=>{
  if(e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  e.preventDefault();send('home');
 });
 if(available())await preview();else{root.classList.remove('embedded-preview');send('failed')}
}
