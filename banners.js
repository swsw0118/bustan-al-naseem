import * as T from 'three';
import {V,pi,TAU,cos,sin,abs,sqrt,min,max,r,rr,pick,offset,M,box,line,bulb,white,cream,ivory,gold,blue,panel,add,lathe,cyl,tube,circle,wall,patch,shadow,ground,flush} from './core.js';
import {column,arch,bench} from './orders.js';
import {sign} from './signs.js';
import {bed,bush,tuft,vine,spill,creeper,urn} from './flora.js';
import {lamp,chandelier} from './lanterns.js';
const lapis=0x164678,indigo=0x163659,azure=0x2e7fab,aureate=0xc99847;
const sides=[-1,1];
import {canvas,time} from './core.js';
const tapestries={};
function goldSilk(text){
 if(tapestries[text])return tapestries[text];
 const tex=canvas(768,2048,(c,w,h)=>{
  const honey='#f4c268',white='#fff6cc',blue='#0b4f8c';
  c.fillStyle=blue;c.fillRect(0,0,w,h);
  function star(x,y,n,r,d,col){
   c.fillStyle=col;c.beginPath();
   for(let i=0;i<2*n;i++){let a=i*pi/n,R=i%2?d:r;c.lineTo(x+R*cos(a),y+R*sin(a))}
   c.closePath();c.fill()
  }
  for(let x=0;x<=w;x+=64)for(let y=0;y<h;y+=64){
    star(x,y,8,37,21,'#195e99');star(x,y,8,31,17,'#104a86')
  }
  for(let i of [15,34,55]){c.strokeStyle=i===55?white:honey;c.lineWidth=i===15?12:4;c.strokeRect(i,i,w-2*i,h-2*i)}
  for(let j=0;j<2;j++){
   c.save();if(j){c.translate(w,h);c.rotate(pi)}
   c.lineWidth=6;c.strokeStyle=honey;
   c.beginPath();c.moveTo(61,541);c.bezierCurveTo(106,322,230,362,384,134);c.bezierCurveTo(538,362,662,322,707,541);c.stroke();
   for(let x of [151,617]){
    star(x,161,8,85,51,honey);star(x,161,8,65,38,blue);star(x,161,8,32,20,white)
   }
   for(let [r,k] of [[201,honey],[188,blue],[164,white],[149,blue],[81,honey],[51,blue],[32,white]])star(384,494,12,r,r*.75,k);
   for(let y of [737,787]){star(384,y,4,y===737?27:14,9,honey)}
   for(let x of [90,678]){
    for(let k=0;k<9;k++){let y=565+k*53;star(x,y,4,26,11,honey);star(x,y,4,20,7,blue)}
   }
   c.restore()
  }
  c.textAlign='center';c.textBaseline='alphabetic';c.direction='rtl';c.font='267px Ruqaa';
  let m=c.measureText(text),size=267*min(536/m.width,343/(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent));
  c.font=size+'px Ruqaa';m=c.measureText(text);c.fillStyle=white;
  c.fillText(text,w/2,h/2+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)*.5)
  for(let x=0;x<w;x+=2){
   c.fillStyle='rgba(0,10,34,'+( .12+.119*sin(x*.038)+r()*.089)+')';c.fillRect(x,0,2,h)
  }
 });
 const m=new T.MeshPhongMaterial({map:tex,side:T.DoubleSide,vertexColors:true,specular:0x283549,shininess:18,emissiveMap:tex,emissive:0x636575});
 m.name="Damask";
 m.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>', 'vec2 readUV = vec2(gl_FrontFacing?vMapUv.x:1.-vMapUv.x, vMapUv.y); diffuseColor *= texture2D(map,readUV);').replace('#include <emissivemap_fragment>','totalEmissiveRadiance *= texture2D(map,readUV).rgb;');
  s.uniforms.time=time;
  s.vertexShader='uniform float time;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    vec3 transformed=position;
    transformed.z+=pow(1.0-uv.y,2.)*(.18*sin(1.3*time+position.x*.74+position.z)+.095*cos(2.9*time+position.y*.744));
  `)
 };tapestries[text]=m;return m
}
function drape(x,z,top,width,angle,word){
 const h=width*2.58;
 const geo=new T.PlaneGeometry(width,h,40,22);
 const p=geo.attributes.position;
 for(let i=0;i<p.count;i++){
  let u=p.getX(i)/width+.5,v=.5-p.getY(i)/h;
  let wave=sin(u*25.12+v*v*.54)+.41*sin(16*u+.27);
  p.setZ(i,width*(wave*.036+.06*v*v));
  p.setY(i,p.getY(i)-(.61-abs(u-.5))*.206*width*v**6)
 }
 geo.computeVertexNormals();
 const origin=offset(x,z,angle);
 add(geo,goldSilk(word),0xffffff,x,top-h*.5,z,0,angle);
 for(let s of sides){
  const [X,Z]=origin(s*(width*.5+.36),0);bulb(X,top,Z,.162,.162,.162,gold,M.brass);
  let [x1,z1]=origin(s*width*.399,0);line([x1,top,z1],[x1,top+3.34,z1],.041,aureate,M.brass)
 }
 box(x,top,z,width+.85,.14,.155,gold,M.brass,angle);
 box(x,top+3.33,z,width+.448,.261,.27,gold,M.brass,angle)
}
export function banners(){
 for(let s of sides){
  for(let f of sides){
   const left=s*f<0;
   for(let k of [20,60,100]){
    const x=s*(k===20?15.48:16.17),z=k*f;
    const w=k===20?4.613:3.799,top=21.616;
    drape(x,z,top,w,(f>0?0:pi)-f*s*.177,k===20?(left?'سَكينة':'سَلام'):k===60?(left?'النَّدى':'العَبير'):(left?'الشُّروق':'الغُروب'));
    box(s*18.1,top+3.334,z,5.71,.263,.37,gold,M.brass)
   }
  }
 }
 // A silk hanging suspended over the myrtle on the east side of the pool.
 // Carry the reflected calligraphy below the brightly lit clerestory.
 const az=-1.086,xp=14.45,zp=32.38,ww=3.678,cap=13.274;
 drape(xp,zp,cap,ww,az,'نُور');
 for(let side of [-1,1]){
    const [bx,bz]=offset(xp,zp,az)(ww*.436*side,0);
    line([bx,cap+3.333,bz],[19.49,28.51,30+side*3.8],.036,aureate,M.brass);
    bulb(bx,cap+3.33,bz,.09,.171,.09,gold,M.brass)
 }
 // The script is painted onto glazed porcelain suspended from a brass bracket.
 for(let [s,z,name] of [[-1,40,'يا مال العز بستان'],[1,80,'رِواق الياسَمين'],[-1,-40,'ساحة الورد'],[1,-40,'شُرفة البحر']]){
  let a=(z>0?0:pi)-(s*Math.sign(z))*.268;
  const x=s*15.021,Z=z-.95*Math.sign(z);
  sign(name,x,4.63,Z,5.041,1.667,a,false,6.164);
  line([20*s,6.164,z],[x,6.164,Z],.088,gold,M.brass);
  line([20*s,7.883,z],[x,6.164,Z],.05,aureate,M.brass);
  for(let j=0;j<9;j++){
   let X=x+(20*s-x)*j/8,K=Z+(z-Z)*j/8;
   spill(X,6.349,K,.68,8,.88)
  }
 }
 for(let s of sides){
  const x=36*s,a=-s*pi*.5;
  for(let z of [-25,25]){
   sign(z<0?'تحت القُبَّة':'مَمرّ النُّور',x,4.442,z,5.06,1.551,a,true,6.37);
   for(let f of sides)line([x,6.37,z+f*1.65],[x,8.4,z+f*1.65],.037,gold,M.brass)
  }
 }
}
