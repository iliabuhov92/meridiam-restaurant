import {navigation,directions} from './navigation.js?v=16';
import {createFloorplan} from './floorplan.js?v=14';
import {initDining} from './menu.js?v=19';
import {hydrateIcons} from './icons.js?v=7ab166e6533f';
import {project,screenUV,decodeIndex,indexAtUV} from './tour-space.js?v=24e11d644261';
import {ambience} from './experience.js?v=19';
hydrateIcons();
const soundView=ambience(),invite=document.querySelector('#seat-invite');
invite.querySelector('button').onclick=()=>{invite.hidden=true;document.querySelector('#menu').click()};
invite.lastElementChild.onclick=()=>{invite.hidden=true};
const embeddedHome=new URLSearchParams(location.search).get('embed')==='home'&&parent!==window;
document.documentElement.classList.toggle('embedded-tour',embeddedHome);
const $=s=>document.querySelector(s),canvas=$('#view'),status=$('#status'),hotspot=$('#table-hotspot'),walkLayer=$('#walk-links');
const scene=await fetch('scene.json?v=19').then(r=>{if(!r.ok)throw Error('Scene unavailable');return r.json()});
const gl=canvas.getContext('webgl',{alpha:false,antialias:false});
let seating=false;
let yaw=0,pitch=0,fov=1.35,current='aisle',active=null,previous=null,fade=1,request=0,oldAngles=[0,0,1.35];
let dining=null,bookingTable='М07',hoveredTable=null,highlightTable=null,highlightAmount=0,highlightRequest=0;
const cache=new Map(),loaded=new Map(),reduced=matchMedia('(prefers-reduced-motion: reduce)');
const tableIndex=id=>scene.tableIndex.indexOf(id);
const preferredTable=()=>scene.views[current].table||scene.views[current].selectionTable||'М07';
let selectionVersion=0;
function selectBooking(id){selectionVersion++;if(!scene.tables.some(t=>t.id===id))return;bookingTable=id;canvas.dataset.selectedTable=id;dining?.setTable(id);
 const target=scene.tableViews?.[id];
 if(target&&gl&&$('#floorplan').open)load(target,'high').then(trimCache).catch(()=>{});
}
async function openTable(id){
 const target=scene.tableViews?.[id];
 if(!gl||!target||current===target)return reserveTable(id);
 selectBooking(id);updateMap();await show(target);
}
async function reserveTable(id){
 if(!scene.tables.some(t=>t.id===id))return;
 await diningReady;selectBooking(id);setHighlight(id);updateMap();dining.reserve();
}
const updateMap=createFloorplan(scene,()=>current,id=>show(id),()=>bookingTable,selectBooking,reserveTable);
let program,uniforms={},lifeTexture=null,windCleanTexture=null,windMaskTexture=null,windReady=false,lifeClock=0,lifeStrength=0;
function setHomeLife(time,strength){lifeClock=time;lifeStrength=strength;canvas.dataset.lifeTime=time.toFixed(3);canvas.dataset.lifeStrength=strength.toFixed(3)}
if(gl){
 const compile=(type,source)=>{const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh};
 program=gl.createProgram();
 gl.attachShader(program,compile(gl.VERTEX_SHADER,'attribute vec2 pos;varying vec2 uv;void main(){uv=pos;gl_Position=vec4(pos,0.,1.);}'));
 gl.attachShader(program,compile(gl.FRAGMENT_SHADER,`precision highp float;
 varying vec2 uv;uniform sampler2D pano,oldPano,mask,lifeMask,windClean,windMask;
 uniform float lifeTime,lifeAmount,windAvailable;
 uniform float yaw,pitch,oldYaw,oldPitch,aspect,fov,oldFov,fade,highlight,selectedIndex;uniform vec2 texel;
 vec2 sphere(float ya,float pi,float lens){vec3 d=normalize(vec3(uv.x*aspect*tan(lens*.5),uv.y*tan(lens*.5),-1.));float cp=cos(pi),sp=sin(pi);d=vec3(d.x,cp*d.y-sp*d.z,sp*d.y+cp*d.z);float cy=cos(ya),sy=sin(ya);d=vec3(cy*d.x+sy*d.z,d.y,-sy*d.x+cy*d.z);return vec2(fract(atan(d.x,-d.z)/6.2831853+.5),asin(clamp(d.y,-1.,1.))/3.14159265+.5);}
 float region(vec2 p){return (1.-step(.25,abs(floor(texture2D(mask,vec2(fract(p.x),clamp(p.y,0.,1.))).r*32.+.5)-selectedIndex)))*step(.5,selectedIndex);}
 vec2 windUV(vec2 p){return (p-vec2(.12,.20))/vec2(.26,.38);}
 vec2 windSample(vec2 p){vec2 q=windUV(p);float inside=step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.);return texture2D(windMask,clamp(q,0.,1.)).rg*inside;}
 void main(){vec2 p=sphere(yaw,pitch,fov);vec3 col=texture2D(pano,p).rgb;
 if(lifeAmount>0.){
  vec3 detail=texture2D(lifeMask,p).rgb;
  if(windAvailable>.5){
   // Two real scene layers: reveal the clean background as whole silhouettes move.
   // All displacement is confined to plant masks; architecture is sampled unchanged.
   float crown=pow(clamp((p.y-.478)/.057,0.,1.),1.45);
   float breeze=.72*sin(lifeTime*1.42)+.28*sin(lifeTime*.73);
   vec2 treeUV=p-vec2(.0035*breeze*crown,.00065*sin(lifeTime*1.42+.5)*crown)*lifeAmount;
   float hedge=.72*sin(lifeTime*1.63+p.x*32.)+.28*sin(lifeTime*.81+p.x*47.);
   vec2 shrubUV=p-vec2(.00165*hedge,.00045*sin(lifeTime*1.63+p.x*32.+.6))*lifeAmount;
   treeUV.x=fract(treeUV.x);shrubUV.x=fract(shrubUV.x);
   vec2 original=windSample(p);
   vec2 occupied=original;
   vec2 edge=vec2(1./4096.,1./2048.);
   occupied=max(occupied,windSample(p+vec2(edge.x,0.)));
   occupied=max(occupied,windSample(p-vec2(edge.x,0.)));
   occupied=max(occupied,windSample(p+vec2(0.,edge.y)));
   occupied=max(occupied,windSample(p-vec2(0.,edge.y)));
   vec3 background=mix(col,texture2D(windClean,clamp(windUV(p),0.,1.)).rgb,clamp(occupied.r+occupied.g,0.,1.));
   float shrub=windSample(shrubUV).g,tree=windSample(treeUV).r;
   vec3 moving=mix(background,texture2D(pano,shrubUV).rgb,shrub);
   moving=mix(moving,texture2D(pano,treeUV).rgb,tree);
   col=mix(col,moving,smoothstep(0.,.12,lifeAmount));
  }
  float seed=floor(p.x*180.)*.71;
  float flicker=.52*sin(lifeTime*2.13+seed)+.31*sin(lifeTime*3.71+seed*1.7)+.17*sin(lifeTime*6.17+seed*.63);
  col*=1.+lifeAmount*flicker*(detail.g*.16+detail.b*.12);
 }
 if(highlight>.001&&selectedIndex>.5){float m=region(p);
 float blur=(4.*m+2.*(region(p+vec2(texel.x,0.))+region(p-vec2(texel.x,0.))+region(p+vec2(0.,texel.y))+region(p-vec2(0.,texel.y)))+region(p+texel)+region(p-texel)+region(p+vec2(texel.x,-texel.y))+region(p+vec2(-texel.x,texel.y)))/16.;
 float glow=max(0.,blur-m)*.24;col=mix(col,vec3(.88,.73,.51),(m*.045+glow)*highlight);
  }
 gl_FragColor=vec4(fade>=.999?col:mix(texture2D(oldPano,sphere(oldYaw,oldPitch,oldFov)).rgb,col,fade),1.);}`));
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);
 const pos=gl.getAttribLocation(program,'pos');gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
 for(const k of ['pano','oldPano','mask','yaw','pitch','oldYaw','oldPitch','aspect','fov','oldFov','fade','highlight','selectedIndex','texel','lifeMask','lifeTime','lifeAmount','windClean','windMask','windAvailable'])uniforms[k]=gl.getUniformLocation(program,k);
 const empty=document.createElement('canvas');empty.width=empty.height=1;lifeTexture=texture(empty);windCleanTexture=texture(empty);windMaskTexture=texture(empty);
}else status.textContent='Панорамный обзор недоступен. Выберите стол на плане зала.';
// Keep the terrace opening in the mobile field of view on entry.
scene.views.aisle.portraitYaw=-.08;
function viewPose(v){const portrait=innerWidth<innerHeight;return {yaw:portrait?(v.portraitYaw??v.yaw):v.yaw,pitch:portrait?(v.portraitPitch??v.pitch):v.pitch,fov:portrait?(v.portraitFov??v.fov??1.35):(v.fov??1.35)}}
function projected(position){return project(position,scene.views[current].position,yaw,pitch,fov,innerWidth,innerHeight)}
function pickedIndex(x,y){if(!active)return 0;const [u,v]=screenUV(x,y,innerWidth,innerHeight,yaw,pitch,fov);return indexAtUV(active.ids,active.maskWidth,active.maskHeight,u,v)}
function hit(x,y){return scene.tableIndex[pickedIndex(x,y)]||null}
function marker(){
 if(!active||fade<1||current==='terrace'){hotspot.hidden=true;return}
 const id=hoveredTable||bookingTable,t=scene.tables.find(t=>t.id===id),p=projected([...t.world,.79]);
 const floorTop=$('.tour-controls').getBoundingClientRect().top;
 hotspot.hidden=arrows.covered(p.x,p.y)||p.depth<=0||p.x<48||p.x>innerWidth-48||p.y<90||p.y>floorTop-45||pickedIndex(p.x,p.y)!==tableIndex(id);
 if(hotspot.hidden)return;
 hotspot.dataset.table=id;hotspot.innerHTML=id+' <span>'+t.seats+(t.seats===4?' гостя</span>':' гостей</span>');
 hotspot.setAttribute('aria-label','Выбрать стол '+id);hotspot.style.left=p.x+'px';hotspot.style.top=p.y+'px';
}
const terraceLayer=$('#terrace-tables');
const terraceButtons=scene.tables.filter(t=>t.id.startsWith('Т')).map(table=>{
 const button=document.createElement('button');button.className='table-callout';button.hidden=true;
 button.textContent=table.id;button.setAttribute('aria-label','Выбрать стол '+table.id+' · '+table.seats+' гостя');
 button.onclick=()=>openTable(table.id);button.onpointerenter=button.onfocus=()=>setHighlight(table.id);button.onpointerleave=button.onblur=()=>setHighlight(null);
 terraceLayer.append(button);return {table,button};
});
function drawTerraceTables(){
 const bottom=$('.tour-controls').getBoundingClientRect().top-34,used=[];
 for(const {table,button} of terraceButtons){
  const p=projected([...table.world,.80]);
  button.hidden=current!=='terrace'||arrows.covered(p.x,p.y)||fade<1||p.depth<=0||p.x<32||p.x>innerWidth-32||p.y<85||(p.x<innerWidth*.03+78&&p.y<156)||p.y>bottom||pickedIndex(p.x,p.y)!==tableIndex(table.id)||used.some(q=>Math.hypot(q.x-p.x,q.y-p.y)<64);
  if(!button.hidden){used.push(p);button.style.left=p.x+'px';button.style.top=p.y+'px'}
 }
}
const arrows=navigation(scene,walkLayer,name=>show(name),name=>load(name,'high').then(trimCache).catch(()=>{}));
function draw(){
 if(!gl||!active)return;
 const ratio=Math.min(devicePixelRatio,2),w=Math.round(innerWidth*ratio),h=Math.round(innerHeight*ratio);
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 gl.viewport(0,0,w,h);gl.useProgram(program);
 for(const [k,v] of Object.entries({yaw,pitch:pitch+(seating ? .105*(1-fade):0),oldYaw:oldAngles[0],oldPitch:oldAngles[1]-(seating ? .07*fade:0),aspect:w/h,oldFov:oldAngles[2]*(1-(seating ? .16:.05)*fade),fov:fov*(1+(seating ? .1:.035)*(1-fade)),fade,lifeTime:lifeClock,windAvailable:windReady?1:0,lifeAmount:embeddedHome&&current==='terrace'?lifeStrength:0,highlight:highlightAmount,selectedIndex:highlightTable?tableIndex(highlightTable):0}))gl.uniform1f(uniforms[k],v);
 for(const [unit,key,tex] of [[0,'pano',active.texture],[1,'oldPano',(previous||active).texture],[2,'mask',active.mask],[3,'lifeMask',lifeTexture],[4,'windClean',windCleanTexture],[5,'windMask',windMaskTexture]]){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(uniforms[key],unit)}
 gl.uniform2f(uniforms.texel,2/active.maskWidth,2/active.maskHeight);gl.drawArrays(gl.TRIANGLES,0,6);if(!document.documentElement.classList.contains('embedded-preview')){arrows.draw(yaw,pitch,fov,fade,bookingTable);marker();drawTerraceTables()}
}
function setHighlight(id){
 hoveredTable=id;canvas.dataset.hoveredTable=id||'';const token=++highlightRequest;
 if(id!==highlightTable&&id){highlightTable=id;highlightAmount=0}
 const start=performance.now(),from=highlightAmount,to=id?1:0;
 function tick(now){if(token!==highlightRequest)return;const t=reduced.matches?1:Math.min(1,(now-start)/160);highlightAmount=from+(to-from)*(t*t*(3-2*t));draw();if(t<1)requestAnimationFrame(tick);else if(!id)highlightTable=null}
 requestAnimationFrame(tick);
}
function texture(img,nearest=false){
 const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img);
 for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,nearest?gl.NEAREST:gl.LINEAR);
 for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);return t;
}
function decodeImage(url,priority='high',signal){
 return new Promise((resolve,reject)=>{
  const im=new Image();im.decoding='async';im.fetchPriority=priority;
  const abort=()=>{im.src='';reject(new DOMException('Navigation changed','AbortError'))};
  if(signal?.aborted){abort();return}signal?.addEventListener('abort',abort,{once:true});
  im.src=url;im.decode().then(()=>resolve(im),reject).finally(()=>signal?.removeEventListener('abort',abort));
 });
}
async function load(name,priority='high'){
 const v=scene.views[name],key=v.image+'|'+v.picking;
 if(cache.has(key)){const entry=cache.get(key);cache.delete(key);cache.set(key,entry);return entry}
 const promise=(async()=>{
  // Start with a sharp-enough 2K view and compact, lossless table IDs. Full detail is not a navigation gate.
  const [image,mask]=[
   decodeImage(v.preview||v.image,priority).catch(()=>decodeImage(v.image,priority)),
   decodeImage(v.pickingFast||v.picking,priority).catch(()=>decodeImage(v.picking,priority))
  ];
  mask.catch(()=>{});
  const photo=await image;
  const c=document.createElement('canvas');c.width=c.height=1;
  const entry={key,texture:texture(photo),mask:texture(c,true),maskWidth:1,maskHeight:1,ids:new Uint8Array(1),full:!v.preview,upgrading:false};
  loaded.set(key,entry);
  entry.pickingReady=mask.then(map=>{
  if(loaded.get(key)!==entry)return;
  // Use a compact ID map even when a seat only ships a full-size mask.
  c.width=Math.min(2048,map.width);c.height=Math.round(map.height*c.width/map.width);
  const ctx=c.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingEnabled=false;ctx.drawImage(map,0,0,c.width,c.height);
  const rgba=ctx.getImageData(0,0,c.width,c.height).data,ids=new Uint8Array(c.width*c.height);
  for(let i=0;i<ids.length;i++)ids[i]=decodeIndex(rgba[i*4]);
  const old=entry.mask;
  Object.assign(entry,{mask:texture(c,true),maskWidth:c.width,maskHeight:c.height,ids});
  gl.deleteTexture(old);c.width=c.height=0;
  if(entry===active){
   if(status.dataset.waiting===key){status.textContent='';delete status.dataset.waiting}
   draw();
  }
  }).catch(()=>{entry.pickFailed=true;if(active===entry)status.textContent='Для выбора стола откройте план зала.'});
  return entry;
 })();cache.set(key,promise);try{return await promise}catch(e){cache.delete(key);throw e}
}
function trimCache(){
 // Only the two visible panoramas need full resolution during a handoff.
 for(const entry of loaded.values()){
  if(entry===active||entry===previous||!entry.previewTexture)continue;
  gl.deleteTexture(entry.texture);
  entry.texture=entry.previewTexture;entry.previewTexture=null;entry.full=false;
 }
 for(const key of cache.keys()){
  if(cache.size<=6)break;
  const entry=loaded.get(key);
  if(entry&&entry!==active&&entry!==previous){gl.deleteTexture(entry.texture);gl.deleteTexture(entry.mask);cache.delete(key);loaded.delete(key)}
 }
 canvas.dataset.cachedViews=loaded.size;
}
let statusTimer=0,detailController=null;
async function improveDetail(name,entry){
 if(entry.full||entry.upgrading||loaded.get(entry.key)!==entry)return;
 entry.upgrading=true;
 try{
  detailController=new AbortController();
  const controller=detailController;
  const im=await decodeImage(scene.views[name].image,'low',controller.signal);
  // Keep large texture uploads out of the camera animation.
  while(fade<1&&!controller.signal.aborted)await new Promise(requestAnimationFrame);
  if(controller.signal.aborted||entry!==active||loaded.get(entry.key)!==entry)return;
  const old=entry.texture;entry.texture=texture(im);entry.full=true;entry.previewTexture=old;
  if(active===entry){canvas.dataset.detail='full';draw()}
 }catch{/* The preview remains usable; a later visit can retry full detail. */}
 finally{entry.upgrading=false}
}
function prepareNearby(name,token){
 const entry=active;
 const targets=new Set(directions(scene,name).map(l=>l.target));
 if(name==='terrace'||name==='aisle')targets.add('seat');
 if(navigator.connection?.saveData){improveDetail(name,entry);return}
 const queue=[...targets].filter(target=>scene.views[target]?.preview);
 const worker=async()=>{
  while(queue.length&&token===request&&!document.hidden){
   const target=queue.shift();
   try{await load(target,'low');trimCache()}catch{/* Retry on demand. */}
  }
 };
 Promise.all([worker(),worker()]).then(()=>{
  if(token===request&&entry===active)improveDetail(name,entry);
 });
}
function finishTransition(started){
 previous=null;trimCache();
 const table=scene.views[current].table;
 invite.hidden=!table;
 if(table)invite.firstElementChild.textContent='Стол '+table;
 canvas.dataset.ready='true';
 canvas.dataset.transitionMs=Math.round(performance.now()-started);
}
async function show(name,{immediate=false}={}){
 if(!gl||!scene.views[name])return;const selectionAtStart=selectionVersion,token=++request,requestedAt=performance.now();clearTimeout(statusTimer);detailController?.abort();canvas.dataset.ready='false';canvas.dataset.requestedView=name;delete status.dataset.waiting;status.textContent='';
 statusTimer=setTimeout(()=>{if(token===request)status.textContent='Открываем '+scene.views[name].label.toLowerCase()+'…'},180);
 try{
  const next=await load(name);if(token!==request){trimCache();return}
  clearTimeout(statusTimer);previous=active;oldAngles=[yaw,pitch,fov];active=next;current=name;invite.hidden=true;seating=!!scene.views[name].table;soundView(name);canvas.dataset.detail=next.full?'full':'preview';canvas.dataset.loadMs=Math.round(performance.now()-requestedAt);if(selectionVersion===selectionAtStart&&!$('#floorplan').open&&!$('#details').open)selectBooking(preferredTable());
  const address=new URL(location.href);address.searchParams.set('view',name);address.searchParams.set('rev',scene.revision);history.replaceState(null,'',address);
  canvas.dataset.view=name;canvas.dataset.revision=scene.revision;canvas.dataset.panorama=scene.views[name].image;canvas.dataset.mask=scene.views[name].picking;
  ({yaw,pitch,fov}=viewPose(scene.views[name]));hoveredTable=highlightTable=null;highlightAmount=0;highlightRequest++;canvas.dataset.hoveredTable='';
  fade=previous&&!reduced.matches&&!immediate?0:1;$('#point').textContent=scene.views[name].label;$('#viewpoint').value=name;status.textContent=next.pickFailed?'Для выбора стола откройте план зала.':'';updateMap();arrows.build(name);draw();
  const start=performance.now();
  function animate(now){
   if(token!==request)return;
   const t=Math.max(0,Math.min(1,(now-start)/(seating?870:570)));
   fade=t*t*t*(10+t*(6*t-15));draw();
   if(t<1)requestAnimationFrame(animate);else finishTransition(requestedAt);
  }
  if(fade<1)requestAnimationFrame(animate);else finishTransition(requestedAt);
  prepareNearby(name,token);
  if(embeddedHome)parent.postMessage({type:'meridiam:view',view:name},location.origin);
 }catch(e){if(token===request){clearTimeout(statusTimer);fade=1;previous=null;canvas.dataset.ready=String(!!active);draw();$('#viewpoint').value=current;status.textContent='Не удалось открыть обзор. Выберите нужный вид ещё раз.'}console.error(e)}
}
const pointers=new Map();let startPoint,dragged=false,pinch=0;
canvas.addEventListener('pointerdown',e=>{
 if(!pointers.size){startPoint=[e.clientX,e.clientY];dragged=false}
 pointers.set(e.pointerId,[e.clientX,e.clientY]);canvas.setPointerCapture(e.pointerId);
 if(pointers.size===2){const p=[...pointers.values()];pinch=Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1]);dragged=true}
});
canvas.addEventListener('pointermove',e=>{
 const old=pointers.get(e.pointerId);
 if(!old){const id=hit(e.clientX,e.clientY);if(id!==hoveredTable)setHighlight(id);canvas.style.cursor=id?'pointer':'grab';return}
 pointers.set(e.pointerId,[e.clientX,e.clientY]);
 if(pointers.size===2){const p=[...pointers.values()],distance=Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1]);if(distance>0&&pinch>0)fov=Math.max(.7,Math.min(1.6,fov*pinch/distance));pinch=distance;dragged=true}
 else{yaw-=(e.clientX-old[0])*.004;pitch=Math.max(-1.25,Math.min(1.25,pitch+(e.clientY-old[1])*.004));if(Math.hypot(e.clientX-startPoint[0],e.clientY-startPoint[1])>6)dragged=true}
 if(hoveredTable)setHighlight(null);draw();
});
canvas.addEventListener('pointerup',async e=>{
 pointers.delete(e.pointerId);
 if(dragged||fade!==1||!active)return;
 const entry=active,pose=[yaw,pitch,fov],token=request;
 if(entry.maskWidth===1&&!entry.pickFailed){
  status.dataset.waiting=entry.key;status.textContent='Загружаем столы…';
  await entry.pickingReady;
  if(request!==token||active!==entry||pose[0]!==yaw||pose[1]!==pitch||pose[2]!==fov||document.querySelector('dialog[open]'))return;
 }
 const id=hit(e.clientX,e.clientY);if(id)openTable(id);
});
canvas.addEventListener('pointercancel',e=>{pointers.delete(e.pointerId);dragged=true});
canvas.addEventListener('pointerleave',e=>{if(!pointers.size&&e.relatedTarget!==hotspot)setHighlight(null)});
canvas.addEventListener('keydown',e=>{
 if(e.key==='Enter'&&hoveredTable){e.preventDefault();openTable(hoveredTable);return}
 if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();
 yaw+=e.key==='ArrowLeft'?.1:e.key==='ArrowRight'?-.1:0;pitch=Math.max(-1.25,Math.min(1.25,pitch+(e.key==='ArrowUp'?.1:e.key==='ArrowDown'?-.1:0)));setHighlight(null);draw();
});
canvas.addEventListener('wheel',e=>{e.preventDefault();fov=Math.max(.7,Math.min(1.6,fov+e.deltaY*.001));draw()},{passive:false});let portraitMode=innerWidth<innerHeight;window.addEventListener('resize',()=>{const portrait=innerWidth<innerHeight;if(portrait!==portraitMode&&(current==='terrace'||current==='aisle'))({yaw,pitch,fov}=viewPose(scene.views[current]));portraitMode=portrait;draw()});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();status.textContent='Обзор приостановлен. Обновите страницу, чтобы продолжить.'});
hotspot.onclick=()=>openTable(hotspot.dataset.table);hotspot.onfocus=()=>setHighlight(hotspot.dataset.table);hotspot.onblur=()=>setHighlight(null);
hotspot.onpointerenter=()=>setHighlight(hotspot.dataset.table);hotspot.onpointerleave=()=>setHighlight(null);
const picker=$('#viewpoint');
for(const [label,match] of [['Зал и вход',id=>!id.startsWith('vip')&&!id.startsWith('terrace')],['VIP-зал',id=>id.startsWith('vip')],['Терраса',id=>id.startsWith('terrace')]]){
 const group=document.createElement('optgroup');group.label=label;
 for(const [id,view] of Object.entries(scene.views)){if(!match(id))continue;const option=document.createElement('option');option.value=id;option.textContent=id==='aisle'?'Основной зал':view.label;group.append(option)}picker.append(group);
}
picker.onchange=e=>show(e.target.value);
const diningReady=initDining(scene).then(controller=>{dining=controller;dining.setTable(bookingTable);return controller}).catch(error=>{console.error(error);status.textContent='Меню не загрузилось. Обновите страницу, чтобы повторить.';throw error});
updateMap();const params=new URLSearchParams(location.search),initial=params.get('view');
await show(Object.hasOwn(scene.views,initial)?initial:'aisle');
await diningReady;
// Old bookmarked arrival links now open the sharp panorama directly.
if(params.has('arrival')){const address=new URL(location.href);address.searchParams.delete('arrival');history.replaceState(null,'',address)}
if(embeddedHome){
 if(gl&&scene.homeWind){
  Promise.all([scene.homeWind.clean,scene.homeWind.mask].map(async src=>{const im=new Image();im.src=src;await im.decode();return im})).then(([clean,mask])=>{
   gl.deleteTexture(windCleanTexture);gl.deleteTexture(windMaskTexture);windCleanTexture=texture(clean);windMaskTexture=texture(mask);windReady=true;canvas.dataset.windLayers='ready';draw();
  }).catch(()=>{canvas.dataset.windLayers='unavailable'});
 }
 if(gl&&scene.homeLifeMask){const im=new Image();im.src=scene.homeLifeMask;im.decode().then(()=>{const previousMask=lifeTexture;lifeTexture=texture(im);gl.deleteTexture(previousMask);canvas.dataset.lifeMask='ready';draw()}).catch(()=>{canvas.dataset.lifeMask='unavailable'})}
 const {connectHomeTour}=await import('./home-bridge.js?v=12');
 await connectHomeTour({canvas,show,draw,setLife:setHomeLife,getPose:()=>({yaw,pitch,fov}),setPose:pose=>{({yaw,pitch,fov}=pose)},getView:()=>current,defaultPose:()=>viewPose(scene.views[current]),available:()=>!!active,reduced});
}
const panel=params.get('panel');
if(panel==='menu'||panel==='plan'){
 document.querySelector(panel==='menu'?'#menu':'#plan').click();
 const address=new URL(location.href);address.searchParams.delete('panel');history.replaceState(null,'',address);
}
