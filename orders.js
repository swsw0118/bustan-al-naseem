import * as T from 'three';
import {V,pi,TAU,cos,sin,abs,sqrt,min,max,r,rr,pick,offset,M,box,line,bulb,white,cream,ivory,gold,blue,panel,add,lathe,cyl,tube,circle,wall,patch,shadow,ground} from './core.js';
import {sign} from './signs.js';
import {bed,bush,tuft,vine,spill,creeper,urn} from './flora.js';
let shaft;
function marble(){
 let geo=new T.BufferGeometry(),ps=[],us=[],idx=[],cl=[];
 const n=120;
 for(let j=0;j<=4;j++) for(let i=0;i<=n;i++){
  let a=TAU*i/n,t=j/4,u=abs((i%6)-3)/3;
  let l=(1-.124*t+sin(t*pi)*.034)*(1-.061*sqrt(1-u*u));
  let b=(.758+.242*u)*(j>0&&j<4?1:.9);
  ps.push(l*sin(a),t,l*cos(a));us.push(i/n,t);cl.push(b,b,b);
  if(i<n&&j<4){let p=j*(n+1)+i;idx.push(p,p+1,p+n+1,p+1,p+n+2,p+n+1)}
 }
 geo.setIndex(idx);geo.setAttribute('position',new T.Float32BufferAttribute(ps,3));geo.setAttribute('uv',new T.Float32BufferAttribute(us,2));geo.setAttribute('color',new T.Float32BufferAttribute(cl,3));geo.computeVertexNormals();return geo
}
export function column(x,z,y,h,rad,angle=0,solid=true){
 shaft??=marble();const b=rad*1.42,H=y+h;
 box(x,y+rad*.242,z,b*2,rad*.49,b*2,cream,M.stone,angle);
 box(x,y+rad*.51,z,b*2.04,rad*.12,b*2.04,white,M.stone,angle);
 lathe(x,y,z,[[0,.55],[1.31,.55],[1.34,.66],[1.32,.75],[1.27,.8],[1.13,.82],[1.09,.91],[1.15,.99],[1.18,1.05],[1.1,1.13],[.97,1.18],[0,1.18]],white,M.stone,28,rad);
 add(shaft,M.stone,white,x,y+rad*1.12,z,0,angle,0,rad,h-2.39*rad,rad);
 lathe(x,H,z,[[0,-1.32],[.97,-1.32],[.985,-1.21],[.91,-1.18],[.914,-1.01],[1,-.97],[1,-.9],[1.13,-.78],[1.225,-.62],[1.26,-.51],[1.25,-.44],[.91,-.4],[0,-.4]],white,M.stone,28,rad);
 for(let [k,t] of [[.47,2.66],[.23,2.75],[.08,2.93]])box(x,H-k*rad,z,rad*t,rad*(k===.23?.316:.18),rad*t,white,M.stone,angle);
 if(solid)wall(x,z,rad*2.84,rad*2.84);if(y<.3)shadow(x,z,rad*6.8,rad*6.8,y+.013)
}
export function arch(x,y,z,w,h,d,a,color=white,solid=false){
 let R=w*.5,shape=new T.Shape();
 if(!solid){shape.moveTo(-R,0);shape.lineTo(-R,R+.32);shape.lineTo(R,R+.32);shape.lineTo(R,0);shape.absarc(0,0,R,0,pi,false)}
 else{shape.moveTo(-R,-h);shape.lineTo(R,-h);shape.lineTo(R,0);shape.absarc(0,0,R,0,pi,false);shape.lineTo(-R,-h)}
 let g=new T.ExtrudeGeometry(shape,{depth:d,curveSegments:18,bevelEnabled:false});
 g.translate(0,0,-d*.5);
 add(g,solid?M.blue:M.stone,color,x,y+h,z,0,a,0,1,1,1,2.76)
}
export function bench(x,z,a,y=0){
 const o=offset(x,z,a);
 for(let s of [-1,1]){
  const [X,Z]=o(s*.89,0);
  box(X,y+.239,Z,.251,.48,.539,cream,M.stone,a);
  box(X,y+.063,Z,.372,.126,.622,white,M.stone,a);
  circle(X,Z,.327)
 }
 box(x,y+.511,z,2.63,.155,.727,white,M.stone,a);circle(x,z,.386);shadow(x,z,2.252,1.45,y+.014)
}
