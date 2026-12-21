// Use the same scroll coordinates as anchors, history and the native reading path.
export function mountCinema(getStops){
 let frame=0,latched=false,last=-Infinity,sign=0,sum=0,touch=null;
 function cancel(){cancelAnimationFrame(frame);frame=0;latched=false;sum=0;last=-Infinity}
 const blocked=e=>document.hidden||document.querySelector('#page').inert||
  document.querySelector('dialog[open]')||e.target.closest?.('input,textarea,select,[contenteditable=true],[role=dialog],form');
 function destination(e,dir){
  if(blocked(e))return;
  const stops=getStops(),y=scrollY;
  if(!stops.length||y<stops[0]-3||y>stops.at(-1)+3)return;
  return dir>0?stops.find(x=>x>y+3):stops.findLast(x=>x<y-3);
 }
 function go(to){
  const from=scrollY,start=performance.now(),duration=innerWidth<=800?740:860;
  latched=true;sum=0;
  function tick(now){
   const t=Math.min(1,(now-start)/duration);
   // Spend most of the gesture on the artwork handoff, even on long reading plateaus.
   const u=.5-.5*Math.cos(Math.PI*t);
   const stops=getStops();
   if(!stops.length){cancel();return}
   const distance=stops.at(-1)-stops[0];
   const pos=y=>9*(y-stops[0])/distance;
   const a=pos(Math.min(from,to)),b=pos(Math.max(from,to));
   const mobile=innerWidth<=800;
   const boundary=Math.min(8,Math.floor(b+.001));
   let progress=to>from?u:1-u;
   if((mobile||boundary>=6)&&boundary>a+.33&&b>=boundary){
    const lo=(boundary-(mobile ? .32 : .24)-a)/(b-a),hi=(boundary-a)/(b-a);
    progress=progress<.12?lo*progress/.12:progress>.91?hi+(1-hi)*(progress-.91)/.09:lo+(hi-lo)*(progress-.12)/.79;
   }
   scrollTo({top:Math.min(from,to)+Math.abs(to-from)*progress,behavior:'instant'});
   frame=t<1?requestAnimationFrame(tick):0;
  }
  frame=requestAnimationFrame(tick);
 }
 addEventListener('wheel',e=>{
  if(e.defaultPrevented||!e.cancelable||e.ctrlKey||e.metaKey||Math.abs(e.deltaX)>=Math.abs(e.deltaY)||blocked(e))return;
  const now=performance.now(),dir=Math.sign(e.deltaY),tail=now-last<150&&sign===dir;
  last=now;sign=dir;
  if(!tail)sum=0;
  if(frame||(tail&&latched)){e.preventDefault();return}
  latched=false;
  const target=destination(e,dir);if(target==null)return;
  e.preventDefault();sum+=Math.abs(e.deltaY)*(e.deltaMode?32:1);
  if(sum>=14)go(target);
 },{passive:false});
 addEventListener('touchstart',e=>{
  touch=e.touches.length===1&&!blocked(e)&&!frame?e.touches[0]:null;
 },{passive:true});
 addEventListener('touchmove',e=>{
  if(e.touches.length!==1){touch=null;return}
  if(!e.cancelable||blocked(e))return;
  if(frame){e.preventDefault();return}
  if(!touch)return;
  const p=e.touches[0],dy=touch.clientY-p.clientY;
  if(Math.abs(dy)<=Math.abs(touch.clientX-p.clientX))return;
  const target=destination(e,Math.sign(dy));
  if(target==null){touch=null;return}
  e.preventDefault();
  if(Math.abs(dy)>28){touch=null;go(target)}
 },{passive:false});
 addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey||blocked(e)||(e.key===' '&&e.target.closest?.('button,a')))return;
  const dir=({ArrowDown:1,PageDown:1,ArrowUp:-1,PageUp:-1,' ':e.shiftKey?-1:1})[e.key];
  if(!dir){if(['Home','End'].includes(e.key))cancel();return}
  const target=destination(e,dir);
  if(target!=null||frame)e.preventDefault();
  if(target!=null&&!frame&&!e.repeat)go(target);
 });
 for(const name of ['meridiam:stop-scroll','meridiam:motion-change','hashchange','pagehide','click'])addEventListener(name,cancel);
}
