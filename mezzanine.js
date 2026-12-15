import * as T from 'three';
import {pi,TAU,cos,sin,abs,r,rr,pick,M,canvas,box,line,white,cream,gold,panel,add,lathe,cyl,tube,shadow} from './core.js';
import {spray} from './flora.js';
import {lamp} from './lanterns.js';

const deck=8.918, both=[-1,1], bronze=0x965021, gilt=0xf0bd68, lapis=0x144575;
const ivory='#fff0c6', honey='#eab767', azure='#147c8c', indigo='#143e64', deep='#102b48';
const obstacles=[];
function stand(x,z,w,d=0){obstacles.push([x,z,w+.255,d&&d+.255])}
export function upperClear(x,z){
 for(const [a,b,w,d] of obstacles){
  const u=abs(x-a),v=abs(z-b);
  if(u<w && (d?v<d:u*u+v*v<w*w))return false;
 }
 return true;
}

function star(c,n,R,r,fill,edge,width=1,phase=0){
 c.beginPath();
 for(let j=0;j<2*n;j++){
  const a=pi*j/n+phase,s=j%2?r:R;
  c.lineTo(s*cos(a),s*sin(a));
 }
 c.closePath();
 if(fill){c.fillStyle=fill;c.fill()}
 if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke()}
}
function blossom(c,x,y,size,ink,heart=ivory){
 c.save();c.translate(x,y);c.scale(size,size);
 for(let j=0;j<8;j++){
  c.rotate(pi/4);c.beginPath();c.moveTo(0,0);
  c.bezierCurveTo(-.42,-.7,-.14,-.72,0,-1);
  c.bezierCurveTo(.14,-.72,.42,-.7,0,0);
  c.fillStyle=ink;c.fill();
 }
 c.beginPath();c.arc(0,0,.23,0,TAU);c.fillStyle=heart;c.fill();c.restore();
}
function enamel(map,name,shine=.11){
 return new T.MeshPhongMaterial({map,name,vertexColors:true,specular:new T.Color(shine,shine*.94,shine*.81),shininess:32});
}

// A narrow border of alternating arabesque leaves, painted onto the pavement
// and the waists of the flower jars. The central marble disks stay untouched.
function arabesque(){
 return enamel(canvas(1024,256,(c,w,h)=>{
  c.fillStyle='#f8edce';c.fillRect(0,0,w,h);
  for(const [t,col] of [[0,deep],[8,honey],[14,indigo],[19,ivory],[25,azure],[29,ivory]]){
   c.fillStyle=col;c.fillRect(0,t,w,h-2*t);
  }
  c.translate(0,128);
  for(let i=0;i<=4;i++){
   c.save();c.translate(i*256,0);
   for(let s of both){
    c.save();c.scale(s,1);
    c.fillStyle=i%2?azure:indigo;c.beginPath();
    c.moveTo(4,-66);c.bezierCurveTo(44,-113,99,-67,133,5);
    c.bezierCurveTo(88,-43,56,-10,37,-48);c.quadraticCurveTo(98,-27,4,-66);c.fill();
    c.beginPath();c.moveTo(15,76);c.bezierCurveTo(58,84,78,2,124,7);
    c.bezierCurveTo(92,7,69,86,15,76);c.fillStyle=indigo;c.fill();
    c.beginPath();c.moveTo(45,80);c.quadraticCurveTo(102,36,120,26);
    c.quadraticCurveTo(102,91,45,80);c.fillStyle=azure;c.fill();
    c.restore();
   }
   blossom(c,0,0,64,i%2?indigo:azure,honey);blossom(c,128,0,37,'#b46832');
   c.restore();
  }
  c.resetTransform();
  for(let j=0;j<20500;j++){
   c.fillStyle=r()<.5?'#efdfbc28':'#632f2717';
   c.fillRect(w*r(),h*r(),rr(.8,4),rr(.8,4));
  }
  c.fillStyle='#32281c44';
  for(let j=0;j<=4;j++)c.fillRect(j*256-1.5,0,3,h);
 },true),'Palmettes');
}
function strip(mat,x,z,length,w,a,y=deck+.011){
 const g=new T.PlaneGeometry(length,w);
 const uv=g.attributes.uv;
 for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*Math.round(length/(w*4)));
 add(g,mat,0xffffff,x,y,z,-pi/2,a);
}
function borders(s,mat){
 const x=41*s;
 for(const d of both){
  strip(mat,x+3.545*d,0,158.5,.382,pi*.5);
  strip(mat,x,79.44*d,7.47,.382,0);
  const X=33.46*s,Z=65.03*d,y=8.941;
  strip(mat,X,Z-3.24,5.29,.296,0,y);strip(mat,X,Z+3.24,5.29,.296,0,y);
  strip(mat,X-2.5*s,Z,6.184,.296,pi*.5,y);strip(mat,X+2.5*s,Z,6.184,.296,pi*.5,y);
  add(new T.CircleGeometry(1.72,56),M.sunburst,white,X,y+.005,Z,-pi/2);
 }
}

