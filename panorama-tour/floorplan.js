import {icon} from './icons.js?v=7ab166e6533f';
export function createFloorplan(scene,getCurrent,onView,getSelected=()=> 'М07',onSelect=()=>{},onReserve=()=>{}){
 const $=s=>document.querySelector(s),svg=$('#map');let zone='all',chosen='М07',lastView=null,lastSelected=null;
 const ns='http://www.w3.org/2000/svg';
 const zoneFor=t=>scene.zones.find(z=>t.plan[0]>=z.bounds[0]&&t.plan[0]<=z.bounds[2]&&t.plan[1]>=z.bounds[1]&&t.plan[1]<=z.bounds[3])?.label||'';
 function update(){
  if(getCurrent()!==lastView||getSelected()!==lastSelected){chosen=getSelected();lastSelected=chosen;lastView=getCurrent();const table=scene.tables.find(t=>t.id===chosen),bounds=scene.zones.find(z=>z.id===zone)?.bounds;if(bounds&&!(table.plan[0]>=bounds[0]&&table.plan[0]<=bounds[2]&&table.plan[1]>=bounds[1]&&table.plan[1]<=bounds[3])){zone='all';$('#plan-zones').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.zone==='all'))}}
  svg.replaceChildren();
  const node=(tag,attrs={},text,parent=svg)=>{const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(text!==undefined)e.textContent=text;parent.append(e);return e};
  const defs=node('defs');
  const grad=node('linearGradient',{id:'wood',x1:0,y1:0,x2:1,y2:1},undefined,defs);node('stop',{offset:0,'stop-color':'#957a56'},undefined,grad);node('stop',{offset:1,'stop-color':'#62513c'},undefined,grad);
  const sel=node('linearGradient',{id:'chosen',x1:0,y1:0,x2:1,y2:1},undefined,defs);node('stop',{offset:0,'stop-color':'#ecd5a3'},undefined,sel);node('stop',{offset:1,'stop-color':'#b18b54'},undefined,sel);
  const tiles=node('pattern',{id:'stone',width:1.3,height:1.3,patternUnits:'userSpaceOnUse'},undefined,defs);node('rect',{width:1.3,height:1.3,fill:'#414638'},undefined,tiles);node('path',{d:'M0 1.3V0H1.3',fill:'none',stroke:'#8d927e','stroke-width':.015,opacity:.3},undefined,tiles);
  const deck=node('pattern',{id:'deck',width:1,height:.32,patternUnits:'userSpaceOnUse'},undefined,defs);node('rect',{width:1,height:.32,fill:'#4a4e39'},undefined,deck);node('path',{d:'M0 .32H1',stroke:'#252e20','stroke-width':.025},undefined,deck);
  const rect=(x,y,w,h,fill,attrs={},parent=svg)=>node('rect',{x,y:22-y-h,width:w,height:h,fill,...attrs},undefined,parent);
  const line=(a,b,attrs={})=>node('line',{x1:a[0],y1:22-a[1],x2:b[0],y2:22-b[1],stroke:'#c2b79e','stroke-width':.14,'stroke-linecap':'square',...attrs});
  const label=(x,y,text,size=.31,attrs={},parent=svg)=>node('text',{x,y:22-y,'text-anchor':'middle','font-size':size,fill:'#d1d2bf',...attrs},text,parent);
  for(const z of scene.zones){const [x,y,r,t]=z.bounds;rect(x,y,r-x,t-y,z.id==='terrace'?(scene.terraceDetails?.floor==='stone'?'url(#stone)':'url(#deck)'):z.id==='hall'?'url(#stone)':z.id==='vip'?'#4b4434':['kitchen','wash','staff'].includes(z.id)?'#2d342b':'#3c4233')}
  // Ground shadows and floor details retain the architectural coordinates.
  rect(16.7,9.6,6.55,5.75,'#796c4947',{rx:.24,stroke:'#c6a77238','stroke-width':.04});
  for(let y=10;y<15;y+=.25)line([17,y],[22.95,y],{stroke:'#cebb8610','stroke-width':.025});
  const plant=(x,y,r=.5)=>{node('circle',{cx:x,cy:22-y,r,fill:'#1b291c',stroke:'#788a4c','stroke-width':.04});for(let i=0;i<7;i++){const a=i*Math.PI*2/7;node('ellipse',{cx:x+Math.cos(a)*r*.32,cy:22-y+Math.sin(a)*r*.32,rx:r*.46,ry:r*.2,fill:i%2?'#7a8754':'#596c42',transform:`rotate(${i*360/7} ${x+Math.cos(a)*r*.32} ${22-y+Math.sin(a)*r*.32})`})}};
  plant(1.8,14.5,.65);
  if(scene.terraceDetails){for(const [x,y,r,t] of scene.terraceDetails.planters){rect(x,y,r-x,t-y,'#858370',{rx:.045});const horizontal=r-x>t-y,count=Math.floor(Math.max(r-x,t-y)/.38);for(let i=0;i<count;i++)plant(horizontal?x+(r-x)*(i+.5)/count:(x+r)/2,horizontal?(y+t)/2:y+(t-y)*(i+.5)/count,.20)}for(const [x,y] of scene.terraceDetails.treePlanters)plant(x,y,.40);for(const [x,y] of scene.terraceDetails.lights)node('circle',{cx:x,cy:22-y,r:.055,fill:'#f5d49b'});node('path',{d:'M8 6V1.1',fill:'none',stroke:'#bac3a8','stroke-width':.045,'stroke-dasharray':'.1 .16',opacity:.5})}else for(const x of [1,3,6.5,10,14,17])plant(x,21.65,.24);
  // Low-contrast route, so the furniture remains the main visual layer.
  node('path',{d:'M8 22L8 6M8 13L8.6 10L16 10',fill:'none',stroke:'#bac3a8','stroke-width':.045,'stroke-dasharray':'.1 .16',opacity:.5});
  const bar=scene.bar,[bx,by,br,bt]=bar.backCounter,[cx,cy,cr,ct]=bar.publicCounter;
  rect(bx,by,br-bx,bt-by,'#6c715e',{rx:.06,stroke:'#c2c5ac','stroke-width':.035});rect(cx,cy,cr-cx,ct-cy,'url(#wood)',{rx:.08,stroke:'#d6b98a','stroke-width':.045});
  for(const s of bar.stools){node('circle',{cx:s.plan[0],cy:22-s.plan[1],r:.24,fill:'#b18c5f',stroke:'#dbc59a','stroke-width':.03});node('circle',{cx:s.plan[0],cy:22-s.plan[1],r:.16,fill:'#8a6b4a'})}label(1.15,10,'БАР',.27,{transform:'rotate(-90 1.15 12)',fill:'#d2c3a5','letter-spacing':.1});
  rect(5,2.96,1.3,.58,'url(#wood)',{rx:.04});rect(11.15,1.4,2.6,.7,'#9b8b64',{rx:.12});rect(11.2,1.94,2.5,.14,'#b3a17a',{rx:.04});rect(.3,2.45,.65,2.25,'#7a7256',{rx:.04});for(let y=2.6;y<4.6;y+=.27)line([.4,y],[.85,y],{stroke:'#c5b993','stroke-width':.04});rect(16.25,5.5,.7,.85,'#73806c');
  for(const t of scene.tables){
   const [x,y]=t.plan,selected=t.id===chosen,tableWidth=t.dimensions?.[0]||1.65;
   const g=node('g',{class:'table-target',role:'button',tabindex:0,'aria-label':`${t.id} · ${zoneFor(t)} · ${t.seats} гост${t.seats===4?'я':'ей'}`,'aria-pressed':String(selected),'data-table':t.id});
   node('rect',{x:x-1.65,y:22-y-1.2,width:3.3,height:2.5,fill:'transparent'},undefined,g);
   if(selected)rect(x-1.16,y-1.14,2.32,2.28,'#e9c9930b',{rx:.35,stroke:'#ebce95','stroke-width':.035,'stroke-dasharray':'.08 .08'},g);
   const chair=(xc,yc,w=.43,h=.41)=>{rect(xc,yc-.045,w,h,'#111b1580',{rx:.11},g);rect(xc,yc,w,h,'#a5936e',{rx:.1,stroke:'#c5b594','stroke-width':.02},g);rect(xc+.04,yc+.08,w-.08,h-.17,'#b4a07b',{rx:.07},g)};
   if(['М04','М08','М12','V01','V02'].includes(t.id)){rect(x-.85,y+.62,1.7,.5,'#b2986c',{rx:.1},g);rect(x-.78,y+.96,1.56,.12,'#c6ab7f',{rx:.04},g);for(const dx of [-.43,.43])chair(x+dx-.22,y-.98)}else for(const dx of [-.43,.43])for(const dy of [-.95,.55])chair(x+dx-.22,y+dy);
   if(t.seats===6){chair(x-tableWidth/2-.5,y-.22,.44,.44);chair(x+tableWidth/2+.06,y-.22,.44,.44)}
   rect(x-tableWidth/2,y-.51,tableWidth,.9,'#111a13aa',{rx:.08},g);rect(x-tableWidth/2,y-.45,tableWidth,.9,selected?'url(#chosen)':'url(#wood)',{rx:.07,stroke:selected?'#f1d9a9':'#b8a077','stroke-width':.035,class:'table-top'},g);
   for(const dx of [-.56,.56])node('circle',{cx:x+dx,cy:22-y,r:.105,fill:selected?'#fff1ce':'#d4c8ab',opacity:.55},undefined,g);
   label(x,y-.105,t.id,.31,{class:'table-label',fill:selected?'#32291d':'#f2e6cc'},g);
   const choose=()=>{chosen=t.id;onSelect(chosen);update()};g.addEventListener('click',choose);g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose();svg.querySelector(`[data-table="${t.id}"]`).focus()}});
  }
  for(const w of scene.walls)line(w.a,w.b);
  for(const [a,b] of [[[0,16],[7,16]],[[9,16],[18,16]],[[16,9],[16,11.65]],[[16,12.95],[16,16]]]){line(a,b,{stroke:'#8baea2','stroke-width':.07});line([a[0]+.06,a[1]+.06],[b[0]+.06,b[1]+.06],{stroke:'#bcd6cb77','stroke-width':.02})}
  for(const [a,b] of [[[0,16],[0,22]],[[0,22],[18,22]],[[18,22],[18,16]]])line(a,b,{stroke:'#b3b797','stroke-width':.1});
  for(const d of scene.doors){if(d.id==='cloak'&&d.swing==='inward'){line(d.b,[d.b[0]-(d.b[1]-d.a[1]),d.b[1]],{stroke:'#aaa68a','stroke-width':.035});node('path',{d:'M4.4 19.45Q3.2 19.45 3.2 18.25',fill:'none',stroke:'#858b72','stroke-width':.025});continue}const [x,y]=d.a,[r,t]=d.b,dx=r-x,dy=t-y;line(d.a,[x+dx*.7-dy*.7,y+dx*.7+dy*.7],{stroke:'#b6af90','stroke-width':.035});node('path',{d:`M${r} ${22-t}Q${r-dy*.4} ${22-t-dx*.4} ${x+dx*.7-dy*.7} ${22-y-dx*.7-dy*.7}`,fill:'none',stroke:'#858b72','stroke-width':.025})}
  label(8,15.3,'ОСНОВНОЙ ЗАЛ',.35,{class:'zone-label'});label(9,21.1,'ТЕРРАСА',.35,{class:'zone-label'});label(20,15.5,'VIP-ЗАЛ',.35,{class:'zone-label'});label(20,8.2,'КУХНЯ',.28,{class:'service-label'});label(2.4,3.35,'Гардероб',.27,{class:'service-label'});label(2.2,1.1,'Санузлы',.27,{class:'service-label'});label(18,1.5,'Мойка',.27,{class:'service-label'});label(22,1.5,'Персонал',.27,{class:'service-label'});label(5.65,3.85,'Хостес',.27);label(12.45,2.65,'Ожидание',.27);label(18,5.7,'Выдача',.24,{fill:'#a1aa94'});label(8,-.65,'ГЛАВНЫЙ ВХОД',.3,{'letter-spacing':.055});label(22.8,-.6,'Служебный вход',.22,{fill:'#8e9982'});label(8,16.55,'НА ТЕРРАСУ',.23,{fill:'#bcc7ab','letter-spacing':.04});
  const camera=scene.views[getCurrent()].position,x=camera[0]+scene.originPlan[0],y=camera[1]+scene.originPlan[1];
  node('circle',{cx:x,cy:22-y,r:.34,fill:'#8ec5d624'});node('circle',{cx:x,cy:22-y,r:.17,fill:'#9ed3df',stroke:'#effaff','stroke-width':.04});
  const z=scene.zones.find(z=>z.id===zone);svg.setAttribute('viewBox',z?`${z.bounds[0]-.65} ${22-z.bounds[3]-.7} ${z.bounds[2]-z.bounds[0]+1.3} ${z.bounds[3]-z.bounds[1]+1.6}`:'-1.1 -1.1 26.2 24.7');
  svg.style.height=zone==='terrace'?'auto':'';svg.style.minHeight=zone==='terrace'?'0':'';
  $('#map-position').textContent=scene.views[getCurrent()].label;const table=scene.tables.find(t=>t.id===chosen);$('#map-table-name').textContent=chosen;$('#map-table-zone').textContent=zoneFor(table);$('#map-table-seats').innerHTML=icon('guests')+`До ${table.seats} гостей`;
  const tableView=(scene.tableViews||{'М07':'seat'})[chosen];$('#map-seat').hidden=!tableView;$('#map-table-note').textContent=tableView?'Можно посмотреть с места гостя':'Выберите дату и время для этого стола.';
 }
 $('#plan').onclick=()=>{$('#floorplan').showModal();update()};$('#close-plan').onclick=()=>$('#floorplan').close();$('#map-seat').onclick=()=>{$('#floorplan').close();onView((scene.tableViews||{'М07':'seat'})[chosen])};
 $('#map-book').onclick=()=>{$('#floorplan').close();onReserve(chosen)};
 $('#plan-zones').addEventListener('click',e=>{const b=e.target.closest('[data-zone]');if(!b)return;zone=b.dataset.zone;$('#plan-zones').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));const tables=scene.tables.filter(t=>zone==='hall'?t.id.startsWith('М'):zone==='terrace'?t.id.startsWith('Т'):zone==='vip'?t.id.startsWith('V'):true);if(!tables.some(t=>t.id===chosen))chosen=tables[0].id;onSelect(chosen);update()});
 $('#map-zoom').onclick=()=>{const zoomed=$('.map-scroll').classList.toggle('zoomed');$('#map-zoom').setAttribute('aria-pressed',zoomed);$('#map-zoom').setAttribute('aria-label',zoomed?'Показать план целиком':'Увеличить план')};
 return update;
}
