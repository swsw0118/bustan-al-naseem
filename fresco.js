import * as T from 'three';
import {canvas} from './core.js';

// Four continuous landscapes, painted in the local coordinates of each wall.
// Their shorelines carry across the structural bays of the barrel vault.
export function fresco(index){
 const map=canvas(3584,512,(c,W,H)=>{
  let n=334511+173*index;
  const rand=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296};
  const R=(a,b)=>a+(b-a)*rand(),pick=a=>a[Math.floor(rand()*a.length)];
  const {sin,cos,PI,max,min,pow}=Math;
  const inks=['#344947','#355249','#4b6250','#435949','#6b7855','#627c64','#818354','#a99559'];
  let sky=['#609bb1','#699ab0','#8eacc0','#6098a8'][index];
  let light=['#f3d4a1','#f4e6cb','#f7d8b0','#ffdeac'][index];
  function wash(y,b,stops){
   const g=c.createLinearGradient(0,y,0,b);
   for(let i=0;i<stops.length;i++)g.addColorStop(i/(stops.length-1),stops[i]);
   return g
  }
  function paint(x,y,w,h,a,col){
   c.beginPath();c.ellipse(x,y,w,h,a,0,PI*2);c.fillStyle=col;c.fill()
  }
  function swatch(x,y,w,h,col){
   c.fillStyle=col;c.fillRect(x,y,w,h)
  }
  function poly(points,col){
   c.beginPath();for(let p of points)c.lineTo(...p);c.closePath();c.fillStyle=col;c.fill()
  }
  const horizon=R(232,281);
  swatch(0,0,W,H,wash(0,horizon,[sky,'#bdd3ce',light]));
  // Gold leaf along the edge of the cloud bank.
  for(let i=0;i<53;i++){
   const x=rand()*W,y=R(21,horizon-49),w=R(32,201);
   let k=R(.19,.54);
   for(let j=0;j<19;j++){
    const u=R(-1,1),s=(1-.78*u*u)*w;
    paint(x+u*w,y-s*k*rand()*.4,R(.21,.52)*s,max(1,R(.06,.23)*s*k),R(-.065,.025),pick(['#fff9df44','#fcf4d44b','#fff7de66','#eee2c244']))
   }
  }
  const sun=[425,2775,1510,2310][index];
  const dawn=c.createRadialGradient(sun,134,2,sun,134,305);
  dawn.addColorStop(0,'#ffe8a4ca');dawn.addColorStop(1,'#ffe7a000');
  swatch(sun-310,0,622,horizon,dawn);
  paint(sun,133,42,42,0,'#fff6d3');
  swatch(0,horizon,W,H-horizon,wash(horizon,H,['#6d9eac','#5ba4a7','#46858d','#2c717f']));
  for(let j=0;j<2482;j++){
   let x=rand()*W,y=R(horizon,H);
   paint(x,y,R(4,43),R(.5,2.3),R(-.025,.025),Math.abs(x-sun)<R(26,192)?'#fbd69486':pick(['#fff8d633','#1d6e872e','#e7ecda47']))
  }
  function hills(base,height,color,shadow,lit,detail){
   const a=R(0,17),b=R(0,10),d=R(1,11);
   const profile=x=>base-height*(.245+.283*sin(x*.0071+a)+.223*sin(x*.0112+d)+.106*cos(x*.0264+b)+.061*sin(x*.047*d*.27)+.018*sin(x*.147+a));
   const pts=[[0,base]];
   for(let x=0;x<=W+3;x+=3)pts.push([x,min(base,profile(x)+R(-3,3))]);
   pts.push([W,base]);poly(pts,color);
   for(let j=0;j<detail;j++){
    let x=rand()*W,y=profile(x),L=R(3,31);
    if(y>base-4)continue;
    let Y=R(y,base);
    paint(x,Y,L,R(1,4),R(-.36,.13),rand()<.45?shadow:lit);
    if(rand()<.06)paint(x,base,R(12,63),R(.7,2.7),0,'#ffe5b5bc')
   }
   return profile
  }
  hills(horizon+4,181,'#91a9ac','#687d9933','#f9e0bb77',1788);
  hills(horizon+23,129,'#607f8f','#51677955','#abb1a86b',1615);
  const coast=hills(horizon+55,130,'#687f75','#314d556e','#cec08d83',963);
  function villa(x,y,w,s){
   let h=R(.45,.98)*w,t=w*.29;
   swatch(x,y-h,w,h,'#fff2cb');
   swatch(x+w*.71,y-h,t,h,'#b4a382');
   poly([[x-2,y-h],[x+w*.36,y-h-w*.25],[x+w+1,y-h-2],[x+w+3,y-h+2],[x,y-h+1]],s?'#bb7148':'#c79561');
   swatch(x+w*.19,y-h*.58,w*.17,h*.59,'#466170');
   if(s)swatch(x+w*.49,y-h*.8,w*.14,w*.14,'#3f5057')
  }
  function cypress(x,y,h){
   const a=R(-.07,.07),w=h*R(.066,.112);
   swatch(x-1,y-h*.8,3,h*.81,'#4a402d');
   for(let i=0;i<32;i++){
    const t=i/32,k=w*(1.06-t*t);
    paint(x+sin(t*9)*k*.14+a*h*t,y-h*(.115+t*.87),k*R(.67,1.06),h*.06,a,pick(inks.slice(0,4)));
    paint(x-.51*k+a*h*t,y-h*(.115+t*.87),k*R(.21,.36),h*.028,R(0,.39),'#b2ac6c78')
   }
  }
  for(let j=0;j<7;j++){
   let x=R(40,W-64);
   for(let k=0;k<21;k++){
    let X=x+R(-92,92),y=coast(X);
    if(y<horizon+32){
     if(k%4===2)cypress(X,y+10,R(29,78));
     else villa(X,y+R(4,18),R(9,27),k%3)
    }
   }
  }
  // Keep the hilltops open between the stone pines and cypresses.
  function bluff(x,y,width) {
   const height=H-y,pts=[],e=R(0,19);
   const slope=t=>y+height*(t*t*.94+.064*sin(9*t+e)+.039*cos(21*t));
   for(let t=-1.4;t<=1.401;t+=.009)pts.push([x+t*width,slope(t)+R(-5,5)]);
   poly(pts,wash(y,H,['#b5a56e','#87784e','#526348']));
   for(let i=0;i<780;i++){
    const t=R(-1,1),X=x+t*width,Y=slope(t);
    paint(X,R(Y,H+7),R(5,29),R(1,6),.43*t+R(-.29,.24),pick(['#ede4ad61','#383e2848','#89612d57','#ccaa6f92']))
   }
   return slope
  }
  function pine(x,y,h){
   const lean=R(-.15,.16),X=x+h*lean,Y=y-.79*h;
   poly([[x-.024*h,y],[X-.012*h,Y],[X+.015*h,Y],[x+.02*h,y]],'#533f2c');
   for(let j=0;j<7;j++){
    let q=R(-.39,.35),u=X+h*q,v=Y+h*(q*q*.79-R(.085,.195));
    poly([[X-1,Y+.24*h],[u-3,v],[u+3,v],[X+3,Y+.18*h]],'#564435');
    paint(u,v,h*R(.104,.246),h*R(.062,.096),q*.22,pick(inks.slice(0,4)));
    for(let k=0;k<38;k++){
     let d=R(-.162,.162);
     paint(u+d*h,v+h*R(-.062,.052)+h*d*d,h*R(.019,.083),h*R(.01,.043),R(-.31,.39),pick(inks.slice(0,6)))
    }
    for(let k=0;k<17;k++)paint(u+h*R(-.153,.143),v-R(.038,.088)*h,h*R(.015,.056),R(1.4,4),R(-.38,.12),'#e6cf7d68');
   }
  }
  for(let j=0;j<5;j++){
   const x=[-8,813,1756,2670,3546][j]+R(-184,125),Y=R(303,445),span=R(248,584);
   const slope=bluff(x,Y,span);
   // Consume the former portico scale sample to preserve the rest of the painting.
   if((j+index)%3===0)rand();
   for(let i=0;i<9;i++){
    let t=(i%2?-1:1)*R(.31,.93),h=R(51,211)*(1.09-.39*Math.abs(t));
    if(rand()<.34)pine(x+t*span,slope(t)+7,h);else cypress(x+t*span,slope(t)+5,h);
   }
  }
  for(let j=0;j<62;j++){
   let x=rand()*W;
   for(let i=0;i<33;i++)paint(x+R(-68,68),H-R(-6,32),R(4,21),R(1,6),R(-1.3,.8),pick(inks))
  }
  // Wash back the dry pigments and leave a fine plaster tooth.
  swatch(0,0,W,H,'#ffeab824');
  const im=c.getImageData(0,0,W,H),data=im.data;
  for(let i=0;i<data.length;i+=4){
   const m=(rand()-.5)*16;
   data[i]+=m;data[i+1]+=m;data[i+2]+=m;
  }
  c.putImageData(im,0,0)
 });
 const m=new T.MeshLambertMaterial({map,vertexColors:true,emissiveMap:map,emissive:0x8e836e});
 m.cast=false;return m;
}
