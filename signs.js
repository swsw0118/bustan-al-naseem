import * as T from 'three';
import {canvas,V,pi,TAU,cos,sin,r,rr,offset,M,box,line,bulb,white,cream,gold,blue,panel} from './core.js';
function lettering(text,ratio,light,script){
 const w=1536,h=Math.round(w/ratio);
 let map=canvas(w,h,(c,w,h)=>{
  let ink=light?'#0a5282':'#fffce5',gilt=light?'#a67b35':'#f8d183',bg=light?'#fffaea':'#053d70';
  c.fillStyle=bg;c.fillRect(0,0,w,h);
  let glaze=c.createLinearGradient(0,0,w,h);glaze.addColorStop(0,'#50b7ef2c');glaze.addColorStop(.54,'#a7e7fa00');glaze.addColorStop(1,'#020e391e');c.fillStyle=glaze;c.fillRect(0,0,w,h);
  for(let i=0;i<70000;i++){c.fillStyle=r()<.6?'#e8f5ff0e':'#050c2411';c.fillRect(w*r(),h*r(),r()*4,r()*5)}
  for(let [m,color,width] of [[8,ink,11],[24,gilt,4],[40,ink,3]]){
    c.beginPath();c.strokeStyle=color;c.lineWidth=width;
    if(m<40)c.strokeRect(m,m,w-2*m,h-2*m);
    else{let R=h*.17;c.moveTo(m+R,m);c.lineTo(w-m-R,m);c.arc(w-m,m,R,pi,pi/2,true);c.lineTo(w-m,h-m-R);c.arc(w-m,h-m,R,-pi/2,-pi,true);c.lineTo(m+R,h-m);c.arc(m,h-m,R,0,-pi/2,true);c.lineTo(m,m+R);c.arc(m,m,R,pi/2,0,true);c.stroke()}
  }
  function flower(x,y,R){
    c.save();c.translate(x,y);c.lineWidth=3.3;c.strokeStyle=gilt;
    for(let i=0;i<8;i++){c.rotate(pi/4);c.fillStyle=i%2?gilt:ink;
     c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-R*.32,-R*.42,-R*.16,-R*.83,0,-R);c.bezierCurveTo(R*.16,-R*.83,R*.32,-R*.42,0,0);c.fill();
    }
    c.fillStyle=bg;c.beginPath();c.arc(0,0,R*.25,0,TAU);c.fill();c.stroke();c.restore()
  }
  for(let sx of [-1,1])for(let sy of [-1,1])flower(sx<0?69:w-69,sy<0?69:h-69,24);
  for(let sx of [-1,1]){
    c.save();c.translate(sx<0?0:w,h/2);c.scale(-sx,1);flower(147,0,44);
    for(let sy of [-1,1]){
     c.save();c.scale(1,sy);c.lineWidth=3;c.strokeStyle=gilt;c.beginPath();c.moveTo(137,52);c.bezierCurveTo(92,75,59,150,186,h*.5-70);c.stroke();
     for(let i=0;i<5;i++){
      c.save();c.translate(110+6*i+(i-2)**2*4,62+i*(h*.5-133)/5);
      c.rotate(i*.24-1+(i%2?-.82:.75));c.fillStyle=i%2?ink:gilt;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(17,20,0,44);c.quadraticCurveTo(-14,23,0,0);c.fill();c.restore()
     }c.restore()
    }c.restore()
  }
  c.direction='rtl';c.textAlign='center';c.textBaseline='alphabetic';
  let size=h*.59;c.font=size+'px '+script;
  let m=c.measureText(text);size*=Math.min((w-418)/m.width,(h-101)/(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent));
  c.font=size+'px '+script;m=c.measureText(text);
  let base=h*.50+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2;
  c.shadowColor='#0e293e60';c.shadowOffsetY=4;c.shadowBlur=4;c.fillStyle=ink;
  c.fillText(text,w/2,base,w-398)
 });
 let m=new T.MeshPhongMaterial({map,vertexColors:true,specular:0x181717,shininess:24,emissiveMap:map,emissive:0x686f78});return m
}
export function sign(text,x,y,z,w,h,a=0,light=false,hang=0,script='Ruqaa'){
 const o=offset(x,z,a),pg=lettering(text,w/h,light,script),edge=light?blue:0x132c43;
 const part=(xx,yy,zz,W,H,D,col,ma)=>{let [X,Z]=o(xx,zz);box(X,yy,Z,W,H,D,col,ma,a)};
 part(0,y,0,w+.098,h+.098,.10,edge,M.blue);
 part(0,y,0,w+.052,h+.052,.119,gold,M.brass);
 for(let side of hang?[-1,1]:[1]){
   let [X,Z]=o(0,.061*side);panel(X,y,Z,w,h,pg,a+(side<0?pi:0));
 }
 if(hang){
  const top=y+h/2;
  part(0,hang,0,w+.33,.078,.079,0x564128,M.brass);
  for(let j of [-1,1]){
   let [X,Z]=o((w/2+.18)*j,0);bulb(X,hang,Z,.065,.065,.065,gold,M.brass);
   [X,Z]=o(w*.36*j,0);
   line([X,top,Z],[X,hang,Z],.014,0x5b4527,M.brass);
   for(let Y of [top+.05,hang-.04])bulb(X,Y,Z,.045,.048,.045,gold,M.brass);
   for(let Y=top+.1;Y<hang;Y+=.073)bulb(X,Y,Z,.019,.023,.019,0xb88a42,M.brass,0,true);
  }
 }
}
