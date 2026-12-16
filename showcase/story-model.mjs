// Pure scroll-position model, shared by rendering and regression checks.
export const END = 9;
export const WORK_START = 5;
export const clamp = (v, lo=0, hi=1) => Math.min(hi, Math.max(lo, v));
export const smooth = t => (t=clamp(t),t*t*t*(t*(t*6-15)+10));
export function track(p, points){
 if(p<=points[0][0])return points[0][1];
 for(let i=1;i<points.length;i++)if(p<=points[i][0]){
  const [a,x]=points[i-1],[b,y]=points[i],t=smooth((p-a)/(b-a));
  return Array.isArray(x)?x.map((v,j)=>v+(y[j]-v)*t):x+(y-x)*t;
 }
 return points.at(-1)[1];
}
export function chapterState(p,i){
 const enter=i===0?1:smooth((p-(i-.18))/.18);
 const leave=i===5?0:smooth((p-(i+.72))/.16);
 return {opacity:enter*(1-leave),y:(1-enter)*150-leave*150};
}
export function frameAt(raw,mobile=false){
 const p=clamp(raw,0,END),box=(d,m)=>track(p,mobile?m:d);
 return {
  p,active:Math.min(5,Math.floor(p+.08)),
  room:box([[0,[0,0,100,100]],[.4,[0,0,100,100]],[1.1,[45,12,51,76]],[2,[47,14,49,70]],[3,[51,20,43,60]]],[[0,[0,0,100,100]],[.4,[0,0,100,100]],[1.1,[5,9,90,39]],[2,[7,10,86,38]],[3,[10,12,80,35]]]),
  roomOpacity:track(p,[[0,1],[1.7,1],[2.45,.2],[3,0]]),
  hall:track(p,[[0,0],[.55,0],[1.05,1]]),
  shade:track(p,[[0,1],[.6,1],[1.1,.15]]),
  pin:track(p,[[0,0],[.85,0],[1.15,1],[1.65,1],[2,0]]),
  reservation:box([[0,[59,38,31,38]],[1.4,[59,38,31,38]],[2.05,[53,16,39,65]],[2.7,[53,16,39,65]],[3.2,[44,18,27,52]]],[[0,[12,23,76,25]],[1.4,[12,23,76,25]],[2.05,[7,9,86,41]],[2.7,[7,9,86,41]],[3.2,[5,12,55,32]]]),
  reservationOpacity:track(p,[[0,0],[1.25,0],[1.6,1],[2.7,1],[3.15,0]]),
  fields:track(p,[[0,0],[1.65,0],[2.05,1]]),
  dish:box([[0,[79,57,10,15]],[2.5,[79,57,10,15]],[3.15,[47,13,48,74]],[3.65,[47,13,48,74]],[4.25,[74,64,16,17]],[4.8,[74,64,16,17]],[5.35,[78,60,12,14]]],[[0,[67,34,20,12]],[2.5,[67,34,20,12]],[3.15,[15,8,70,41]],[3.65,[15,8,70,41]],[4.25,[58,36,27,10]],[4.8,[58,36,27,10]],[5.35,[61,30,17,9]]]),
  dishOpacity:track(p,[[0,0],[2.12,0],[2.38,1],[4.9,1],[5.3,0]]),
  dishLabel:track(p,[[0,0],[2.85,0],[3.1,1],[3.7,1],[4.08,0]]),
  browser:box([[0,[42,10,54,80]],[3.6,[42,10,54,80]],[4.25,[45,12,50,76]],[4.85,[45,12,50,76]],[5.35,[49,12,45,64]],[6.4,[53,18,37,52]]],[[0,[7,5,86,46]],[3.6,[7,5,86,46]],[4.25,[10,8,80,42]],[4.85,[10,8,80,42]],[5.35,[18,8,64,34]],[6.4,[22,12,56,30]]]),
  browserOpacity:track(p,[[0,0],[3.67,0],[4.16,1],[4.8,1],[5.08,0]]),
  build:box([[0,[49,81,45,9]],[6.4,[49,78,45,9]]],[[0,[7,44,86,6]],[6.4,[7,44,86,6]]]),
  buildOpacity:track(p,[[0,0],[4.95,0],[5.3,1]]),
  buildProgress:clamp((p-5.05)/1.15),
  map:track(p,[[0,0],[4.85,0],[5.2,1]]),
  chapters:Array.from({length:6},(_,i)=>chapterState(p,i))
 };
}

// Mobile scenes hold a complete composition; native scroll selects the next stop.
export function mobileSceneAt(raw){
 const scene=Math.min(8,Math.max(0,Math.floor(clamp(raw,0,END)/END*9)));
 return {scene,chapter:Math.min(5,scene),process:Math.max(0,scene-5)};
}

// Each work stage has a reading plateau, followed by a short reversible handoff.
export function workFrameAt(raw){
 const p=clamp(raw,0,END),local=p-WORK_START;
 const step=clamp(Math.floor(local+.12),0,3);
 return {
  step,
  visible:smooth((p-4.8)/.28),
  panels:Array.from({length:4},(_,i)=>{
   const enter=i===0?1:smooth((local-i+.24)/.24);
   const leave=i===3?0:smooth((local-i-.76)/.24);
   return {opacity:enter*(1-leave),y:(1-enter)*38-leave*24};
  }),
  copy:[1,2,3].reduce((opacity,b)=>local>b-.24&&local<b?smooth(Math.abs((local-b+.24)/.24-.5)*2):opacity,1),
  feature:clamp(Math.floor((local-2)/.72*4),0,3),
  progress:clamp(local/3.76)
 };
}

// Mobile: hold each complete scene, then blend into its neighbour using native scroll.
export function mobileFrameAt(raw){
 const p=clamp(raw,0,END)/END*9,from=Math.min(8,Math.floor(p));
 const t=from===8?0:clamp((p-from-.68)/.32),mix=smooth(t),to=Math.min(8,from+1);
 return {from,to,t,mix,active:mix<.5?from:to,feature:clamp(Math.floor((p-7)/.68*4),0,3)};
}
