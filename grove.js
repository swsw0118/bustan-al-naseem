import {margins,planter} from './edges.js';
import * as T from 'three';
import {V,pi,TAU,cos,sin,abs,sqrt,min,max,r,rr,pick,offset,M,box,line,bulb,white,cream,ivory,gold,blue,panel,add,lathe,cyl,tube,circle,wall,patch,shadow,ground,flush} from './core.js';
import {column,arch,bench} from './orders.js';
import {sign} from './signs.js';
import {bed,bush,tuft,vine,spill,creeper,urn} from './flora.js';
import {lamp,chandelier} from './lanterns.js';
const lapis=0x164678,indigo=0x163659,azure=0x2e7fab,aureate=0xc99847;
const sides=[-1,1];
import {makeTrees} from './trees.js';
import {spray} from './flora.js';
function fall(x,y,z,reach,spread,kind=8){
 const anchor=y>11?null:abs(x)<40?[35.408*Math.sign(x),10.055,z-.38]:[46.49*Math.sign(x),10.055,z];
 spill(x,y,z,spread,kind,1.49,anchor);
 for(let i=0;i<8;i++){
  const a=TAU*i/8,off=r()*spread*.775,h=reach*rr(.32,1.17),steps=Math.ceil(h/.46);
  const stem=anchor?[anchor]:null;
  const phase=rr(0,TAU),col=pick([0x8fbb43,0x97b730,0x6a972c,0xb5c957]);
  for(let j=0;j<steps;j++){
   let t=j/steps,w=spread*(1-t*.66)*rr(.41,.78);
   let X=x+off*cos(a)+.22*sin(t*6+phase),Z=z+off*sin(a)+.2*cos(t*6+phase),Y=y-h*t;
   spray(r()<.265?kind:pick([0,1,10,2]),X,Y,Z,w,w*1.39,a+rr(-1.07,1.07),rr(2.51,3.56),0xffffff,rr(.82,1.32),0,stem);
   if(j%2===0)spray(11,X,Y-.32,Z,w*.66,w,a+1,rr(2.36,3.16),col,1,0,stem)
  }
  // Join the hanging leaves to their root in the balcony planter. Collect
  // actual attachment points after the gallery rail clearance adjustment.
  if(stem&&stem.length>2){
   const path=new T.CatmullRomCurve3(stem.map(p=>new V(...p)));
   add(new T.TubeGeometry(path,stem.length+1,.013,3,false),M.rock,0x665922,0,0,0);
   for(let k=1;k<stem.length;k++){
    const [u,v,w]=stem[k], [p,q,t]=stem[k-1];
    const a=phase+k*2.4,scale=.166+.103*(1-k/stem.length);
    spray(1,(p+u)*.5,(q+v)*.5,(t+w)*.5,scale*1.44,scale*1.64,a,2.08,0xffffff,.926);
   }
  }
 }
}
function trunkIvy(x,z,rad,h,kind){
 for(let k=0;k<3;k++){
  let pts=[];
  for(let j=0;j<30;j++){
   let t=j/29,y=1.166+h*t,theta=k*1.68+3.18*t+sin(5*t)*.426+x+z,L=rad*(1.06-.098*t);
   let X=x+sin(theta)*L,Z=z+cos(theta)*L;
   pts.push([X,y,Z]);
   tuft(X,y,Z,rr(.58,1.441),r()>.71?kind:pick([0,1,10,2]),4);
   if(r()<.2)spill(X,y,Z,rr(.57,1.096),kind,.721);
   if(r()<.18)vine(X,y,Z,rr(.66,1.49),theta,10)
  }
  tube(pts,.057,0x645129,M.rock,4)
 }
}
function groveBed(x,z,w,d,count=31){
 bed(x,z,w,d,count);
 for(let k=0;k<12;k++){
  let phi=r()*TAU,L=.76*sqrt(r());
  let X=x+w*cos(phi)*L,Z=z+d*sin(phi)*L;
  bush(X,0,Z,rr(.86,2.49),pick([1,2,2,13,8,9,12]));
 }
}
function columnGarden(s,z){
 const x=s*20,h=abs(z)===20?16:rr(9,13.98);
 trunkIvy(x,z,abs(z)===20?1.95:1.67,h,r()<.75?8:9);
 for(let i=0;i<4;i++){
  const a=rr(-1.08,1.08);let X=x-s*3*cos(a),Z=z+3*sin(a);
  groveBed(X,Z,2.449,2.164,37)
 }
 for(let k=0;k<2;k++)urn(s*rr(13.733,14.79),0,z+rr(-.55,.55)+k*1.37,rr(1.04,1.536),pick([8,5,9]),k?0xeb975d:0x195f91);
 for(let f of sides){
  const x0=s*(abs(z)===20?17.47:17.72);
  fall(x0,25.09,z+1.64*f,rr(4.63,9.61),2.165,r()>.36?8:9)
 }
}
export function planting(scene){
 const trees=makeTrees(scene);
 trees.canopies=[{x:-19.72,y:7.1,z:46.91}];
 trees.olive(-19.72,0,46.91,10.6,0,true);
 circle(-19.72,46.91,1.086);
 function tree(x,z,h,olive=false){
   trees.canopies.push({x,y:h*(olive ? .67 : .49),z});
   if(olive)trees.olive(x,0,z,h,rr(0,TAU));else trees.cypress(x,0,z,h,rr(0,TAU));
   circle(x,z,olive?h*.071:h*.041);
 }
 for(let s of sides){
  for(let f of sides){
   for(let z of [20,40,60,80])columnGarden(s,z*f);
   for(let k=0;k<10;k++){
    let z=f*(24+6.176*k),x=rr(14.2,15.5)*s;
    bed(x,z,1.524,3.18,58);
    for(let j=0;j<7;j++)bush(x+s*rr(-.472,.83),0,z+rr(-2.82,2.82),rr(.91,1.874),pick([5,1,13,9,8,8,0]))
   }
   for(let k=0;k<14;k++){
    let z=f*rr(28.4,78.42);
    if(abs(abs(z)-56)<3.12)continue;
    bed(7.36*s,z,rr(.36,.716),rr(.871,1.78),32);
    tuft(7.19*s,.005,z,.743,pick([3,6,13,5]),7)
   }
   for(let k=0;k<4;k++){
    let z=f*(30+20*k);
    if(k<3){
     groveBed(18.66*s,z,4.83,4.131,68);
     if(k!==1||s===1)tree(s*rr(16.1,20.3),z,rr(8.741,13.36),true);
     tree(s*21.38,z+1.77,rr(12.94,18.77));tree(s*22.7,z-1.478,rr(9.6,16.7));
     bench(12.236*s,z,-pi/2*s)
    }
   }
   for(let z of [9,22,34,48,70,83]){
    let X=(z===48?25:rr(26,29))*s,Z=z*f;
    groveBed(X,Z,2.264,3.731,49);
    tree(X,Z,rr(9.17,14.451),z===22||z===70);
    if(z!==48)tree(X+s*1.44,Z-1.43,rr(7.73,13.82))
   }
   // Hanging gardens on the upper balconies.
   for(let i=0;i<=15;i++){
    let z=f*(i*4.967+2.21);
    if(abs(abs(z)-65)>5.1&&i%5!==1&&i%5!==2){
     let a=abs(sin(z*.192));
     box(35.408*s,9.731,z-.38,1.142,.539,3.118,cream);
     box(35.408*s,9.978,z-.38,1.26,.124,3.218,white);
     box(35.408*s,10.043,z-.38,1.08,.032,3.02,0x382e1a,M.rock);
     fall(35.095*s,10.18,z,1.422+a*4.916,rr(1.28,2.198),a>.5?8:9);
     spill(s*35.24,10.123,z-1.266,1.168,r()<.5?9:8,1.1,[s*35.35,10.055,z-1.168]);
    }
    if(i%2===0){
     box(46.49*s,9.728,z,1.12,.524,2.841,cream);
     box(46.49*s,9.99,z,1.222,.122,2.927,white);
     box(46.49*s,10.051,z,1.053,.019,2.729,0x382e1a,M.rock);
     fall(46.812*s,10.157,z,rr(2.193,5.13),1.914,8);
    }
   }
   for(let k=0;k<7;k++){
    const z=f*(k*11.416+3.374);
    if(k%2===0){
     const x=s*rr(48.39,52.97);
     tree(x,z,rr(10.32,14.994),k===4||k===0);
     M.plan.push([x,z,1.34,1.47]);
    }
    tree(s*rr(55.71,57.376),z,rr(6.467,15.221));
    groveBed(54.89*s,z,3.417,5.635,67);
    for(let j=0;j<5;j++)tuft(s*rr(53,56.5),0,z+rr(-4,4),rr(.97,2.39),pick([1,5,8,9,2]),5);
    const x=46*s;
    bush(x,9.073,z,1.348,pick([1,8,9]));
    bush(x,8.945,z+.76,1.411,6)
   }
   for(let j=0;j<8;j++){
    let x=s*(j*6.959+5.12);
    urn(x,3.65,97*f,1.659,pick([8,9,5]),pick([0x2e5c84,0xb06440]));
    planter(x+.568,107.36*f);wall(x+.568,107.36*f,3.13,1.1);
    bush(x,3.972,107.349*f,rr(1.408,1.94),pick([8,1,9]));
    bush(x+1.34,3.97,107.36*f,rr(.84,1.44),0);
    if(j%2)bench(x,104.519*f,f>0?pi:0,3.65)
   }
   for(let k=0;k<=4;k++){
    const X=s*(10+10*k);if(k!==2)tree(X,84.17*f,rr(9.08,15.48));
    groveBed(X,84.17*f,2.775,2.229)
   }
   for(let j=0;j<12;j++)fall(18.768*s,35.805,(24+5.079*j)*f,rr(2.497,7.122),rr(1.269,2.469),j%4?8:9);
   flush(scene)
  }
  for(let z of [-8,8]){
   tree(16.686*s,z,10.536,true);
   tree(20.243*s,z+.42,14.31);
   groveBed(18.173*s,z,3.67,3.196,90)
  }
 }
 for(let j=0;j<49;j++){
  let a=r()*TAU,rad=12.957;
  if(abs(cos(a))>.945||abs(sin(a))>.989)continue;
  bed(rad*sin(a),rad*cos(a),.645,.757,29);
  tuft(rad*sin(a),.04,rad*cos(a),rr(.88,1.39),pick([5,8,9,13]),5)
 }
 for(let s of sides){
  for(let k=0;k<14;k++){
   let z=-79+k*12.177;
   lamp(46*s,10.181,Math.round(z/5)*5,.936)
  }
 }
 for(let i=0;i<975;i++){
  let x=pick(sides)*rr(7.46,14.37),z=pick(sides)*rr(22,77);
  let s=rr(.014,.066),a=r()*TAU;
  const hue=pick([0xafbe45,0xe9c14f,0xf06a95,0xdf5594,0x789b24,0x809443]);
  if(i%4===0)bulb(x,.004,z,s*.56,.005,s,hue,M.plain,a,true)
 }
 // Uneven pockets of planting along the gallery sills. Long strands fall
 // through skylight wells while the central crossing stays open to the sky.
 for(let s of sides){
  for(let [x,z,w,l,colour] of [
   [35.06,-71,4.1,4.9,8],[35.11,-33,6.2,3.2,9],[34.98,16,4.8,6.8,8],
   [34.97,42,5.1,6.8,9],[35.05,68,2.7,4.1,8],[46.85,2,6.1,6.6,9],
   [46.8,60,3.9,4.2,8],[46.99,-48,5.6,5.1,9],[22.1,9,2.9,4.4,9],
   [22.14,-19.4,4.2,3.3,8],[22.11,43.4,3.6,4.9,8]
  ]){
   const centre=s<0?-z+rr(-4,3):z;
   const count=Math.ceil(w*.96);
   for(let k=0;k<count;k++){
    let f=k/count-.5,d=centre+w*f;
    let xx=s*(x+rr(-.31,.28)),Y=x>25?28.99:29.615;
    fall(xx,Y,d,rr(.38,1.1)*l*(1-abs(f)*.89),rr(.782,1.506),r()<.61?colour:1)
   }
  }
 }
 margins();trees.finish();return trees
}
