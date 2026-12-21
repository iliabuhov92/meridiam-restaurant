export function dishArt(d){
 const button=document.createElement('button');
 button.type='button';button.className='dish-open';button.dataset.details=d.id;
 button.setAttribute('aria-label','Состав и порция блюда «'+d.name+'»');
 if(d.image){
  const img=new Image();img.alt='';img.loading='lazy';img.className='dish-photo';img.src=d.imageURL||d.image;button.append(img);
 }
 const more=document.createElement('span');more.textContent=d.portion+'  ↗';button.append(more);
 return button.outerHTML;
}
export function bindDishes(root,get){
 root.addEventListener('click',e=>{
  const id=e.target.closest('[data-details]')?.dataset.details;
  if(!id)return;
  const d=get().find(d=>d.id===id);if(!d)return;
  const card=document.createElement('dialog');card.className='dish-detail';card.setAttribute('aria-label',d.name);
  if(d.image){const img=new Image();img.src=d.imageURL||d.image;img.alt=d.name;card.append(img)}
  for(const [tag,txt] of [['small',d.category],['h2',d.name],['p',d.description],['strong',d.portion+'  ·  '+d.price.toLocaleString('ru-RU')+' ₽'],['button','Вернуться в меню']]){
   const el=document.createElement(tag);el.textContent=txt;card.append(el);
  }
  card.querySelector('button').onclick=()=>card.close();
  card.onclose=()=>card.remove();document.body.append(card);card.showModal();
 });
}
export function seatPhoto(root,scene,id,path){
 root.querySelector('.seat-photo')?.remove();
 const view=scene.views[scene.tableViews[id]];if(!view)return;
 const box=document.createElement('div');box.className='seat-photo';
 const u=((.5-view.yaw/(2*Math.PI))%1+1)%1;
 for(const offset of [-1,0,1]){
  const img=new Image();img.alt=offset?'':'Вид от стола '+id;
  img.src=path+(view.preview||view.image);
  img.style.left=(50+(offset-u)*320)+'%';
  img.style.top=(50-(.5-view.pitch/Math.PI)*320)+'%';box.append(img);
 }
 root.prepend(box);
}
