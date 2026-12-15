import {acanthus} from './carvings.js';
import {fresco} from './fresco.js';
import * as T from 'three';
import {canvas,V,pi,TAU,cos,sin,abs,sqrt,min,max,r,rr,pick,offset,M,box,line,bulb,white,cream,ivory,gold,blue,panel,add,lathe,cyl,tube,circle,wall,patch,shadow,ground,flush} from './core.js';
import {column,arch,bench} from './orders.js';
import {sign} from './signs.js';
import {bed,bush,tuft,vine,spill,creeper,urn} from './flora.js';
import {lamp,chandelier} from './lanterns.js';
const lapis=0x164678,indigo=0x163659,azure=0x2e7fab,aureate=0xc99847;
const sides=[-1,1];
// Raised archivolts and keystones follow the underside of each arch.
function bow(x,y,z,a,R,b,d,tint,mat=M.stone,full=1,n=36){
 const g=new T.RingGeometry(R,R+b,n,1,0,pi*full);
 const pos=g.attributes.position,p=[],ix=[],u=[];
 for(let side of [-1,1])for(let k=0;k<pos.count;k++){
  p.push(pos.getX(k),pos.getY(k),d*side*.5);u.push((k%(n+1))/n,k>n?1:0)
 }
 const k=n+1;
 for(let j=0;j<n;j++){
  for(let [a,b,c,e] of [[0,k,1,k+1],[2*k,2*k+1,3*k,3*k+1],[0,1,2*k,2*k+1],[k,k*3,k+1,k*3+1]]){
   ix.push(a+j,b+j,c+j,b+j,e+j,c+j)
  }
 }
 const shape=new T.BufferGeometry();
 shape.setIndex(ix);shape.setAttribute('position',new T.Float32BufferAttribute(p,3));shape.setAttribute('uv',new T.Float32BufferAttribute(u,2));
 const flat=shape.toNonIndexed();flat.computeVertexNormals();
 add(flat,mat,tint,x,y,z,0,a,0,1,1,1,mat===M.frieze?0:4)
}
export function port(x,z,a,R,Y,D,main=true){
 const o=offset(x,z,a);
 arch(x,0,z,R*2,Y,D,a,white);
 const size=main?1:.48;
 for(let [inset,w,hue,mat,l] of [[0,.28,cream,M.stone,.36],[.264,.085,gold,M.brass,.428],[.34,.457,white,M.stone,.16],[.786,.092,aureate,M.brass,.205]]){
  bow(x,Y,z,a,R-size*inset-size*w,size*w,D+size*l,hue,mat,1,main?46:20)
 }
 if(main){
  if(R>12){
   for(let indent of [-1,1]) {
    let [X,Z]=o(0,indent*D*.401);
    bow(X,Y,Z,a,R-.954,.174,.121,white,M.stone,1,67)
   }
   bow(x,Y,z,a,R-.921,.066,D*.94,white,M.stone,1,67);
  }
  for(let j=1;j<26;j++){
   let t=pi*j/26,[X,Z]=o((R-.51)*cos(t),0);
   box(X,Y+(R-.51)*sin(t),Z,j===13?1.42:.473,j===13?.74:.083,D+.24,j===13?gold:ivory,j===13?M.brass:M.stone,a,0,t)
  }
 }
}
function corinthian(x,z,R,y){
 column(x,z,0,y,R);
 for(let [k,rad,t,col] of [[1.21,1.013,.055,gold],[1.33,1.04,.048,ivory],[1.38,1.03,.04,gold],[-1.43,.946,.095,aureate],[-1.33,.981,.072,ivory],[-.87,1.115,.05,gold]]){
  cyl(x,(k<0?y:0)+k*R,z,rad*R,t*R,col,M.brass,36)
 }
 add(acanthus,M.stone,0xfff8e8,x,y,z,0,.03,0,R,R,R);
}
export function entablature(x,z,L,y,depth,a=0,mosaic=false){
 for(let [v,h,d,c,m] of [[.0,.36,.08,white],[.32,.189,.46,cream],[.512,.095,.493,aureate,M.brass],[.605,.75,.12,white],[1.364,.195,.6,white],[1.544,.338,.95,cream],[1.865,.143,1.348,white]]){
   box(x,y+v+h/2,z,L,h,depth+d,c,m||M.stone,a)
 }
 const o=offset(x,z,a),n=Math.round(L/5);
 for(let i=0;i<n;i++){
  let [X,Z]=o(-L*.5+(i+.5)*L/n,0);
  box(X,y+.981,Z,L/n,.604,depth+.17,white,mosaic?M.frieze:M.trim,a)
 }
}
// Stained glass borders use the same laurel, palmette and pearl motifs
// as the ceremonial gilt work on the chandelier and the cobalt floor inlays.
function porcelain(){
 const lead='#795432',azure='#239797',night='#103b68',gold='#efc57a',white='#fff9eb';
 const glass=(n,paint)=>{
  let map=canvas(n,n,(c)=>{
   c.lineJoin='round';
   c.scale(n/1024,n/1024);c.translate(512,512);paint(c);
  });
  const m=new T.MeshBasicMaterial({map,vertexColors:true,side:T.DoubleSide,color:new T.Color(1.28,1.33,1.31),transparent:true,depthWrite:false,forceSinglePass:true});
  m.cast=false;return m
 };
 function circle(c,r,k,f,w){
  c.beginPath();c.arc(0,0,r,0,TAU);if(f){c.fillStyle=f;c.fill()}
  c.lineWidth=w;c.strokeStyle=k;c.stroke()
 }
 function leaf(c,x0,y0,x1,y1,width,c1,c2,w){
  const dx=x1-x0,dy=y1-y0,d=width/Math.hypot(dx,dy),s=d*dy,t=-d*dx;
  c.beginPath();c.moveTo(x0,y0);
  c.bezierCurveTo(x0+dx*.23+s,y0+dy*.23+t,x0+dx*.66+s,y0+dy*.66+t,x1,y1);
  c.bezierCurveTo(x0+dx*.66-s,y0+dy*.66-t,x0+dx*.23-s,y0+dy*.23-t,x0,y0);
  c.fillStyle=c1;c.fill();c.strokeStyle=c2;c.lineWidth=w;c.stroke()
 }
 M.rose=glass(1024,c=>{
  c.fillStyle='#ddf7ff48';c.fillRect(-512,-512,1024,1024);
  circle(c,506,lead,null,11);circle(c,475,night,null,25);circle(c,464,gold,null,7);
  for(let i=0;i<32;i++){
   c.rotate(TAU/32);
   c.save();c.translate(476,0);circle(c,8,gold,i%2?azure:white,3);c.restore();
   leaf(c,109,0,450,0,i%2?19:32,i%2?'#046797b9':'#55efede6',lead,5);
   if(i%2===0)leaf(c,218,0,426,0,15,'#e6ffffe0',white,4);
  }
  circle(c,236,gold,null,7);
  c.rotate(TAU/64);
  for(let i=0;i<16;i++){
   c.rotate(TAU/16);leaf(c,47,0,300,0,26,gold,lead,7);
   leaf(c,75,0,239,0,17,white,gold,5);
  }
  circle(c,116,lead,night,7);circle(c,106,gold,azure,6);
  for(let i=0;i<16;i++){c.rotate(TAU/16);leaf(c,31,0,104,0,11,white,gold,4)}
 });
  M.mosaic=glass(1024,c=>{
  c.fillStyle='#edfaff15';c.fillRect(-512,-512,1024,1024);
  for(let r of [471,449,251,162])circle(c,r,gold,null,6);
  circle(c,488,azure,null,21);
  for(let i=0;i<32;i++){
   c.rotate(TAU/32);
   leaf(c,162,0,458,0,45,i%2?'#209ac69c':'#61e7e08a',lead,5);
   leaf(c,159,0,386,0,27,'#ecffffae',gold,4);
   leaf(c,32,0,231,0,17,i%2?night:azure,gold,4);
   c.save();c.translate(403,0);circle(c,12,lead,gold,4);c.restore();
  }
 });
 M.gilt=new T.MeshPhongMaterial({vertexColors:true,emissive:0x5e3710,specular:0xfff7d9,shininess:13});
 M.gilt.cast=false;
 M.jade=new T.MeshPhongMaterial({vertexColors:true,emissive:0x06263c,specular:0x65ceec,shininess:28});
}
const tile=new T.PlaneGeometry(1,1);
// A broad cylindrical shell carries a continuous mural across the
// haunch of each wing. The glazing opens up around the crossing.
function nave(f){
 const H=35.65, R=20, half=pi/2;
 const at=(a,d,z)=>[d*sin(a),H+d*cos(a),f*z];
 function panel(a,b,z0,z1,rad,m,c=white,u0=0,u1=1,v0=0,v1=1){
  const pos=[],uv=[],idx=[],N=Math.max(1,Math.ceil(abs(a-b)*33));
  for(let j=0;j<=N;j++){
   const t=j/N,theta=a+(b-a)*t;
   for(let k=0;k<=1;k++){
    pos.push(...at(theta,rad,k?z1:z0));uv.push(k?u1:u0,v0+(v1-v0)*t)
   }
   if(j<N){
    let p=j*2;
    if((b-a)*f<0)idx.push(p,p+1,p+2,p+1,p+3,p+2);
    else idx.push(p,p+2,p+1,p+1,p+2,p+3)
   }
  }
  const g=new T.BufferGeometry();g.setIndex(idx);
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
  add(g,m,c,0,0,0,0,0,0,1,1,1,m===M.stone?3.7:0)
 }
 function beam(a,z0,z1,w,h,level,c=white,m=M.stone){
  const p=at(a,level,(z1+z0)/2);
  box(...p,w,h,z1-z0,c,m,0,0,-a)
 }
 function chord(a,b,z,y=R-.12,w=.064,c=gold,m=M.gilt){
  const points=[];
  for(let j=0;j<=16;j++)points.push(at(a+(b-a)*j/16,y,z));
  tube(points,w,c,m,5)
 }
 const start=20,end=100;
 // Narrow stone keels support the suspended lighting. Leave a wider
 // opening to sky above the inner pool. Keep the glass itself unpatterned.
 const panes=new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,opacity:.117,depthWrite:false,forceSinglePass:true,vertexColors:true});
 panes.cast=false;panes.name="Roof glass";
 const murals=[fresco(f>0?0:2),fresco(f>0?1:3)];
 for(let s of sides){
  const view=murals[s===1?0:1];
  const a0=half-.105,a1=half-.661;
  const range=f*s>0?[0,1]:[1,0];
  panel(s*half,s*(a1-.077),start,end,R+.105,M.stone,white);
  panel(s*a0,s*a1,start,end,R-.035,view,white,...range);
  beam(s*(half-.032),start,end,1.57,.77,R-.099);
  beam(s*(half-.07),start,end,.297,.639,R-.251,cream);
  for(const [u,size] of [[a1,1],[a0,-1]]){
    beam(s*(u-.017*size),start,end,.71,.78,R-.192,white);
    beam(s*(u-.031*size),start,end,.192,.822,R-.231,cream);
    beam(s*(u+.002*size),start,end,.11,.334,R-.207,gold,M.gilt);
    beam(s*(u-.032*size),start,end,.092,.077,R-.672,gold,M.gilt)
  }
  beam(s*(a1-.057),start,end,.81,.682,R-.045,cream);
  const lip=a1-.07;
  for(let [j,a,b] of [[0,20,40],[1,40,60],[2,60,80],[3,80,100]]){
   const width=[.032,.096,.05,.122][j];
   panel(s*lip,0,a,b,R,panes,j===1||j===3?0x9fe5ed:0xd4f7ff);
   panel(0,s*width,a,b,R-.095,M.stone);
   beam(s*width,a,b,.28,.432,R-.129,white);
   beam(s*width,a,b,.102,.135,R-.382,gold,M.gilt);
   for(let angle of [.34,.604]){
    beam(s*angle,a,b,.136,.229,R-.033,0xf8f3e8,M.stone)
   }
   // Curved ribs at irregular intervals make room for each pendant.
   let divisions=[[6.72,13.28],[4.32,15.68],[7.3,12.7],[4.89,10,15.11]][j];
   for(let dz of divisions){
    chord(s*width,s*lip,a+dz,R-.053,.082,0xffedc8,M.brass)
   }
   if(j===1||j===3){
    for(let offset of [-1,1]){
     const root=a+10+offset*8.93,tip=a+10+offset*5.69;
     line(at(s*width,R-.15,tip),at(s*.34,R-.1,root),.091,gold,M.gilt)
    }
   }
  }
 }
 beam(0,start,end,.513,.51,R-.111,white);
 beam(0,start,end,.093,.09,R-.405,gold,M.gilt);
 for(let z of [20,40,60,80,100]){
  const depth=z===20?2.15:z===60?1.52:.893;
  bow(0,H,z*f,0,19.28,1.097,depth,white,M.stone,1,92);
  bow(0,H,z*f,0,19.08,.263,depth+.193,cream,M.stone,1,92);
  bow(0,H,z*f,0,19.026,.092,depth+.245,gold,M.gilt,1,92);
  bow(0,H,z*f,0,18.963,.074,depth-.226,white,M.stone,1,92);
  for(let s of sides){
   beam(s*(half-.05),z-depth*.74,z+depth*.74,1.97,1.872,R-.173,white);
   beam(s*(half-.081),z-depth*.82,z+depth*.82,.338,1.546,R-.532,cream)
  }
 }
 for(let z of [50,70,90]){
  // A shallow drop from the longitudinal beam at each suspension point.
  let size=z===50?1.22:.94;
  for(let [d,w,h,col,m] of [[.3,2.44,.391,white,M.stone],[.53,1.88,.13,gold,M.gilt],[.67,1.68,.17,cream,M.stone],[.85,1.03,.216,gold,M.gilt]]){
   box(0,H+R-d,z*f,w*size,h,w*size*1.57,col,m)
  }
  chandelier(0,z*f,54.83,z===50?12.1:13.83,z===50?3.013:2.56)
 }
}


