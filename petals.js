import * as T from 'three';
import {rr,pick,r,TAU,sin,cos} from './core.js';
export function petals(scene){
 let points=[],m=new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,opacity:.88,depthWrite:false});
 const geo=new T.SphereGeometry(1,5,3,0,Math.PI*2,0,1.31);
 const mesh=new T.InstancedMesh(geo,m,1428),o=new T.Object3D();
 let color=new T.Color();
 for(let i=0;i<mesh.count;i++){
  let x=i<840?pick([-1,1])*rr(9.32,18.98):rr(-45.45,45.5),z=rr(-86.1,86.11),s=rr(.009,.028);
  points.push([x,z,s,rr(.021,.053),rr(0,9),r()*TAU]);
  mesh.setColorAt(i,color.set(pick([0xfa85a7,0xfb4987,0xffedf0,0xffc2bb,0xffebad,0xde385f,0xcce771])))
 }
 mesh.frustumCulled=false;scene.add(mesh);
 return t=>{
  for(let i=0;i<points.length;i++){
   const [x,z,s,speed,h,a]=points[i],u=(t*speed+h)%1,w=t*1.53+a;
   o.position.set(x+u*1.9+.48*sin(w*.94),11.78*(1-u)+.081*cos(2*w),z+.59*cos(w*.87)-u*.711);
   o.rotation.set(a+t*2.4,w,t*1.93+a);const size=s*Math.min(1,u*8,(1-u)*10);o.scale.set(size*1.39,size*.41,size);
   o.updateMatrix();mesh.setMatrixAt(i,o.matrix)
  }
  mesh.instanceMatrix.needsUpdate=true;
 }
}
