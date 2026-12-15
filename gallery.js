import * as T from 'three';
import {V,pi,TAU,cos,sin,abs,sqrt,min,max,r,rr,pick,offset,M,box,line,bulb,white,cream,ivory,gold,blue,panel,add,lathe,cyl,tube,circle,wall,patch,shadow,ground,flush} from './core.js';
import {column,arch,bench} from './orders.js';
import {sign} from './signs.js';
import {bed,bush,tuft,vine,spill,creeper,urn} from './flora.js';
import {lamp,chandelier} from './lanterns.js';
const lapis=0x164678,indigo=0x163659,azure=0x2e7fab,aureate=0xc99847;
const sides=[-1,1];
import {entablature,port} from './vault.js';
import {inlay} from './pool.js';
// Stone balusters and a low handrail.
function rail(x,y,z,L,a,detailed=false){
 let pos=offset(x,z,a);
 box(x,y+.096,z,L,.18,.377,cream,M.stone,a);box(x,y+1.116,z,L,.152,.343,white,M.stone,a);
 box(x,y+1.002,z,L,.082,.229,gold,M.brass,a);
 const N=Math.round(L/(detailed?.52:.71));
 for(let j=0;j<N;j++){
  let [X,Z]=pos((j+.5)*L/N-L*.5,0);
  if(detailed)lathe(X,y,Z,[[.102,.17],[.162,.17],[.162,.24],[.099,.281],[.157,.401],[.162,.471],[.081,.674],[.07,.84],[.129,.88],[.136,.98]],white,M.stone,6);
  else box(X,y+.56,Z,.138,.868,.185,white,M.stone,a)
 }
 for(let j=-1;j<=1;j++){
   let [X,Z]=pos(j*L*.5,0);box(X,y+.61,Z,.494,1.221,.494,cream,M.stone,a);box(X,y+1.225,Z,.572,.121,.572,white,M.stone,a)
 }
}
// Each upright light sits inside the last band of the archivolt. Cutting a
// single sheet to the arch avoids open joints and doubled transparent faces.
function arcadeLights(s,sill,head,rafters){
 const x=21.53*s;
 box(sill*s,(head+29.32)/2,0,1.206,head-29.32,201.5,white);
 box(sill*s,29.299,0,.736,.107,201.5,gold,M.gilt);
 function light(z,spring,radius){
  const bottom=head-.055,angle=Math.asin((bottom-spring)/radius);
  const shape=new T.Shape();
  shape.absarc(0,0,radius,angle,pi-angle,false);shape.closePath();
  add(new T.ShapeGeometry(shape,40),M.glass,0xdaf2ff,x,spring,z,0,pi/2);
  const half=Math.cos(angle)*radius;
  for(let u of rafters){
   const dz=u-z;
   if(abs(dz)>=half)continue;
   const top=spring+sqrt(radius*radius-dz*dz)+.13;
   box(x,(bottom+top)/2,u,.162,top-bottom,u===0?.26:.146,gold,M.brass);
  }
 }
 light(0,25.2,17.23);
 for(let f of sides)for(let z of [30,50,70,90])light(z*f,25.22,7.405);
}
// A folded roof over the two garden walks catches the changing sky.
// Light wells and the few solid spans align with the stairs and terraces.
function galleryRoof(s){
 const X=41*s, plane=new T.PlaneGeometry();
 const bays=[-80,-60,-40,-20,0,20,40,60,80];
 const sill=21.972;
 const rafters=[];
 for(let j=0;j<8;j++){
  const z=bays[j]+10;
  for(let dz of [[-5,0,5],[-3.3,3.3],[-6.9,0,6.9],[-5,0,5],[-5,0,5],[-6.9,0,6.9],[-3.3,3.3],[-5,0,5]][j])rafters.push(z+dz);
 }
 arcadeLights(s,sill,30.19,[-90,0,90,...rafters]);
 const glaze=new T.MeshBasicMaterial({color:0xc4eafa,transparent:true,opacity:.135,depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
 glaze.cast=false;glaze.name="Roof glass";
 // Trim the existing pitches at their actual bearings. The glass, bars,
 // fascia and gable share endpoints, including on the mirrored arcade.
 for(const [mid,hw,height,inner,outer] of [[27.82,8.04,3.51,sill,35.13],[52.43,6.63,2.63,46.87,58.87]]){
  const x=mid*s;
  for(const edge of [inner,outer]){
   const run=(edge-mid)*s,drop=abs(run)*height/hw;
   const at=(t,z,dy=0)=>[x+run*t,29.11+height-drop*t+dy,z];
   const a=Math.atan(drop/run);
   const rot=new T.Quaternion().setFromAxisAngle(new V(0,0,1),-a).multiply(new T.Quaternion().setFromAxisAngle(new V(1,0,0),pi/2));
   const length=Math.hypot(drop,run);
   add(plane,glaze,white,...at(.5,0),0,rot,0,length,160,1);
   for(let z of rafters)box(...at(.5,z,-.061),length,.191,.139,white,M.stone,0,0,-a);
   box(...at(.5,0,-.045),.153,.175,160.12,gold,M.gilt,0,0,-a);
   for(let z of bays){
    box(...at(.5,z,-.119),length,.456,.764,white,M.stone,0,0,-a);
    box(...at(.5,z,-.381),length,.074,.223,gold,M.gilt,0,0,-a);
    if(abs(z)===80) {
     const shape=new T.Shape();
     shape.moveTo(0,0);shape.lineTo(run,0);shape.lineTo(run,height-drop);shape.lineTo(0,height);shape.closePath();
     const g=new T.ExtrudeGeometry(shape,{depth:.48,bevelEnabled:false});
     add(g,M.stone,white,x,29.11,z-.24,0,0,0,1,1,1,3.3)
    }
   }
  }
  box(x,29.12+height,0,.452,.567,160.573,white,M.stone);
  box(x,28.828+height,0,.15,.126,160.46,gold,M.gilt);
  for(let z of bays){
   // The crossing has no pier below the centre of its arch.
   if(!z&&inner===sill)continue;
   const bearing=inner===sill?21.46:46;
   const centre=(bearing+outer)*.5*s,span=outer-bearing;
   box(centre,28.933,z,span,.64,1.13,white,M.stone);
   box(centre,28.626,z,span,.143,1.28,cream,M.stone);
  }
 }
 for(let h of sides){
  for(let y of [8.36,29.184]){
   const dx=y>10?4.55:4.01;
   box(X+dx*h,y-.08,0,.533,.267,160.23,cream);
   box(X+dx*h,y-.201,0,.164,.093,160.25,gold,M.gilt)
  }
 }
 // Two large sky openings above the galleries, separated by solid stone.
 for(let [l,r] of [[-80,-51],[-29,17],[50,80]]){
   box(X,29.6,(l+r)/2,10.66,.725,r-l,white)
 }
 for(let [l,r] of [[-51,-29],[17,50]]){
   add(plane,glaze,white,X,29.55,(l+r)/2,pi/2,0,0,8.26,r-l,1);
   for(let z=l;z<=r;z+=5.5)box(X,29.417,z,10.63,.47,.263,cream);
   for(let h of sides)box(X+h*1.621,29.356,(l+r)/2,.135,.189,r-l,gold,M.gilt)
 }
 // Cross beams are kept at the load-bearing walls.
 for(let z of bays){
  for(let y of [8.36,29.15]){
   box(X,y-.185,z,10.25,.448,1.18,cream);
   box(X,y-.418,z,10.32,.071,.613,white);
  }
 }
}
function peristyle(s){
 let x=s*36;
 for(let z=-80;z<=80;z+=10){
  for(let k of [36,46]){
   let X=k*s;
   box(X,2.072,z,1.074,4.151,1.116,white);box(X,.445,z,1.415,.894,1.453,cream);box(X,3.832,z,1.46,.39,1.472,cream);
   box(X,6.38,z,1.04,4.94,1.076,white);
   wall(X,z,1.38,1.41);
   if(z<80){
    port(X,z+5,pi/2,4.491,3.875,1.056,false);
    if(k===46||abs(z+5)!==65)rail(X,8.93,z+5,9.91,pi/2);
    else{box(33.29*s,8.75,z+5,5.93,.36,9.98,white);
     rail(30.412*s,8.93,z+5,9.91,pi/2);
     rail(33.29*s,8.93,z+Math.sign(z+5)*5+5,5.86,0)}
   }
  }
  if(z%20===0){
   for(let k of [36,46]){
    column(s*k,z,8.93,10.73,.717,0,false);
    box(s*k,24.31,z,2.011,9.415,2.09,white);
    if(z<80)port(s*k,z+10,pi/2,9.016,19.651,1.84,false);
   }
   if(z!==0){
    port(28*s,z,0,7.64,19.79,1.508,false);
    box(28*s,28.08,z,16.32,1.21,1.91,white);
   }
   port(52.394*s,z,0,6.18,19.79,1.508,false);
   box(52.394*s,27.438,z,13.56,2.5,1.91,white);
   column(58.87*s,z,0,19.861,1.18);box(58.87*s,24.41,z,2.46,9.06,2.52,white);
   if(z<80)port(58.87*s,z+10,pi/2,8.889,19.86,1.81,false);
  }
 }
 box(41*s,8.644,0,11.36,.548,161.48,white,M.upper);
 for(let k of [36,46]){
  box(s*k,8.329,0,1.77,.279,161.31,cream);box(s*k,8.754,0,1.92,.22,161.581,white);
  entablature(k*s,0,161.54,28.931,1.98,pi/2,true)
 }

 galleryRoof(s);
 // The eaves sit above the outer arch crowns (28.749).
 box(58.87*s,29.206,0,2.411,.78,161.58,white);
 for(let f of sides){
  rail(41*s,8.93,80.259*f,10.8,0,true);
  const step=8.93/52;
  for(let i=0;i<52;i++){
   let h=step*(i+1),z=(42+(i+.5)*18/52)*f;
   box(33.127*s,h*.5,z,5.66,h,18/52+.004,white);
   box(33.127*s,h-.036,z-.012*f,5.714,.052,.376,cream);
  }
  for(let a of [30.63,34.84]){
   line([a*s,1.051,f*42],[a*s,9.98,f*60],.088,gold,M.brass);
   for(let j=0;j<=26;j++){
    let z=42+j*18/26;
    box(a*s,.492+8.93*j/26,f*z,.128,1.22,.126,white)
   }
  }
 }
 for(let z of [-75,-35,-5,5,35,75]){
  inlay(41*s,z,3.1,.021);
  inlay(41*s,z,3.1,8.945);
 }
}
function lookout(f){
 for(let i=0;i<22;i++){
  let z=f*(87.122+i*.323),h=(i+1)*.165;
  box(0,h*.5,z,119.68,h,.324,white);
  box(0,h-.046,z-f*.01,119.69,.079,.346,i%6===0?0xe7decd:white);
 }
 box(0,1.811,f*102.02,119.87,3.635,15.975,cream);
 box(0,3.627,f*102.017,119.89,.037,15.981,white,M.upper);
 for(let j=-5;j<6;j++){
  rail(j*10.78,3.65,f*109.258,10.78,0,true);
  if(j%2===0)lamp(j*10.78,4.928,f*109.258,.98);
  if(j%2!==0)inlay(j*10.78,101*f,3.63,3.658)
 }
 for(let s of sides){
  for(let x of [40,58]){
   column(x*s,f*100,3.65,16.147,1.066);
   box(x*s,24.46,f*100,2.34,9.382,2.297,white)
  }
  // A continuous terrace soffit clears the taller of the two end arches.
  // Seat the shorter arch under a lintel, returning the sill to the corner.
  box(40.46*s,29.424,90*f,37.1,.62,21.8,white);
  box(49*s,28.84,100*f,17.65,.829,1.9,white);
  port(30*s,100*f,0,9.31,19.76,1.86,false);
  port(49*s,100*f,0,8.4,19.76,1.86,false);
  rail(s*59.46,3.65,f*101.98,15.01,pi/2)
 }
}
export function galleries(scene){
 for(let s of sides){
  peristyle(s);lookout(s);
  for(let z=-80;z<=80;z+=10)rail(59.47*s,0,z,10,pi/2);
  box(59.56*s,1.84,90, .596,3.97,9.47,cream);
  box(59.56*s,1.84,-90,.596,3.97,9.47,cream);
  flush(scene)
 }
}
