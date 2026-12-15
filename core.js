import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as T from 'three';
import calcite from './calcite.jpg';
import humus from './humus.jpg';
import thassos from './thassos.jpg';
import floor from './floor.jpg';
import plaster from './plaster.jpg';
import normal from './plastern.jpg';
import floorN from './floorn.jpg';

let seed=421515;
// Keep procedural additions independent of the original garden layout.
export function withSeed(value,fn){
 const original=seed;
 seed=value>>>0;
 try{return fn()}finally{seed=original}
}
export const r=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
export const rr=(a,b)=>a+(b-a)*r(),pick=a=>a[Math.floor(r()*a.length)];
export const V=T.Vector3,pi=Math.PI,TAU=2*pi,{cos,sin,sqrt,abs,min,max}=Math;
export const solids=[],ground=[],time={value:0};
export const circle=(x,z,r)=>solids.push([x,z,r]);
export const wall=(x,z,w,d)=>solids.push([x,z,w/2,d/2]);
export function canvas(w,h,paint,repeat=false){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 paint(c.getContext('2d'),w,h);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
 if(repeat)tex.wrapS=tex.wrapT=T.RepeatWrapping;return tex;
}
export const materials={},M=materials;
export async function textures(){
 const loader=new T.TextureLoader();
 const [p,n,f,m,rock,slab,soil]=await Promise.all([plaster,normal,floor,floorN,calcite,thassos,humus].map(async(url,i)=>{
  const t=await loader.loadAsync(url);t.anisotropy=8;t.wrapS=t.wrapT=T.RepeatWrapping;
  if(i%2===0)t.colorSpace=T.SRGBColorSpace;return t;
 }));
 slab.colorSpace=T.SRGBColorSpace; M.plan=[];M.soil=soil;M.calcite=rock;M.thassos=slab;M.micro=n;
 const mat=(map,normalMap,bump,v,shininess=15,specular=0x080808)=>{
  let s=new T.MeshPhongMaterial({vertexColors:true,map,normalMap,normalScale:new T.Vector2(bump,bump),specular,shininess});
  s.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>', 'vec3 texel = texture2D(map,vMapUv).rgb;float L=dot(texel,vec3(0.33,0.55,0.12));'+v)};
  s.customProgramCacheKey=()=>v;return s;
 };
 M.stone=new T.MeshPhongMaterial({vertexColors:true});
 M.moss=mat(p,n,1,'diffuseColor.rgb*=vec3(0.18+L*3.6)+0.45*(texel-L);');
 M.tile=mat(f,m,.66,'diffuseColor.rgb*=vec3(0.19+sqrt(L)*1.66)+0.54*(texel-L);',38,0x151513);
 let pave=M.tile.onBeforeCompile;
 M.tile.onBeforeCompile=shader=>{
  pave(shader);shader.uniforms.patina={value:p};
  shader.fragmentShader='uniform sampler2D patina;\n'+shader.fragmentShader.replace('#include <color_fragment>', `
  #include <color_fragment>
  vec2 path=vMapUv*4.73;
  float moss=texture2D(patina,vMapUv*1.15).g;
  float grain=texture2D(patina,vMapUv*6.7).g;
  float against=1.0-smoothstep(.19,1.08,abs(path.x+0.61));
  against+=1.0-smoothstep(.23,1.33,abs(path.x+4.9));
  float stain=smoothstep(.25,.48,moss+grain*.371+against*.073-L*.54);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.164,.239,.04)*(grain+.48),stain*.86);
  `)
 };
 M.rock=mat(p,n,.8,'diffuseColor.rgb*=vec3(0.42+L*2.52)+0.32*(texel-L);');
 M.plain=new T.MeshLambertMaterial({vertexColors:true});
 M.brass=new T.MeshPhongMaterial({vertexColors:true,specular:0xcfac72,shininess:18});
 M.blue=mat(p,n,.23,'diffuseColor.rgb*=vec3(0.58+L*2.23);',40,0x121619);
 M.trim=new T.MeshPhongMaterial({vertexColors:true,map:canvas(512,128,(c,w,h)=>{
  c.fillStyle='#fdf8e8';c.fillRect(0,0,w,h);c.strokeStyle='#2b6692';c.lineWidth=10;
  c.beginPath();for(let i=0;i<4;i++) {
    let x=i*128;c.moveTo(x,19);for(let [u,v] of [[106,19],[106,86],[59,86],[59,61],[82,61],[82,41],[36,41],[36,108],[128,108],[128,19]])c.lineTo(x+u,v);
  }c.stroke();c.fillStyle='#244977';c.fillRect(0,0,w,6);c.fillRect(0,h-6,w,6);
 },true)});
}
const batches=new Map(),mat4=new T.Matrix4(),nmat=new T.Matrix3(),v=new V(),nn=new V(),quat=new T.Quaternion(),eul=new T.Euler(),pos=new V(),scl=new V(),c=new T.Color();
export function add(geo,material,col,x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1,scale=0){
 let b=batches.get(material);if(!b){b={p:[],n:[],u:[],c:[],i:[]};batches.set(material,b)}
 const start=b.p.length/3;
 if(ry?.isQuaternion)quat.copy(ry);else quat.setFromEuler(eul.set(rx,ry,rz,'YXZ'));
 mat4.compose(pos.set(x,y,z),quat,scl.set(sx,sy,sz));nmat.getNormalMatrix(mat4);
 let {position,normal,uv,color}=geo.attributes;c.set(col);
 for(let i=0;i<position.count;i++){
  v.fromBufferAttribute(position,i).applyMatrix4(mat4);nn.fromBufferAttribute(normal,i).applyNormalMatrix(nmat);
  b.p.push(v.x,v.y,v.z);b.n.push(nn.x,nn.y,nn.z);
  if(scale>0){let a=abs(nn.x),h=abs(nn.y),d=abs(nn.z);
   if(h>a&&h>d)b.u.push(v.x/scale,-v.z/scale);
   else b.u.push((a>d?v.z:v.x)/scale,v.y/scale);
  }else b.u.push(uv?.getX(i)||0,uv?.getY(i)||0);
  if(color)b.c.push(c.r*color.getX(i),c.g*color.getY(i),c.b*color.getZ(i));else b.c.push(c.r,c.g,c.b);
 }
 if(geo.index)for(let i of geo.index.array)b.i.push(start+i);else for(let i=0;i<position.count;i++)b.i.push(start+i)
}
export function flush(scene){
 batches.forEach((b,m)=>{
  let g=new T.BufferGeometry();for(let [name,data,n] of [['position',b.p,3],['normal',b.n,3],['uv',b.u,2],['color',b.c,3]])g.setAttribute(name,new T.Float32BufferAttribute(data,n));
  g.setIndex(b.i);const obj=new T.Mesh(g,m);obj.castShadow=m.cast!==false;obj.receiveShadow=true;obj.name='Garden '+(m.name||m.type);scene.add(obj);
 });batches.clear()
}
const cube=new T.BoxGeometry(1,1,1),plane=new T.PlaneGeometry(),sphere=new T.SphereGeometry(1,12,8),ball=new T.IcosahedronGeometry(1,0);
export const white=0xfffdf5,cream=0xf0e9d9,ivory=0xe1dcca,blue=0x165998,gold=0xe2ac52;
const bevels=new Map();
export function box(x,y,z,w,h,d,color=white,mat=M.stone,ry=0,rx=0,rz=0){
 if((mat===M.stone||mat===M.marble)&&y>=-.4&&y<13&&min(w,h,d)>.083&&w+d>1.12&&max(w,h,d)<18&&abs(z)<110){
  const id=w+' '+h+' '+d;
  if(!bevels.has(id))bevels.set(id,mergeVertices(new RoundedBoxGeometry(w,h,d,1,min(.026,min(w,h,d)*.126)),.000001));
  return add(bevels.get(id),mat,color,x,y,z,rx,ry,rz,1,1,1,2.9);
 }
 add(cube,mat,color,x,y,z,rx,ry,rz,w,h,d,mat===M.trim?0:2.9)
}
export function panel(x,y,z,w,h,mat,ry=0,rx=0,col=0xffffff){
 add(plane,mat,col,x,y,z,rx,ry,0,w,h,1,0)
}
export function bulb(x,y,z,w,h,d,color,mat=M.plain,rot=0,small=false){
 add(small?ball:sphere,mat,color,x,y,z,0,rot,0,w,h,d,2)
}
export function lathe(x,y,z,profile,col=white,mat=M.stone,segs=36,scale=1){
 let g=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),segs);
 add(g,mat,col,x,y,z,0,0,0,scale,scale,scale,0);
}
export function cyl(x,y,z,rad,h,col=white,mat=M.stone,segments=24,rtop=rad,rot=0){
 add(new T.CylinderGeometry(rtop,rad,h,segments),mat,col,x,y,z,0,rot,0,1,1,1,0)
}
const rodGeo=new T.CylinderGeometry(1,1,1,7,1,true),q=new T.Quaternion(),up=new V(0,1,0),dir=new V();
export function line(a,b,r,col=cream,mat=M.plain){
 dir.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);const length=dir.length();
 q.setFromUnitVectors(up,dir.normalize());
 add(rodGeo,mat,col,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,0,q,0,r,length,r)
}
export function tube(points,r,col,mat=M.plain,detail=6){
 const path=new T.CatmullRomCurve3(points.map(p=>new V(...p)));
 add(new T.TubeGeometry(path,points.length*2,r,detail,false),mat,col,0,0,0);return path;
}
export function offset(x,z,angle){
 return (a,b)=>[x+cos(angle)*a+sin(angle)*b,z-sin(angle)*a+cos(angle)*b]
}
// A clear walking lane from the west arcade between the olive and the pier.
export function clearing(x,z){
 const u=max(-26,min(-9,x));
 return Math.hypot(x-u,z-46.06+.224*(u+22.9));
}
export function patch(x,z,w,d,y=.006,clr=0x7d922c){
 // One distance-field union is built in edges.js, preserving the garden seed.
 for(let i=0;i<30;i++)r();
 M.plan.push([x,z,w,d]);
}
export function darkSpot(){
 const s=new T.MeshBasicMaterial({transparent:true,map:canvas(128,128,c=>{const gr=c.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'#132108da');gr.addColorStop(.55,'#17210a7a');gr.addColorStop(1,'#23390c00');c.fillStyle=gr;c.fillRect(0,0,128,128)}),depthWrite:false,vertexColors:true});
 s.cast=false;return s
}
export function shadow(x,z,w,d,y=.014){
 M.shade??=darkSpot();panel(x,y,z,w,d,M.shade,0,-pi/2)
}
