import {sunGLSL,SUN} from './sun.js';
import * as T from 'three';
import {V,pi,TAU,cos,sin,abs,sqrt,min,max,r,rr,pick,offset,M,box,line,bulb,white,cream,ivory,gold,blue,panel,add,lathe,cyl,tube,circle,wall,patch,shadow,ground,flush,time} from './core.js';
import {column,arch,bench} from './orders.js';
import {sign} from './signs.js';
import {bed,bush,tuft,vine,spill,creeper,urn} from './flora.js';
import {lamp,chandelier} from './lanterns.js';
const lapis=0x164678,indigo=0x163659,azure=0x2e7fab,aureate=0xc99847;
const sides=[-1,1];
import {spray,lotus} from './flora.js';
import {fountainImpactGLSL,fountainSites} from './fountain-impact.js';
import {fountain} from './fountain.js';
import {Reflector} from 'three/addons/objects/Reflector.js';
const waterY=-.086;
export const lakes=[[0,0,12.4],[-77,-28,6.65],[28,77,6.65]];
export function poolFree(x,z){
 if(Math.abs(Math.abs(z)-56)<2.14)return true;
 for(let [l,h,r] of lakes){
  if(Math.hypot(x,z-max(l,min(z,h)))<r+.24)return false
 }
 return true
}
function pathShape(a,b,r,shape){
 if(a===b)shape.absarc(0,-a,r,0,TAU);
 else{shape.absarc(0,-a,r,0,pi);shape.lineTo(-r,-b);shape.absarc(0,-b,r,pi,TAU)}
 shape.closePath();return shape
}
export function inlay(x,z,r,y=.018){
 add(new T.CircleGeometry(1,76),M.sunburst,white,x,y,z,-pi/2,0,0,r,r,1)
}
function edging(a,b,r){
 function edge(x,z,ang,l){
  box(x,-.21,z,l,.619,.569,white,M.stone,ang);
  box(x,.124,z,l,.095,.647,white,M.marble,ang);
  const off=offset(x,z,ang);
  for(let [d,w,col,ma] of [[-.543,.052,gold,M.brass],[-.781,.403,white,M.trim],[-1.02,.041,indigo,M.blue]]){
   let [X,Z]=off(0,d);box(X,.009,Z,l*(b===a?1.062:1.018),.02,w,col,ma,ang)
  }
 }
 for(let s of sides){
  if(a!==b)for(let i=0;i<35;i++)edge(s*(r+.228),a+(i+.5)*1.4,-s*pi/2,1.399);
  let n=r>10?28:16,z=s<0?a:b;
  for(let i=0;i<n;i++){
   let ang=(i+.5)*pi/n+(s<0?pi/2:-pi/2);
   edge(sin(ang)*(r+.228),z+cos(ang)*(r+.228),ang+pi,2*(r+.345)*Math.tan(pi/(2*n)))
  }
 }
}
function lily(x,z,dx,dz){
 for(let k=0;k<9;k++){
  let u=rr(.15,2.44),v=rr(-1.23,1.23),X=x+dx*u-dz*v,Z=z+dz*u+dx*v,d=rr(.161,.463);
  spray(15,X,-.081+rr(.001,.016),Z,d,d,r()*TAU,pi*.5,0xffffff,rr(.90,1.49),2);
  if(r()<.114)lotus(X,Z,d*.34)
 }
 for(let j=0;j<3;j++)tuft(x+rr(-.31,.31),-.127,z+rr(-.27,.27),rr(.4,1.03),pick([3,3,6,13]));
}
function paving(scene){
 const outer=new T.Shape(),water=[];
 outer.moveTo(-60,110);outer.lineTo(60,110);outer.lineTo(60,-110);outer.lineTo(-60,-110);outer.closePath();
 for(let [a,b,r] of lakes){
  outer.holes.push(pathShape(a,b,r,new T.Path()));
  water.push(pathShape(a,b,r+.06,new T.Shape()));
  edging(a,b,r);
  if(!a){
   for(let j=0;j<46;j++){
    let th=rr(0,TAU);lily(12.02*sin(th),12.02*cos(th),-sin(th),-cos(th))
   }
  }else for(let s of sides) for(let j=0;j<33;j++)lily(s*6.41,rr(a,b),-s,0);
 }
 const floorGeo=new T.ShapeGeometry(outer,48);
 box(0,-3.04,0,120,4.83,220,cream);
 for(let s of sides){
  const z=s*56;
  box(0,.103,z,15.73,.263,4.82,cream);
  for(let side of sides){
   box(0,.289,z+side*2.31,15.8,.16,.259,white);
   box(0,.926,z+side*2.31,15.7,.124,.203,cream);
   box(0,.783,z+side*2.31,15.7,.066,.161,white);
   for(let j=-22;j<=22;j++)cyl(j*.346,.613,z+side*2.31,.078,.643,white,M.stone,8,.052);
   for(let j=-1;j<=1;j++){
    box(j*7.62,.699,z+side*2.31,.552,1.103,.552,white);
    box(j*7.62,1.264,z+side*2.31,.643,.103,.643,white);
    lamp(j*7.62,1.323,z+side*2.31,.864);
   }
   wall(0,z+side*2.31,15.85,.317)
  }
  ground.push([0,z,7.92,2.48,.231]);
  inlay(0,z,1.516,.242);
  if(s===1)for(let side of sides){
   box(side*12.44,.007,0,.069,.019,173,lapis,M.blue);
   box(side*12.26,.005,0,.051,.016,173,gold,M.brass);
   for(let i=0;i<45;i++)box(side*12.81,.008,(i-22)*3.819,3.821,.021,.401,white,M.trim,pi/2)
  }
  for(let x of [-9.926,9.926])for(let z0 of [20,40,56,80])inlay(x,z0*s,1.836);
  inlay(0,16.92*s,2.88);
 }
 for(const [x,z,s] of fountainSites)fountain(scene,x,z,s);
 return {water,floorGeo};
}
function waves(){
 const w=256,n=w*w,ar=new Float32Array(n),buf=new Uint8Array(n*4),acc=new Float32Array(n);
 for(let j=0;j<58;j++){
  let k=rr(3,25),a=r()*TAU,ph=r()*TAU,A=1/Math.pow(k,1.46);
  let dx=Math.round(cos(a)*k)*TAU/w,dy=Math.round(sin(a)*k)*TAU/w;
  for(let i=0;i<n;i++)ar[i]+=sin((i%w)*dx+Math.floor(i/w)*dy+ph)*A
 }
 for(let i=0;i<n;i++){
  let x=i%w,y=i>>8;
  const f=(u,v)=>ar[(u&255)+((v&255)<<8)];
  let a=(f(x+1,y)-f(x-1,y))*2.9,b=(f(x,y+1)-f(x,y-1))*2.9;
  buf[4*i]=max(0,min(255,128+a*119));buf[4*i+1]=max(0,min(255,128+b*119));buf[4*i+3]=255;
  let u=x-a*15.5,v=y-b*15.5;
  for(let l=0;l<2;l++)for(let j=0;j<2;j++){
   let U=Math.floor(u)+l,V=Math.floor(v)+j;acc[(U&255)+((V&255)<<8)]+=(1-abs(u-U))*(1-abs(v-V))
  }
 }
 for(let i=0;i<n;i++)buf[i*4+2]=min(255,acc[i]*73);
 let tex=new T.DataTexture(buf,w,w);tex.generateMipmaps=true;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true;return tex
}
export function makePool(scene,small=false){
 const {water,floorGeo}=paving(scene);
 const vertexShader=`
 #include <common>
 #include <shadowmap_pars_vertex>
 uniform mat4 textureMatrix;
 varying vec4 vRef;
 varying vec3 vPos;
 void main(){
  vRef=textureMatrix*vec4(position,1.);
  vec4 worldPosition=modelMatrix*vec4(position,1.);
  vPos=worldPosition.xyz;
  vec3 transformedNormal=normalMatrix*normal;
  #include <shadowmap_vertex>
  gl_Position=projectionMatrix*viewMatrix*worldPosition;
 }`;
 const fragmentShader=`
 #include <common>
 #include <packing>
 #include <lights_pars_begin>
 #include <shadowmap_pars_fragment>
 #include <shadowmask_pars_fragment>
 uniform sampler2D tDiffuse,noise,stone;
 uniform float t;
 uniform vec3 events[6];
 ${fountainImpactGLSL}
 varying vec4 vRef;
 varying vec3 vPos;
 void main(){
  vec2 p=vPos.xz;
  vec3 I=normalize(cameraPosition-vPos);float depth=length(cameraPosition-vPos);
  vec3 a=texture2D(noise,p*.29+vec2(.029,-.013)*t).rgb-.5;
  vec3 b=texture2D(noise,(p.yx*vec2(-.43,.43)+vec2(.018,.021)*t)).grb-.5;
  vec3 c=texture2D(noise,p*.815+vec2(-.046,.031)*t).rgb-.5;
  vec3 impact=fountainImpacts(p,t);
  vec2 w=(a.xy+b.xy*.54+c.xy*.22)*(.28+.29*smoothstep(.19,.73,a.z+.21*b.z+.58))+impact.xy;
  for(int i=0;i<6;i++){
   float dt=t-events[i].z;
   vec2 delta=p-events[i].xy;
   float rd=length(delta),q=rd-1.13*dt;
   w+=delta/max(.0001,rd)*sin(q*38.)*exp(-q*q*17.-dt*1.26)*.98;
  }
  vec3 N=normalize(vec3(.23*w.x,1.,.23*w.y));
  vec2 dir=p-.52*I.xz/max(.39,I.y)+w*.155;
  vec2 uv=vRef.xy/vRef.w;
  float edge=max(12.4-length(p),6.65-length(vec2(p.x,abs(p.y)-clamp(abs(p.y),28.,77.))));
  float facing=clamp(dot(I,N),0.,1.);
  vec2 d=w*vec2(.024,.056)*smoothstep(.0,.4,edge)*min(1.,6./depth);
  // Preserve the full-resolution ripples when the paving uses coarser levels.
  vec3 mirr=textureLod(tDiffuse,clamp(uv+d,.001,.999),0.).rgb;
  float foc=pow(1.-facing,2.36);
  float light=getShadowMask();
  vec2 ray=dir*.388;
  float ca=texture2D(noise,ray+vec2(.023,-.018)*t+w*.03).b;
  ca+=texture2D(noise,ray.yx*.86+vec2(.033,.009)*t).b;
  ca=pow(max(0.,ca-.39),2.)*.57;
  float floorTone=texture2D(stone,dir*.26).g*4.;
  float deep=smoothstep(.0,1.72,edge);
  vec3 under=mix(vec3(.029,.456,.405),vec3(.008,.314,.293),deep);
  under*=mix(.258,1.,light)*(.54+.75*floorTone)*(smoothstep(-.22,.4,edge)*.67+.33);
  under+=vec3(.46,1.,.85)*ca*(light*.72+.12);
  // Water absorbs the red end of the spectrum. Darken and occlude the
  // shallows around the submerged plinth and the retaining walls.
  float baseDist=${fountainSites.map(([x,z,s])=>'length(p-vec2('+x.toFixed(4)+','+z.toFixed(4)+'))-'+(s*1.56).toFixed(4)).reduce((a,b)=>'min('+a+','+b+')')};
  under*=.31+.69*smoothstep(-.15,1.122,baseDist);
  under*=.52+.48*smoothstep(.0,.44,edge);
  vec3 color=mix(under,mirr*vec3(.958,1.018,1.02),.295+.648*foc);
  color=mix(color,vec3(.57,.77,.79)*(.42+.58*light),impact.z);
  vec3 H=normalize(I+${sunGLSL});
  float glint=pow(max(dot(H,N),.0),850.)*2.7;
  color+=vec3(1.,.775,.49)*light*(glint+smoothstep(.78,1.05,abs(w.x+w.y))*.88);
  color=mix(color,vec3(.60,.81,.93),1.-exp(-.000012*depth*depth));
  gl_FragColor=vec4(color,1.);
  #include <colorspace_fragment>
 }`;
 const pool=new Reflector(new T.ShapeGeometry(water,48),{textureWidth:small?512:1392,textureHeight:small?512:864,multisample:0,clipBias:.0001,shader:{uniforms:{textureMatrix:{value:null},tDiffuse:{value:null},color:{value:null}},vertexShader,fragmentShader}});
 const capture=pool.getRenderTarget().texture;
 capture.generateMipmaps=true;
 capture.minFilter=T.LinearMipmapLinearFilter;
 let ev=Array.from({length:6},()=>new V(100,100,-99)),idx=0;
 Object.assign(pool.material.uniforms,T.UniformsUtils.clone(T.UniformsLib.lights),{t:time,noise:{value:waves()},stone:{value:M.tile.map},events:{value:ev}});
 pool.material.lights=true;pool.receiveShadow=true;pool.rotation.x=-pi/2;pool.position.y=waterY;scene.add(pool);
 // A very soft reflection in the polished paving uses the pools' planar
 // capture. Layer 1 keeps this mesh out of its own reflection pass.
 const floorMat=new T.MeshPhongMaterial({name:'Paving'});
 floorMat.onBeforeCompile=shader=>{
  shader.uniforms.mirror=pool.material.uniforms.tDiffuse;
  shader.uniforms.reflectionMatrix=pool.material.uniforms.textureMatrix;
  shader.vertexShader='uniform mat4 reflectionMatrix; varying vec4 proj;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nproj=reflectionMatrix*vec4(position.xy,-.086,1.);');
  shader.fragmentShader='uniform sampler2D mirror; varying vec4 proj;\n'+shader.fragmentShader;
 };
 const uv=floorGeo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/5.43,uv.getY(i)/5.43);
 let floor=new T.Mesh(floorGeo,floorMat);
 floor.rotation.x=-pi/2;floor.renderOrder=2;floor.receiveShadow=true;floor.layers.set(1);scene.add(floor);
 pool.frustumCulled=false;
 const cast=new T.Raycaster();
 return (camera,x,y)=>{
  cast.setFromCamera(new T.Vector2(2*x/innerWidth-1,1-2*y/innerHeight),camera);
  let hit=cast.intersectObject(pool,false)[0];if(hit){ev[idx++%6].set(hit.point.x,hit.point.z,time.value);return true}return false;
 }
}
