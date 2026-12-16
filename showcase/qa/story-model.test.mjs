import assert from 'node:assert/strict';
import {frameAt,END} from '../story-model.mjs';
// Both layouts must remain bounded through all intermediate frames, including reverse playback.
for(const mobile of [false,true]){
 const frames=[];
 for(let n=0;n<=END*100;n++){
  const f=frameAt(n/100,mobile);frames.push(f);
  for(const key of ['room','reservation','dish','browser','build']){
   const [x,y,w,h]=f[key];
   assert([x,y,w,h].every(Number.isFinite),`${key}: finite geometry`);
   assert(x>=0&&y>=0&&w>0&&h>0&&x+w<=100.01&&y+h<=100.01,`${key}: inside viewport`);
   assert(f[key+'Opacity']>=0&&f[key+'Opacity']<=1,`${key}: opacity`);
  }
  if(n>0)for(const key of ['room','reservation','dish','browser'])
   assert(Math.max(...f[key].map((v,i)=>Math.abs(v-frames[n-1][key][i])))<2,`${key}: no positional jump`);
 }
 for(let n=END*100;n>=0;n--)assert.deepEqual(frameAt(n/100,mobile),frames[n],'Reverse scrolling restores the exact same frame');
 const handoff=frameAt(2.85,mobile);
 assert(handoff.reservationOpacity>0&&handoff.dishOpacity>0,'Card and dish coexist during handoff');
 const site=frameAt(3.95,mobile);
 assert(site.dishOpacity>0&&site.browserOpacity>0,'Dish and site coexist during handoff');
 assert.equal(frameAt(0,mobile).roomOpacity,1);
 assert.equal(frameAt(END,mobile).roomOpacity,0,'Room is released before the end');
 assert.equal(frameAt(END,mobile).dishOpacity,0,'Dish is released before the end');
 assert.equal(frameAt(END,mobile).buildProgress,1,'All four work stages are complete');
}
console.log('PASS: mobile/desktop bounds, continuous object positions, overlapping handoffs, reversible frames, releases.');

const {mobileSceneAt}=await import('../story-model.mjs');
for(let scene=0;scene<9;scene++){
 const start=(scene+.01)/9*END,end=(scene+.99)/9*END;
 assert.deepEqual(mobileSceneAt(start),mobileSceneAt(end),'A mobile scene stays complete throughout its scroll interval');
 assert.equal(mobileSceneAt(start).scene,scene);
 assert.deepEqual(mobileSceneAt(end),mobileSceneAt(start),'Reverse scroll restores the same held scene');
}
assert.deepEqual([5,6,7,8].map(i=>mobileSceneAt((i+.5)/9*END).process),[0,1,2,3]);
console.log('PASS: nine complete mobile states and four distinct work stages.');

const {workFrameAt}=await import('../story-model.mjs');
for(let i=0;i<4;i++){
 const f=workFrameAt(5+i+.3);
 assert.equal(f.step,i,'Each work stage has its own scroll interval');
 assert.equal(f.panels[i].opacity,1,'The active work scene holds fully visible');
 assert.equal(f.panels.filter(p=>p.opacity>0).length,1,'Only the complete scene is visible on its plateau');
}
for(let i=1;i<4;i++){
 const f=workFrameAt(5+i-.12);
 assert(f.panels[i-1].opacity>0&&f.panels[i].opacity>0,'Adjacent work scenes overlap during handoff');
}
assert.deepEqual([0,.2,.4,.6].map(x=>workFrameAt(7+x).feature),[0,1,2,3],'All four features get a distinct demonstration');
const forward=Array.from({length:401},(_,i)=>workFrameAt(5+i/100));
for(let i=400;i>=0;i--)assert.deepEqual(workFrameAt(5+i/100),forward[i],'Work animation reverses exactly');
console.log('PASS: four work plateaus, overlapping transitions, four feature demonstrations, reversible sequence.');

const {mobileFrameAt}=await import('../story-model.mjs');
for(let scene=0;scene<9;scene++){
 const a=mobileFrameAt((scene+.1)/9*END),b=mobileFrameAt((scene+.6)/9*END);
 assert.equal(a.active,scene);assert.equal(b.active,scene);
 assert.equal(a.mix,0);assert.equal(b.mix,0,'Each mobile scene has a full reading plateau');
 if(scene<8){const mid=mobileFrameAt((scene+.84)/9*END);assert(mid.mix>.49&&mid.mix<.51,'Mobile artwork overlaps at the midpoint');}
}
const mobileFrames=Array.from({length:901},(_,i)=>mobileFrameAt(i/100));
for(let i=900;i>=0;i--)assert.deepEqual(mobileFrameAt(i/100),mobileFrames[i],'Mobile blends are position-driven and exactly reversible');
for(let scene=1;scene<9;scene++){
 const before=mobileFrameAt(scene-.00001),after=mobileFrameAt(scene+.00001);
 assert(before.mix>.999&&after.mix===0&&before.active===after.active,'No visual reset across a mobile scene boundary');
}
console.log('PASS: mobile reading plateaus, overlapping artwork, continuous boundaries and exact reverse playback.');
