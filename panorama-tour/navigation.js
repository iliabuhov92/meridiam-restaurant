// Doorways are the visual anchors, even when a shortcut skips a camera stop.
export function directions(scene,name){
 const routes=scene.walkLinks[name]||[];
 const links=routes.map(({target})=>({target,anchor:scene.views[target].position}));
 if(name==='terrace'||name==='aisle'){
  const door=links.find(l=>l.target==='terrace-door');
  if(door)door.target=name==='terrace'?'aisle':'terrace';
 }
 if(name==='entrance')links.push({target:'waiting',anchor:[1.9,-8.8]});
 if(name==='host'||name==='waiting')links[0].anchor=[-2.55,-6.75];
 return links;
}
const paths={up:'M12 20V4M5 11l7-7 7 7',left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',down:'M12 4v16M5 13l7 7 7-7'};
export function navigation(scene,layer,visit,warm){
 const mini=document.querySelector('#mini'),dot=mini.querySelector('#bearing');
 mini.querySelector('#mini-tables').innerHTML=scene.tables.map(t=>`<rect data-id="${t.id}" x="${10*t.plan[0]-7}" y="${216-10*t.plan[1]}" width="14" height="8" rx="2"/>`).join('');
 const labels={aisle:'Основной зал',bar:'Бар',waiting:'Ожидание'};
 let links=[],pos=[],selected='',positions=[];
 function build(name){
  pos=scene.views[name].position;layer.replaceChildren();
  document.querySelector('#zone-name').textContent=labels[name]||scene.views[name].label;
  links=directions(scene,name).map(({target,anchor})=>{
   const button=document.createElement('button'),label=labels[target]||scene.views[target].label;
   button.className='direction';button.dataset.target=target;button.setAttribute('aria-label','Перейти: '+label);
   button.innerHTML='<i><svg viewBox="0 0 24 24" aria-hidden="true"><path/></svg></i><span></span>';
   button.lastChild.textContent=label;button.onclick=()=>visit(target);
   button.onpointerenter=button.onfocus=()=>warm(target);layer.append(button);
   return {button,path:button.querySelector('path'),angle:Math.atan2(anchor[0]-pos[0],anchor[1]-pos[1])};
  });
 }
 function draw(yaw,pitch,fov,fade,table){
  const w=innerWidth,h=innerHeight,narrow=w<760,short=h<500;
  const u=pos[0]+scene.originPlan[0],v=22-pos[1]-scene.originPlan[1];
  dot.setAttribute('transform',`translate(${u*10} ${v*10}) rotate(${-yaw*180/Math.PI})`);
  if(selected!==table){
   selected=table;mini.querySelectorAll('rect').forEach(r=>r.classList.toggle('chosen',r.dataset.id===table));
  }
  const focal=h/(2*Math.tan(fov/2)),margin=narrow?70:w*.135;
  const used=[];positions=[];
  for(const item of links){
   const {button,angle,path}=item,a=angle+yaw,dx=Math.sin(a),dz=Math.cos(a);
   const px=w*.5+focal*dx/Math.max(.01,dz);
   const front=dz>0&&px>margin&&px<w-margin;
   let side=front?'up':dz<-.77?'down':dx<0?'left':'right';
   let x=front?px:side==='down'?w*.5:0;
   let y=front?Math.max(98,Math.min(h*.53,h*.49+Math.sin(pitch)*focal*.64)):side==='down'?h-(short?92:120):h*.52;
   if(side!==button.dataset.side){
    if(button.dataset.side&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
     button.getAnimations().forEach(a=>{if(a.id==='turn')a.cancel()});
     button.animate([{opacity:.3},{opacity:1}],{duration:210,id:'turn'});
    }
    item.width=0;button.dataset.side=side;path.setAttribute('d',paths[side]);
   }
   if(!item.width||item.viewport!==w||item.height!==h){
    item.width=button.offsetWidth;item.viewport=w;item.height=h;
   }
   const width=item.width;
   if(!front&&side!=='down')x=side==='left'?width/2+w*.026:w-width/2-w*.026;
   x=Math.max(width/2+7,Math.min(w-width/2-7,x));
   const free=yy=>used.every(p=>Math.abs(x-p.x)>(p.width+width)/2+6||Math.abs(yy-p.y)>61);
   const possible=[y,y-72,y+72,y-144,y+144,h*.35,h*.65,84,h-76].find(yy=>yy>=78&&yy<h-68&&free(yy));
   y=possible??y;
   const visible=fade>.62&&possible!==undefined;
   button.inert=!visible;button.classList.toggle('shown',visible);
   button.style.transform='translate3d('+x.toFixed(1)+'px,'+y.toFixed(1)+'px,0) translate(-50%,-50%)';
   if(visible){used.push({x,y,width});positions.push({x,y,width})}
  }
 }
 function covered(x,y){
  return positions.some(p=>Math.abs(x-p.x)<p.width/2+32&&Math.abs(p.y-y)<60)||
   (innerWidth>=760&&innerHeight>=550&&x<260&&y>innerHeight-245);
 }
 return {build,draw,covered};
}