// Pierced, gilded screens occupy only the spandrels, with the crown open
// to the glass roof. Make their aperture part of the mesh for GI and shadowing.
function tracery(){
 const map=canvas(1536,1024,(c,w,h)=>{
  c.translate(w/2,0);c.lineJoin='round';
  for(let j=0;j<8;j++)for(let i=-5;i<=5;i++){
   c.save();c.translate(i*160,j*160);
   c.rotate(pi/8);
   for(const [col,v] of [['#653912',22],['#eeb973',15],['#ffdf92',5]]){
    c.strokeStyle=col;c.lineWidth=v;
    c.strokeRect(-61,-61,122,122);c.rotate(pi/4);c.strokeRect(-61,-61,122,122);c.rotate(-pi/4);
   }
   star(c,8,46,24,(i+j)%3===0?'#168f9e':'#235b80',honey,7,pi/8);
   blossom(c,0,0,21,ivory,honey);
   c.restore();
  }
  for(const s of both){
   c.save();c.translate(s*523,235);
   c.fillStyle='#995615';c.beginPath();c.arc(0,0,200,0,TAU);c.fill();
   for(const [R,b] of [[194,honey],[184,deep],[172,ivory],[168,indigo],[130,'#158998']]){
    c.beginPath();c.arc(0,0,R,0,TAU);c.fillStyle=b;c.fill();
   }
   for(let j=0;j<20;j++){
    c.rotate(TAU/20);blossom(c,148,0,17,j%2?ivory:honey,azure);
   }
   star(c,12,138,88,deep,honey,8);star(c,12,112,69,azure,ivory,6,pi/12);
   star(c,12,87,51,honey);star(c,12,76,44,deep);blossom(c,0,0,48,ivory,honey);
   c.restore();
  }
 });
 const m=enamel(map,'Jasmine screens',.155);
 m.side=T.DoubleSide;m.shadowSide=T.DoubleSide;m.alphaTest=.46;
 return m;
}
function fanArch(x,z,screen){
 const y=12.91,R=4.31,H=5.76;
 const path=new T.Shape();
 path.moveTo(-R,0);path.lineTo(-R,H);path.lineTo(R,H);path.lineTo(R,0);
 path.absarc(0,0,R,0,pi,false);
 const g=new T.ShapeGeometry(path,32),uv=g.attributes.uv;
 for(let j=0;j<uv.count;j++)uv.setXY(j,.5+uv.getX(j)/(2*R),uv.getY(j)/H);
 add(g,screen,0xffffff,x,y,z);
 box(x,y+H,z,9.67,.21,.48,cream);
 box(x,y+H-.11,z,9.34,.067,.49,gold,M.brass);
 for(const s of both){
  box(x+s*4.303,y+H*.5,z,.134,H,.232,gilt,M.brass);
  const X=x+s*5;
  cyl(X,y,z,.746,.084,gold,M.brass,28);
  cyl(X,y-.119,z,.705,.036,gold,M.brass,28);
  box(X-s*.689,y,z,.625,.208,.558,cream);
  box(X-s*.674,y-.1,z,.56,.054,.49,gold,M.brass);
 }
 // Turn the moulding's section around a horizontal axis, then tip it upright.
 const prof=[[4.00,-.16],[4.12,-.16],[4.12,-.112],[4.295,-.112],[4.295,-.07],[4.365,-.07],[4.365,.07],[4.295,.07],[4.295,.112],[4.12,.112],[4.12,.16],[4,.16],[4,-.16]];
 function archRing(profile,mat,tint){
  const ring=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),52,-pi/2,pi);
  add(ring,mat,tint,x,y,z,-pi/2,0,0,1,1,1,2.93);
 }
 archRing(prof,M.stone,white);
 archRing([[4.102,-.167],[4.164,-.167],[4.164,.167],[4.102,.167],[4.102,-.167]],M.brass,gilt);
 archRing([[3.967,-.137],[4.02,-.137],[4.02,.137],[3.967,.137],[3.967,-.137]],M.brass,gold);
 for(const j of [-1,0,1]){
  const dx=j*2.88,top=y+Math.sqrt(3.98**2-dx**2),h=j?.85:1.33,Y=top-h-(j?.73:1.11);
  const X=x+dx;
  line([X,top+.09,z],[X,Y+.92*h,z],.022,gold,M.brass);
  cyl(X,top-.041,z,.112,.12,gilt,M.brass,10,.15);
  lamp(X,Y,z,h);
  lathe(X,Y,z,[[0,-.212],[.023,-.148],[.064,-.11],[.052,-.063],[.115,-.038],[.124,.012]],gilt,M.brass,8,h);
 }
}