function circ(y,radius,w,h,col,mat=M.stone){
 const g=new T.CylinderGeometry(radius+w,radius+w,h,96,1,true);
 add(g,mat,col,0,y,0);
 const inside=new T.CylinderGeometry(radius,radius,h,96,1,true);
 const idx=inside.index;
 for(let j=0;j<idx.count;j+=3){const a=idx.getX(j);idx.setX(j,idx.getX(j+1));idx.setX(j+1,a)}
 let n=inside.attributes.normal;for(let j=0;j<n.count;j++)n.setXYZ(j,-n.getX(j),-n.getY(j),-n.getZ(j));
 add(inside,mat,col,0,y,0);
 let ring=new T.RingGeometry(radius,radius+w,96);
 for(let s of sides)add(ring,mat,col,0,y+h*s/2,0,-s*pi/2)
}
// A circular segment closes the space above each lower crossing arch.
// Its rim beds into the terminal rib. The back clears the round drum.
function tympanum(f){
 const y0=35.65,r=20.082,base=43.385;
 const face=20.982,back=20.15;
 const angle=Math.asin((base-y0)/r);
 const segment=new T.Shape();
 segment.absarc(0,y0,r,angle,pi-angle,false);segment.closePath();
 const infill=new T.ExtrudeGeometry(segment,{depth:face-back,bevelEnabled:false,curveSegments:96});
 add(infill,M.stone,white,0,0,back*f,0,f===1?0:pi,0,1,1,1,3.71);
 // Carry the dome cornice across the shoulder of the arch.
 for(let [y,w,h,d,color,m] of [
  [43.719,35.77,.296,1.88,cream,M.stone],
  [43.904,35.46,.103,1.93,gold,M.gilt],
  [44.127,34.23,.382,1.677,white,M.stone],
  [44.386,33.79,.162,1.188,ivory,M.stone],
  [44.558,32.86,.172,1.558,white,M.stone],
  [44.662,32.15,.054,1.58,gold,M.gilt]
 ])box(0,y,f*21.125,w,h,d,color,m);
 // Narrow inset bands spring from the same line on both sides.
 for(let [r,w,depth,col,m] of [[18.949,.377,.182,white,M.stone],[18.54,.107,.087,gold,M.gilt],[18.38,.059,.043,cream,M.stone]]){
   const t=Math.asin((44.62-y0)/r);
   const band=new T.RingGeometry(r-w,r,80,1,t,pi-2*t);
   add(band,m,col,0,y0,f*(face+depth),0,f===1?0:pi,0,1,1,1,3.41);
 }
}
function dome(){
 for(let f of sides)tympanum(f);
 // The four corners of the crossing carry the circular lantern.
 for(let i=0;i<4;i++){
  let a=i*pi/2,X=sin(a)*20,Z=cos(a)*20;
  port(X,Z,a,18.13,25.2,3.8);
  for(let j of sides){
   let [x,z]=offset(X,Z,a)(j*18.97,0);
   box(x,34.445,z,2.18,18.5,3.8,white,M.stone,a)
  }

  for(let t of [-1,1]){
   let [xx,zz]=offset(X,Z,a)(t*17.76,0);
   box(xx,44.067,zz,4.82,1.122,2.27,cream,M.stone,a)
  }
 }
 let sh=new T.Shape();sh.moveTo(-21,-21);sh.lineTo(-21,21);sh.lineTo(21,21);sh.lineTo(21,-21);sh.closePath();
 let hole=new T.Path();hole.absarc(0,0,19.213,0,TAU);sh.holes.push(hole);
 let corners=new T.ExtrudeGeometry(sh,{depth:1.43,curveSegments:48,bevelEnabled:false});add(corners,M.stone,white,0,43.51,0,-pi/2,0,0,1,1,1,4);
 for(let [y,rad,h,c,m] of [[43.44,18.95,.61,white],[43.13,18.72,.24,gold,M.brass],[44.31,18.41,.32,cream],[44.88,18.54,.97,white],[45.49,18.25,.25,gold,M.brass],[45.84,18.16,.48,white],[53.1,18.25,.58,white],[53.57,18.11,.43,gold,M.brass],[53.96,18.33,.61,cream]]){
  circ(y,rad,1.904,h,c,m)
 }
 // Uninterrupted white pendentives carry the central skylight.
 const n=32,step=TAU/n;
 for(let i=0;i<n;i++){
  const a=i*step,b=a+step*.5;
  const x=sin(a)*19,z=cos(a)*19;
  cyl(x,49.46,z,.457,7.05,white,M.stone,12,.386);
  for(let y of [46.17,52.61])box(x,y,z,1.28,.54,1.231,white,M.stone,a);
  for(let y of [46.58,50.8])cyl(x,y,z,.521,.232,gold,M.gilt,12);
  const X=sin(b)*19,Z=cos(b)*19;
  arch(X,0,Z,3.754,50.83,1.22,b,cream);
  bow(X,50.83,Z,b,1.696,.205,1.41,gold,M.gilt,1,13);
  add(tile,M.glass,i%4?0xddf8ff:0xb0eaff,sin(b)*19.18,49.31,cos(b)*19.18,0,b,0,3.78,6.62,1);
  box(X,50.83,Z,3.76,.141,.20,gold,M.gilt,b);
  for(let s of sides)box(sin(b+s*.029)*19.05,48.43,cos(b+s*.029)*19.05,.074,4.99,.119,gold,M.brass,b);
 }
 // A continuous shell of curved, tapered glazing panels, divided by ribs
 // that follow the meridians of the dome. The texture follows the curvature.
 const spring=54.213,phi=1.095;
 const globe=(a,t,r=18.63)=>[sin(a)*r*cos(t),spring+r*sin(t),cos(a)*r*cos(t)];
 function panel(a,b,bottom,top,radius,mat,color,rows=4){
  const p=[],ix=[],uv=[],cols=4;
  for(let y=0;y<=rows;y++)for(let x=0;x<=cols;x++){
   const u=x/cols,v=y/rows;
   p.push(...globe(a+(b-a)*u,bottom+(top-bottom)*v,radius));uv.push(u,v);
   if(x<cols&&y<rows){
    const q=y*(cols+1)+x;
    ix.push(q,q+cols+1,q+1,q+1,q+cols+1,q+cols+2)
   }
  }
  const g=new T.BufferGeometry();
  g.setIndex(ix);g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
  add(g,mat,color,0,0,0)
 }
 for(let i=0;i<16;i++){
  const a=2*i*step,b=a+step,e=a+step*2;
  panel(a,e,.14,phi-.08,18.61,M.glass,i%4===0?0xb8e0ed:0xe7f6ff,12);
  panel(a,e,-.014,.144,18.52,M.stone,white);
  panel(a,e,phi-.082,phi,18.52,M.jade,azure);
  const rail=(angle,rad,w,c,m)=>{
   const points=[];
   for(let j=0;j<=12;j++){
    const u=j/12;
    points.push(globe(angle,u*phi,rad));
   }
   tube(points,w,c,m,6)
  };
  rail(a,18.465,.37,white,M.stone);
  rail(a,18.133,.128,gold,M.gilt);
  if(i%4===0)rail(b,18.45,.085,gold,M.gilt);
 }
 for(let t of [.147,.62,phi-.08]){
  const y=spring+18.60*sin(t),r=18.60*cos(t);
  circ(y,r-.32,.63,.27,white);
  circ(y-.113,r-.426,.147,.17,gold,M.gilt)
 }
 // Multi-tiered circular oculus. A second set of smaller glass petals
 // floats inside the larger gold frame and catches the light at the crown.
 const r=18.6*cos(phi),y=spring+18.6*sin(phi);
 for(let [dy,ri,w,hue,mat] of [[-.33,r-.26,.32,gold,M.gilt],[-.09,r-.43,.39,white,M.stone],[.27,r-.71,.356,lapis,M.jade],[.58,r-.854,.30,gold,M.gilt]]){
  circ(y+dy,ri,1.023,w,hue,mat)
 }
 const aperture=r-.84;
 for(let j=0;j<16;j++){
  const a=j*TAU/16,p=(da,d)=>[sin(a+da)*d,73.712-.306*d,cos(a+da)*d];
  line(p(0,aperture+.01),p(0,.833),.139,gold,M.gilt);

 }
 circ(72.116,5.106,.252,.221,gold,M.gilt);
 const pane=new T.CircleGeometry(7.74,96);
 // Fit the radial light to the pitch of its spokes.
 pane.attributes.position.setZ(0,2.363);
 add(pane,M.rose,white,0,71.482,0,-pi/2);

 cyl(0,73.59,0,1.465,.56,lapis,M.jade,32);
 cyl(0,73.302,0,1.539,.208,gold,M.gilt,32);
 cyl(0,72.996,0,.981,.421,white,M.stone,32);
 cyl(0,72.724,0,.686,.26,gold,M.gilt,24);
 bulb(0,72.442,0,.444,.498,.444,gold,M.gilt);
 chandelier(0,0,73.154,15.8,6.49)
}
function fan(z){
 const a=z>0?pi:0,h=35.65;
 for(let j=0;j<=16;j++){
  const t=j*pi/16;
  line([0,h,z],[20*cos(t),h+20*sin(t),z],.13,gold,M.gilt)
 }
 for(let rad of [4.7,8.65,13.53,19.11]){
  bow(0,h,z,a,rad,.43,.72,white);
  bow(0,h,z,a,rad-.168,.178,.779,gold,M.gilt)
 }
 const g=new T.CircleGeometry(19.88,72,0,pi);
 add(g,z>0?M.glass:M.mosaic,z>0?0xbce3ee:white,0,h,z,0,a);
}
export function vault(scene){
 porcelain();
 for(let s of sides){
  for(let f of sides){
   let x=s*20;
   for(let i=1;i<=5;i++){
    let z=f*i*20;
    corinthian(x,z,i===1?1.952:1.658,25.2);
    if(i>1){
     let k=z-f*10;
     port(x,k,pi/2,8.24,25.22,3.1);
     entablature(x,k,20.12,33.742,3.28,pi/2,true);
    }
    if(i>1)box(x,29.52,z,3.55,8.56,3.11,white,M.stone,pi/2);
   }
  }
  nave(s);
  let z=100*s;
  for(let x of [-10,10]){
   port(x,z,0,8.15,25.2,3.03);entablature(x,z,20.06,33.658,3.141,0,true);
  }
  corinthian(0,z,1.569,25.2);
  box(0,29.557,z,3.73,8.71,3.03,white);
  fan(z);
  flush(scene)
 }
 dome();
 flush(scene)
}
