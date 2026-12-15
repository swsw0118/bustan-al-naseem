import * as T from 'three';
import {M,clearing,shadow,add,bulb,box,cream,white,pi,TAU} from './core.js';
import {spray} from './flora.js';

// Union the planted areas into a signed distance field. A single edge emerges
// even across overlapping groups, and the pale stone can show between clumps.
export function margins() {
 const W=1200,H=1800,field=new Uint8Array(W*H);
 function oval(x,z,w,d){
  for(let j=Math.max(0,Math.floor(10*(z-d-1)+900));j<Math.min(H,10*(z+d+1)+900);j++){
   const vz=(j+.5-900)*.1;
   for(let i=Math.max(0,Math.floor(10*(x-w-1)+600));i<Math.min(W,10*(x+w+1)+600);i++){
    const vx=(i+.5-600)*.1;
    let edge=(1.-Math.sqrt(((vx-x)/w)**2+((vz-z)/d)**2))*Math.min(w,d);
    if(vz>37&&vz<56&&vx< -9&&vx> -30)edge=Math.min(edge,clearing(vx,vz)-.928);
    let k=j*W+i;field[k]=Math.max(field[k],Math.min(255,Math.round(128+edge*202)));
   }
  }
 }
 // A separate seed keeps the breeze and tree placement stable.
 let seed=729111;
 const r=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
 M.plan.push([-19.67,47.14,1.91,1.508]);
 for(let site of M.plan)oval(...site);
 const tex=M.beds=new T.DataTexture(field,W,H,T.RedFormat);
 tex.magFilter=tex.minFilter=T.LinearFilter;tex.generateMipmaps=false;tex.needsUpdate=true;
 const pos=[],uv=[],tint=[],indices=[],rgb=new T.Color();
 function patchBlade(x,y,z,angle,dx,dy,width,col,bend=.45){
  const start=pos.length/3,s=Math.sin(angle),c=Math.cos(angle);
  rgb.set(col);
  for(let j=0;j<=2;j++){
   const t=j*.5,k=t*(1.-bend+bend*t),stretch=dx*k,h=t*dy+Math.sin(t*pi)*dx*bend*.38;
   let a=angle+t*.37;
   for(let side of [-1,1]){
    const l=side*width*(j===2?.018:j?.83:.56);
    pos.push(x+s*stretch+l*Math.cos(a),y+h+.18*side*l,z+c*stretch-l*Math.sin(a));
    uv.push(.5+side*.5,t);
    let light=(.37+.726*t)*(1+side*.11);
    tint.push(rgb.r*light,rgb.g*light,rgb.b*light);
   }
   let k0=start+j*2;if(j<2)indices.push(k0,k0+2,k0+1,k0+2,k0+3,k0+1);
  }
 }
 for(let j=15;j<H-15;j+=2)for(let i=10;i<W-10;i+=2){
   const v=field[j*W+i],x=(i-600)*.1+r()*.161,z=(j-900)*.1+r()*.161;
   if(v<103||v>192||Math.abs(x)>25&&r()>.21)continue;
   const s=.51+.51*r()+.21*Math.sin(1.411*x-.68*z);
   if(v>118&&r()<.49){
    const a=r()*TAU,kind=r()<.44?4:r()<.4?3:r()<.7?13:6;
    for(let k=0;k<2;k++)spray(kind,x,-.007,z,.26*s,.166*s,a+pi*.42*k,.44,0xffffff,.95);
   }
   if(r()<.39){
    let angle=r()*TAU,blades=4+Math.floor(r()*7);
    for(let b=0;b<blades;b++){
      const t=b/blades,h=(.041+.151*r())*s*(1.-.37*t);
      patchBlade(x,.001,z,angle+b*2.39996,h*(.27+1.07*t),h,(.004+.024*r())*s,r()<.32?0xb4c84e:r()<.48?0x679823:0x457220);
    }
   }else if(v<125&&r()<.14){
    let size=.013+r()*.027;
    bulb(x,.004,z,size,size*.588,size*.887,r()<.5?0x886e46:0x79674b,M.rock,r()*pi,true)
   }
 }
 // Small folded leaves and petals collect on joints and just inside the pool rim.
 for(let s of [-1,1])for(let f of [-1,1]){
  for(let i=0;i<107;i++){
   let z=(29+47*r())*f,x=(7.92+4.016*r())*s;
   if(i%3===0)x=(Math.round(x/1.365+.495)-.495)*1.365+.12*(r()-.5);
   else z=(Math.round(z/1.825+.52)-.52)*1.825+.11*(r()-.5);
   let water=i%4===1;
   if(water){x=s*(6.629-.83*r());if(Math.abs(Math.abs(z)-56)<2.6)continue}
   let size=.031+.054*r();
   patchBlade(x,water?-.081:.005,z,r()*TAU,size,.003+r()*.011,.011+r()*.015,r()<.49?0xc6a541:r()<.65?0xd43865:0xe5dbaf,1.14)
  }
 }
 // Long, arching iris foliage at the waterline.
 for(let s of [-1,1])for(let z of [-72,-44,-41,-31,29,35,46.6,62,71]){
  for(let j=0;j<9;j++){
    const x=s*(6.26+.27*r()),zz=z+r()*2.22;
    for(let k=0;k<8;k++){
     patchBlade(x,-.102,zz,r()*TAU,.064+r()*.31,.22+r()*.59,.018+r()*.015,r()<.4?0x6d9432:0xa5ae39,.89)
    }
  }
 }
 const g=new T.BufferGeometry();
 for(let [n,a,size] of [['position',pos,3],['uv',uv,2],['color',tint,3]])g.setAttribute(n,new T.Float32BufferAttribute(a,size));
 g.setIndex(indices);g.computeVertexNormals();
 M.blades=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 add(g,M.blades,0xffffff,0,0,0);
 // Arching ferns occupy the shaded foot of the pier, set back from the walk.
 for(let i=0;i<26;i++){
    const x=-21.99+2.344*r(),z=43.145+r()*.55;
    const size=.427+r()*.722;
    spray(i%6===0?9:i%3?13:4,x,-.024,z,size,size,r()*TAU,r()*.377,0xffffff,1.162);
 }
 shadow(-19.72,46.91,3.82,3.11,.024);
}
export function planter(x,z){
 const y=3.65;
 box(x,y+.16,z,3.14,.31,1.12,cream);
 box(x,y+.03,z,3.25,.068,1.23,white);
 box(x,y+.299,z,3.23,.112,1.21,white);
 box(x,y+.357,z,2.998,.015,.99,0x45351a,M.moss);
 shadow(x,z,4.16,2.211,y+.006);
 for(let j=0;j<32;j++){
  const X=x+2.732*((j%9)/8-.5),Z=z+.44*Math.sin(j*2.95),size=.388+.18*(1.+Math.sin(j*1.24));
  spray(j%4===0?9:j%3===0?13:1,X,y+.324,Z,size,size*.85,j*2.399,.13+.49*Math.cos(j*1.664),0xffffff,1.15);
 }
}