// Finish the curved pots with the same glaze as the floor borders.
function pot(x,z,h,kind,tint,mat){
 const y=deck,clay=tint===0xc87b4c,stone=clay?M.rock:M.blue;
 stand(x,z,.417*h);
 shadow(x,z,h*1.53,h*1.53,y+.015);
 lathe(x,y,z,[[0,0],[.26,0],[.277,.042],[.241,.093],[.345,.22],[.396,.364],[.408,.51],[.371,.66],[.29,.772],[.277,.829],[.323,.854],[.338,.906],[.337,.951],[.315,.965],[.282,.96],[.266,.84],[.005,.836]],tint,stone,20,h);
 const ribbon=new T.CylinderGeometry(.404,.421,.169,20,1,true);
 const uv=ribbon.attributes.uv;
 for(let j=0;j<uv.count;j++)uv.setX(j,4*uv.getX(j));
 add(ribbon,mat,white,x,y+.506*h,z,0,0,0,h,h,h);
 lathe(x,y,z,[[.327,.866],[.342,.894],[.343,.925],[.334,.94]],clay?cream:gilt,clay?M.stone:M.brass,20,h);
 cyl(x,y+.918*h,z,.279*h,.019,0x36260b,M.rock,16);
 const n=kind===5?15:22;
 for(let j=0;j<n;j++){
  const a=j*2.39997,spread=rr(.054,.229)*h;
  const X=x+spread*sin(a),Z=z+spread*cos(a);
  const leaf=j%3===1,low=leaf&&j%2===0;
  const k=leaf?pick([0,1,13]):kind;
  const w=h*rr(.55,.81),height=(.86-spread)*rr(.92,1.39)*h;
  // Spray mode 1 keeps this planting rooted in the vase on the walking side.
  spray(k,X,y+.907*h,Z,w,low?h*.55:height,a,low?rr(1.09,1.78):rr(.05,.79),0xffffff,rr(.86,1.17),1);
 }
 for(let j=0;j<13;j++){
  const a=rr(0,TAU),spread=rr(.37,1.087)*h,size=rr(.025,.078);
  const X=x+spread*sin(a),Z=z+spread*cos(a);
  if(abs(X)>45.77||abs(X)<36.22)continue;
  spray(11,X,y+.017,Z,size*.87,size,rr(0,TAU),pi*.5,j%4?pick([0xacba31,0xa0a72d,0xc8a544]):kind===8?0xed5c99:0xffe8cb,1,2);
 }
}
function jardinieres(s,border){
 // Larger clusters frame seats and landings. Leave the openings opposite
 // the court, the coastal outlooks and projecting stair heads accessible.
 for(const [u,t,h,k,tint] of [
  [37,77.63,1.26,5,lapis],[37.17,76.55,.82,9,0xc87b4c],
  [45.04,77.1,1.06,9,0x267e7e],[36.89,71.58,1.09,8,0x246a83],
  [45.03,68.01,1.36,9,lapis],[45.17,69.2,.69,5,0xc87b4c],
  [36.95,58,1.27,9,0x287b7a],[37.17,56.88,.76,5,lapis],
  [45,53.26,1.2,8,0xc87b4c],[36.95,43,.86,5,lapis],
  [37.02,30.17,1.24,5,lapis],[36.83,31.3,.72,9,0xc87b4c],
  [45.04,22.8,1.38,8,0x216285],[45.02,21.63,.93,9,0xc87b4c],
  [36.94,16.35,1.07,9,0xc87b4c],[44.92,6.04,1.14,5,0x146971],
  [37.03,2.12,1.21,8,lapis],[45.05,-2.5,1.19,9,0x23878d],
  [44.78,-3.49,.72,5,0xc87b4c],[45.12,-15.96,1.3,5,lapis],
  [37.07,-17.95,1.25,8,0x256a76],[45.02,-26,1.11,9,0xc87b4c],
  [36.97,-38.18,1.18,5,lapis],[36.86,-37.16,.73,9,0x257678],
  [44.95,-42.28,1.32,8,0x266477],[37.1,-47.2,1.28,9,0xc87b4c],
  [36.92,-48.34,.83,5,lapis],[45.07,-58.03,1.1,5,lapis],
  [36.91,-71.24,.97,9,0xc87b4c],[45.06,-76.95,1.31,5,lapis],
  [45.19,-75.73,.76,8,0x238589],[36.97,-77.49,1.25,8,0x216285]
 ])pot(u*s,t*s,h,k,tint,border);
}
function fascia(s,border){
 for(const [u,a,ranges] of [[35.031,-s*pi*.5,[[-80,-70],[-59.98,59.98],[70,80]]],[46.969,s*pi*.5,[[-80,80]]]]){
  for(const [from,to] of ranges){
   const length=to-from,geo=new T.PlaneGeometry(length,.199);
   const uv=geo.attributes.uv;
   for(let j=0;j<uv.count;j++)uv.setX(j,uv.getX(j)*Math.round(length/.82));
   add(geo,border,0xffffff,s*u,8.755,(from+to)*.5,0,a);
  }
 }
 // Small square medallions interrupt the continuous stone of the newels.
 for(const u of [36,46])for(let z=-75;z<=75;z+=5){
  if(z%20===0||u===36&&abs(z)===65)continue;
  const face=u===36?s:-s;
  for(const a of both){
   panel(u*s+face*a*.254,9.529,z,.369,.369,M.azure,face*a*pi/2);
  }
 }
}

