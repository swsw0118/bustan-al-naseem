import * as T from 'three';
import {canvas,pi,TAU,sin,cos,M,r,rr,pick} from './core.js';
function rays(c,n,radius,inner,phase=0,paint,edge,width){
 c.beginPath();
 for(let i=0;i<n*2;i++){
   const rad=i%2?inner:radius,a=i*pi/n+phase;c.lineTo(rad*cos(a),rad*sin(a))
 }
 c.closePath();if(paint){c.fillStyle=paint;c.fill()}
 if(edge){c.lineWidth=width;c.strokeStyle=edge;c.stroke()}
}
function disc(c,color,r,width,fill=false){
 c.beginPath();c.arc(0,0,r,0,TAU);
 if(fill){c.fillStyle=color;c.fill()}else{c.strokeStyle=color;c.lineWidth=width;c.stroke()}
}
const gold='#eab563',pearl='#fbf1d9',cyan='#338995',ink='#153b5d',navy='#0e3157';
function radial(square=false){
 return canvas(1024,1024,c=>{
  c.translate(512,512);c.fillStyle=square?ink:pearl;c.fillRect(-512,-512,1024,1024);
  if(square){
   for(let [w,k] of [[1000,gold],[961,pearl],[939,cyan]]){c.lineWidth=9;c.strokeStyle=k;c.strokeRect(-w/2,-w/2,w,w)}
   for(let i=0;i<4;i++){
    c.rotate(pi*.5);c.save();c.translate(379,379);rays(c,8,90,51,0,gold);rays(c,8,72,37,0,ink);disc(c,pearl,20,0,true);c.restore()
   }
  }
  if(square)c.scale(.92,.92);
  for(let [s,k] of [[511,ink],[501,gold],[494,ink],[473,pearl],[468,navy],[396,gold],[391,ink],[375,cyan],[370,pearl],[365,ink],[358,pearl],[325,ink],[320,cyan],[315,pearl],[307,ink],[298,'#17678a']])disc(c,k,s,0,true);
  for(let j=0;j<48;j++){
   c.rotate(TAU/48);
   c.save();c.translate(433,0);rays(c,8,32,20,0,j%2?pearl:gold);disc(c,navy,11,0,true);c.restore();
   rays(c,4,0,0,0);
   c.beginPath();c.moveTo(325,-1);c.lineTo(358,-20);c.lineTo(358,17);c.fillStyle=j%2?cyan:gold;c.fill();
   c.save();c.translate(260,0);c.rotate(pi/4);c.strokeStyle=gold;c.lineWidth=4;c.strokeRect(-25,-25,50,50);c.restore()
  }
  rays(c,24,302,192,0,pearl,gold,8);rays(c,24,258,165,0,ink);rays(c,12,238,134,0,gold);
  rays(c,12,211,140,pi/12,cyan,pearl,8);rays(c,12,139,117,0,ink,gold,6);
  for(let i=0;i<12;i++){
   c.rotate(TAU/12);c.beginPath();c.moveTo(0,0);c.bezierCurveTo(69,24,95,13,114,0);c.bezierCurveTo(95,-13,69,-24,0,0);c.fillStyle=pearl;c.fill()
  }
  disc(c,gold,41,1,true);disc(c,ink,24,1,true);
  for(let i=0;i<33000;i++){c.fillStyle=r()<.6?'#ffffff15':'#29221519';c.fillRect(rr(-511,511),rr(-511,511),rr(1,6),rr(1,5))}
 })
}
export function ornaments(){
 const phong=map=>new T.MeshPhongMaterial({map,vertexColors:true,specular:0x202322,shininess:31});
 M.azure=phong(radial(true));M.sunburst=phong(radial(false));
 M.sunburst.cast=false;
 M.glass=new T.MeshBasicMaterial({color:new T.Color(1.45,1.65,1.87),vertexColors:true,transparent:true,opacity:.26,depthWrite:false,side:T.DoubleSide});M.glass.cast=false;
 M.frieze=phong(canvas(1024,128,(c,w,h)=>{
   c.fillStyle=navy;c.fillRect(0,0,w,h);c.strokeStyle=gold;c.lineWidth=8;c.strokeRect(-8,5,w+16,118);c.translate(0,64);
   for(let i=0;i<8;i++){
    c.save();c.translate(128*i,0);rays(c,8,46,34,0,cyan,pearl,4);rays(c,8,31,16,0,gold);disc(c,ink,9,0,true);c.translate(64,0);
    rays(c,4,39,12,0,null,gold,4);rays(c,4,18,6,0,pearl);c.restore()
   }
 },true));
 // Preserve the established planting seed after replacing the painted grid.
 for(let i=0;i<264304;i++)r();
 M.marble=new T.MeshPhongMaterial({vertexColors:true});
 M.marble.cast=false;M.upper=new T.MeshPhongMaterial({vertexColors:true,name:"Terrace"});
}
