// Shared projection for picking, labels and floor markers. Z is height in the scene.
export function project(position,camera,yaw,pitch,fov,width,height){
 const x=position[0]-camera[0],y=position[2]-camera[2],z=camera[1]-position[1];
 const qx=Math.cos(yaw)*x-Math.sin(yaw)*z,qz=Math.sin(yaw)*x+Math.cos(yaw)*z;
 const qy=Math.cos(pitch)*y+Math.sin(pitch)*qz,depth=-(-Math.sin(pitch)*y+Math.cos(pitch)*qz);
 const t=Math.tan(fov/2);return {x:(qx/(depth*t*width/height)+1)*width/2,y:(1-qy/(depth*t))*height/2,depth};
}
export function screenUV(clientX,clientY,width,height,yaw,pitch,fov){
 const t=Math.tan(fov/2),x=(clientX/width*2-1)*width/height*t,y=(1-clientY/height*2)*t,z=-1;
 const qy=Math.cos(pitch)*y-Math.sin(pitch)*z,qz=Math.sin(pitch)*y+Math.cos(pitch)*z;
 const qx=Math.cos(yaw)*x+Math.sin(yaw)*qz,zz=-Math.sin(yaw)*x+Math.cos(yaw)*qz;
 return [((Math.atan2(qx,-zz)/Math.PI/2+.5)%1+1)%1,Math.asin(qy/Math.hypot(qx,qy,zz))/Math.PI+.5];
}
export function decodeIndex(byte){return Math.round(byte*32/255)}
export function indexAtUV(ids,width,height,u,v){
 const x=Math.min(width-1,Math.floor(((u%1+1)%1)*width));
 const y=Math.min(height-1,Math.max(0,Math.floor((1-v)*height)));
 return ids[y*width+x]||0;
}