// A small family of textiles woven around the same stepped diamond.
function textile(rug){
 const tex=canvas(rug?1536:512,rug?768:512,(c,w,h)=>{
  const red='#ad4739',carmine='#812824',linen='#f5d79f',spruce='#165e6c';
  const rect=(p,col)=>{c.fillStyle=col;c.fillRect(p,p,w-2*p,h-2*p)};
  function knot(x,y,s,a,b){
   c.save();c.translate(x,y);c.scale(s,s);
   star(c,4,1.06,.652,deep,linen,.06);
   star(c,4,.811,.57,a,honey,.05);
   star(c,8,.59,.329,b);
   star(c,4,.283,.166,honey);
   c.restore();
  }
  if(rug){
   for(const [p,col] of [[0,deep],[8,linen],[11,red],[20,ivory],[24,indigo],[78,linen],[82,carmine],[97,honey],[104,spruce],[110,deep]])rect(p,col);
   for(let a=48;a<w;a+=48)for(let b=48;b<h;b+=48){
    if(a===48||b===48||w-a===48||h-b===48)knot(a,b,23,red,linen);
    else if(a>110&&b>110&&w-a>110&&h-b>110)blossom(c,a,b,14,(a+b)%96?honey:spruce,carmine);
   }
   for(let a=0;a<5;a++){
    let x=254+257*a;
    for(const s of both)knot(x,h/2+161*s,95,a%2?spruce:red,linen);
    knot(x,h/2,69,a%2?red:spruce,honey);
    if(a===4)continue;
    knot(x+128,h/2,155,a%2?red:spruce,linen);
    for(const s of both)knot(x+128,h/2+196*s,54,a%2?spruce:red,linen);
   }
  }else{
   for(const [p,col] of [[0,honey],[11,deep],[22,linen],[32,azure],[42,indigo]])rect(p,col);
   for(let a=64;a<w;a+=64)for(let b=64;b<h;b+=64)knot(a,b,30,(a+b)%128?red:spruce,linen);
   c.translate(256,256);
   star(c,8,227,132,deep,honey,8);star(c,8,185,127,spruce,linen,5,pi/8);
   star(c,8,155,95,carmine,honey,6);blossom(c,0,0,94,linen,red);
   c.resetTransform();
  }
  // Closely spaced warp and irregular sections of weft.
  for(let x=0;x<w;x+=2){c.fillStyle='#faf7c91c';c.fillRect(x,0,1,h)}
  for(let y=0;y<h;y+=2){c.fillStyle=r()<.1?'#fff7cb1a':'#2916182d';c.fillRect(0,y,w,1)}
  for(let j=0;j<(rug?80000:17000);j++){
   c.fillStyle=j%2?'#efcd9d30':'#26173232';c.fillRect(w*r(),h*r(),4,1);
  }
 });
 const mat=enamel(tex,rug?'Kilim':'Embroidery',.018);
 if(rug)mat.cast=false;else mat.side=T.DoubleSide;
 return mat;
}
function pillow(){
 const g=new T.PlaneGeometry(1,1,10,10),pos=g.attributes.position;
 for(let i=0;i<pos.count;i++){
  let a=pos.getX(i)*2,b=pos.getY(i)*2;
  let plump=Math.sqrt(Math.max(0,(1-a*a)*(1-b*b)));
  let tuck=.016*cos((a-b)*11.42)*(1-plump);
  pos.setXYZ(i,a*(.46+.03*b*b),b*(.46+.03*a*a),.205*plump+tuck);
 }
 g.computeVertexNormals();return g;
}
function dallah(X,Y,Z,f){
 const x=X-f*.129,y=Y+.002,z=Z+f*.079;
 // Pear-shaped brass body, raised lid, a crescent spout, and loop handle.
 lathe(x,y,z,[[0,0],[.082,0],[.091,.016],[.115,.046],[.125,.104],[.121,.145],[.078,.216],[.078,.258],[.095,.293],[.098,.318],[0,.318]],gilt,M.brass,18);
 lathe(x,y,z,[[.081,.318],[.104,.32],[.103,.331],[.064,.344],[.046,.389],[.013,.412],[.01,.427],[.021,.443],[.004,.464]],gold,M.brass,16);
 for(const [h,rad] of [[.067,.122],[.218,.081],[.288,.096],[.322,.109]])cyl(x,y+h,z,rad,.009,bronze,M.brass,16);
 const shape=new T.Shape();
 shape.moveTo(.07,.287);shape.bezierCurveTo(.19,.269,.167,.371,.316,.361);
 shape.bezierCurveTo(.209,.343,.189,.218,.08,.199);shape.closePath();
 const spout=new T.ExtrudeGeometry(shape,{depth:.038,bevelSize:.007,bevelThickness:.008,bevelSegments:1,curveSegments:8});
 add(spout,M.brass,gold,x-.019*f,y,z,0,f*pi/2);
 tube([[x,y+.31,z+f*.082],[x,y+.334,z+f*.157],[x,y+.263,z+f*.19],[x,y+.165,z+f*.155],[x,y+.121,z+f*.104]],.014,bronze,M.brass,6);
 for(const [u,w] of [[-.25,.128],[-.016,.206],[.24,.14]]){
  const a=X+f*w,b=Z-f*u;
  lathe(a,y,b,[[0,0],[.044,0],[.042,.023],[.06,.094],[.053,.094],[.036,.022],[0,.023]],white,M.stone,12);
  lathe(a,y,b,[[.058,.078],[.059,.085]],gilt,M.brass,12);
  cyl(a,y+.058,b,.046,.003,0x783308,M.plain,12);
 }
}
function coffeeTable(X,Z,f,tea){
 const base=deck+.026,wood=0x69331d;
 stand(X,Z,.524);shadow(X,Z,1.98,1.98,base+.003);
 lathe(X,base,Z,[[0,0],[.423,0],[.46,.043],[.44,.087],[.415,.098],[.416,.401],[.473,.445],[.517,.452],[.522,.511],[0,.511]],wood,M.rock,8);
 for(const [h,rad] of [[.053,.459],[.418,.449],[.504,.526]])cyl(X,base+h,Z,rad,.015,gold,M.brass,8);
 for(let j=0;j<8;j++){
  const a=(j+.5)*TAU/8,dx=sin(a)*.392,dz=cos(a)*.392;
  panel(X+dx,base+.243,Z+dz,.238,.239,M.azure,a);
 }
 const Y=base+.514;
 lathe(X,Y,Z,[[0,0],[.408,0],[.451,.058],[.448,.065],[.431,.063],[.399,.016],[0,.016]],gilt,M.brass,24);
 add(new T.CircleGeometry(.379,32),M.sunburst,white,X,Y+.018,Z,-pi/2);
 if(tea)dallah(X,Y+.021,Z,f);else lamp(X,Y+.019,Z,.613);
}
function salon(x,z,f,mat,motif,cloth,hue,tea){
 const a=f*pi/2,wood=0x6c3b24;
 const point=(u,v,w)=>[x+w*f,deck+v,z-u*f];
 const base=(u,v,w,W,H,D,color,m)=>box(...point(u,v,w),W,H,D,color,m,a);
 stand(x,z,.506,2.015);
 panel(...point(0,.024,.799),5.25,2.63,mat,a,-pi/2);
 for(const t of both){
  for(let j=0;j<60;j++){
   base(t*2.654,.021,.8+1.28*(j/30-1),rr(.069,.105),.005,.024,j%3?cream:0xc69359,M.plain);
  }
 }
 shadow(x,z,2.19,5.58,deck+.029);
 for(const u of [-1.807,0,1.807])for(const w of [-.352,.352]){
  base(u,.132,w,.161,.234,.149,wood,M.rock);
  base(u,.067,w,.165,.032,.154,gilt,M.brass);
 }
 base(0,.253,0,3.964,.147,.994,wood,M.rock);
 base(0,.273,0,3.998,.031,1.01,gold,M.brass);
 base(0,.611,-.441,3.899,.747,.114,wood,M.rock);
 for(const t of both){
  base(t*1.942,.473,0,.12,.418,.98,wood,M.rock);
  base(t*1.942,.703,0,.154,.069,1.024,gilt,M.brass);
 }
 for(let j=-1;j<=1;j++){
  // Piped seat pads and a lightly reclined back.
  base(j*1.255,.424,.051,1.246,.193,.889,hue,M.stone);
  base(j*1.255,.443,.05,1.251,.016,.897,0xe5b476,M.plain);
  box(...point(j*1.255,.793,-.27),1.25,.621,.283,hue,M.stone,a,-.192);
 }
 for(let t of [-1.512,-.919,.944,1.535]){
  const size=rr(.542,.691);
  const p=point(t,.48+size*.447,abs(t)>1?.148:.058);
  for(const side of both)add(motif,cloth,white,...p,-.28,a+Math.sign(t)*-.18,.123*sin(t*5),size,size,side*size);
 }
 coffeeTable(x+f*1.398,z+f*.223,f,tea);
}

function scales(){
 return enamel(canvas(1536,96,(c,w,h)=>{
  c.fillStyle=deep;c.fillRect(0,0,w,h);
  c.fillStyle=indigo;c.fillRect(0,5,w,36);
  c.fillStyle=honey;c.fillRect(0,43,w,3);
  for(let j=0;j<192;j++){
   c.fillStyle=j%4?honey:ivory;c.fillRect(j*8,44,2,j%4===0?46:j%2===0?31:18);
   if(j%8===0)blossom(c,j*8,23,19,ivory,honey);
  }
 },true),'Equatorial dial',.17);
}
function armillary(x,z,s,scale){
 const y=deck,cy=y+1.782;
 stand(x,z,.794);shadow(x,z,2.31,2.31,y+.017);
 // Octagonal marble pedestal and a brass saddle beneath the meridian.
 lathe(x,y,z,[[0,0],[.55,0],[.55,.084],[.509,.118],[.467,.125],[.425,.182],[.324,.211],[.237,.71],[.321,.768],[.405,.798],[.405,.858],[0,.858]],cream,M.stone,8);
 lathe(x,y,z,[[.311,.319],[.28,.498],[.257,.652]],lapis,M.blue,8);
 for(let j=0;j<8;j++){
  const a=TAU*(j+.5)/8;
  panel(x+.271*sin(a),y+.479,z+.271*cos(a),.179,.179,M.azure,a,-.156);
 }
 for(const [h,rad] of [[.092,.55],[.316,.32],[.66,.272],[.86,.42]])cyl(x,y+h,z,rad,.032,gold,M.brass,8);
 lathe(x,y,z,[[0,.868],[.309,.868],[.293,.889],[.153,.91],[.106,.961],[.156,1.03],[0,1.03]],gold,M.brass,18);
 const up=new T.Vector3(0,1,0);
 function ring(normal,R,w,th,marked=false){
  const q=new T.Quaternion().setFromUnitVectors(up,normal.clone().normalize());
  const ribbon=new T.LatheGeometry([[R-th,-w],[R,-w],[R,w],[R-th,w],[R-th,-w]].map(([u,v])=>new T.Vector2(u,v)),48);
  add(ribbon,M.brass,gilt,x,cy,z,0,q);
  if(marked){
   const band=new T.CylinderGeometry(R+.002,R+.002,1.37*w,48,1,true);
   add(band,scale,white,x,cy,z,0,q);
  }
 }
 const axis=new T.Vector3(0,.516,s*.856).normalize();
 const N=new T.Vector3(1,0,0),side=new T.Vector3().crossVectors(axis,N);
 ring(N,.812,.052,.043,true);
 ring(up,.846,.024,.07);
 ring(axis,.769,.059,.029,true);
 ring(N.clone().applyAxisAngle(axis,1.29),.748,.019,.023);
 ring(N.clone().applyAxisAngle(axis,2.32),.748,.019,.023);
 ring(axis.clone().applyAxisAngle(side,.41),.726,.025,.027);
 const axisPoint=t=>[x+t*axis.x,cy+t*axis.y,z+t*axis.z];
 line(axisPoint(-.916),axisPoint(.916),.017,bronze,M.brass);
 const pin=new T.SphereGeometry(1,10,6);
 for(const sign of both){
  add(pin,M.brass,gilt,...axisPoint(sign*.839),0,0,0,.049,.049,.049);
  add(new T.OctahedronGeometry(.037),M.blue,0x149b9b,...axisPoint(sign*.934));
 }
 add(pin,M.brass,gilt,x,cy,z,0,0,0,.175,.175,.175);
 ring(axis,.216,.013,.011);
 const tick=new T.BoxGeometry(.022,.021,.042);
 for(let j=0;j<48;j++){
  const a=TAU*j/48;
  add(tick,M.blue,j%4?lapis:0x1b7e7c,x+.809*sin(a),cy+.016,z+.809*cos(a),0,a);
 }
}

export function mezzanine(scene){
 obstacles.length=0;
 const border=arabesque(),screen=tracery();
 const mat=textile(true),motif=pillow(),cloth=textile(false),scale=scales();
 for(const s of both){
  borders(s,border);
  fascia(s,border);jardinieres(s,border);
  salon(45.063*s,64.516*s,-s,mat,motif,cloth,0x20667b,true);
  salon(36.927*s,26.103*s,s,mat,motif,cloth,0xb0513e,false);
  salon(45.067*s,-12.264*s,-s,mat,motif,cloth,0x1c5183,true);
  armillary(44.762*s,-66.97*s,s,scale);
  for(const z of [-60,0,60])fanArch(41*s,z,screen);
 }
}
