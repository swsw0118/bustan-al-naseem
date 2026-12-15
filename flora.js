import blossom from './blossoms.webp';
import leaf from './fronds.webp';
import {clearing} from './core.js';
import {krater} from './carvings.js';
import * as T from 'three';
import {canvas,V,pi,TAU,cos,sin,abs,sqrt,min,max,r,rr,pick,offset,M,box,line,bulb,white,cream,gold,blue,panel,add,lathe,cyl,tube,circle,patch,shadow,time} from './core.js';
let photos;
export async function nursery(){
 const load=new T.ImageLoader();
 photos=await Promise.all([blossom,leaf].map(src=>load.loadAsync(src)))
}
function atlas(){
 return canvas(2048,2048,(c)=>{
 const colors=['#3b751a','#477d21','#86ab31','#5f9224','#455f13','#49733c','#85a439','#719635','#92b73a','#93bc54'];
 const pink=['#ec2390','#ff439a','#e11868','#ff7da4','#ff467e','#e53080','#c50a69','#bd146d'];
 const border=6;
 function stem(x,y,u,v,a,b,w,col){
  c.lineWidth=w;c.strokeStyle=col;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(u,v,a,b);c.stroke()
 }
 function leaf(x,y,ang,size,w,color,kind=0){
  c.save();c.translate(x,y);c.rotate(ang);c.scale(size,size);
  const l=w*rr(.8,1.22);
  let g=c.createLinearGradient(-l,-.3,l,-.7);g.addColorStop(0,color);g.addColorStop(1,color);
  c.beginPath();c.moveTo(0,.012);
  if(kind===1){
   c.bezierCurveTo(-l*1.4,.09,-l*.89,-.78,.04,-1);c.bezierCurveTo(l*.24,-.72,l*1.33,-.32,0,0)
  }else if(kind===2){
   for(let [a,b] of [[-1,-.33],[-.62,-.43],[-.89,-.75],[-.34,-.66],[0,-1],[.45,-.66],[.89,-.75],[.62,-.43],[1,-.33]])c.lineTo(l*a,b)
  }else{
   c.bezierCurveTo(-l,-.29,-l*.51,-.56,.05,-1);c.bezierCurveTo(l*.23,-.68,l*1.03,-.31,0,0)
  }
  c.closePath();c.fillStyle=g;c.fill();c.clip();
  c.fillStyle='#10192536';c.fillRect(-l,-1,l,1.1);
  let h=c.createLinearGradient(0,0,0,-1);h.addColorStop(0,'#14251555');h.addColorStop(.58,'#82972804');h.addColorStop(1,'#ffffbc30');c.fillStyle=h;c.fillRect(-l,-1,l*2,1.1);
  stem(0,0,.018,-.45,.05,-1,.015,'#f6fbc959');
  if(!kind)for(let i=0;i<6;i++){
   const k=.16+i*.101;
   for(let s of [-1,1])stem(.025,-k,l*s*.39,-k-.09,l*s*.6,-k-.28,.007,'#f6fbc936')
  }
  c.restore()
 }
 function daisy(x,y,s,clr='#fffceb',n=12){
  c.save();c.translate(x,y);c.rotate(r()*TAU);c.scale(1,rr(.6,1));
  for(let i=0;i<n;i++){c.rotate(TAU/n);c.fillStyle=clr;c.beginPath();c.ellipse(0,s*.62,s*rr(.14,.21),s*rr(.42,.58),rr(-.16,.16),0,TAU);c.fill()}
  c.fillStyle='#b86e11';c.beginPath();c.arc(0,0,s*.37,0,TAU);c.fill();
  c.fillStyle='#ffcc26';c.beginPath();c.arc(0,-s*.083,s*.31,0,TAU);c.fill();c.restore()
 }
 for(let k=0;k<16;k++){
  c.save();c.translate((k%4)*512,Math.floor(k/4)*512);c.beginPath();c.rect(border,border,512-2*border,512-2*border);c.clip();
  if(k<=2||k===8||k===9||k===10||k===12){
   let blossoms=[];
   for(let j=0;j<(k===10?2:6);j++){
    const dir=(j-2.5)/3, x0=256+rr(-45,45),y0=517, x=256+dir*196, y=rr(92,173)+abs(dir)*51,sag=rr(-60,60);
    stem(x0,y0,(x0+x)*.5+sag,(y0+y)*.5,x,y,rr(3,7),pick(['#6a671e','#654224','#666b22']));
    const count=k===2?16:10;
    for(let i=0;i<count;i++){
     const t=i/count,px=x0+(x-x0)*t+2*sag*t*(1-t),py=y0+(y-y0)*t;
     const s=rr(55,112)*(1-t*.2),a=dir*.41+(i%2?1:-1)*rr(.56,1.84);
     leaf(px,py,a,s,k===2?.24:k===10?.71:.46,pick(colors),k===10?2:0);
     if(t>.46&&r()<.68)blossoms.push([px+sin(a)*s*.4,py-cos(a)*s*.4])
    }
    leaf(x,y,dir*.68,rr(73,106),k===2?.29:.49,pick(colors));
    blossoms.push([x,y]);
   }
   if(k===8||k===9||k===12){
    for(let [x,y] of blossoms){
     if(k===12){daisy(x,y,rr(12,27),pick(['#fab908','#ffcd2a','#ff8826']),9);continue}
     let d=rr(27,48);
     for(let j=0;j<7;j++){
      const a=r()*TAU;leaf(x+rr(-14,14),y+rr(-15,15),a,d*rr(.67,1.36),.54,k===9?pick(['#f8edce','#fffded','#fffef5','#fffaf3']):pick(pink),1)
     }
     for(let j=0;j<3;j++)daisy(x+rr(-8,8),y+rr(-8,8),rr(2,5),'#fffde2',6)
    }
   }
  }else if(k<=7){
   let count=k===4?165:k===3?99:59;
   for(let i=0;i<count;i++){
    const x0=rr(90,422),x=x0+rr(-81,81)+(x0-256)*.22,y=rr(20,402)+abs(x-256)*.33;
    c.beginPath();const w=rr(4,15),q=(x+x0)*.5;c.moveTo(x0,516);c.quadraticCurveTo(q-w,y+rr(3,146),x,y);c.quadraticCurveTo(q,y+rr(57,125),x0+w,516);
    const g=c.createLinearGradient(0,510,0,y);g.addColorStop(0,'#2e441c');g.addColorStop(.68,pick(colors));g.addColorStop(1,pick(['#c7dd56','#97c531','#93aa2b','#e3d45c']));c.fillStyle=g;c.fill();
   }
   if(k>=5)for(let i=0;i<(k===5?31:19);i++){
    let x0=rr(154,372),x=rr(49,463),y=rr(84,328),u=(x0+x)*.5;
    stem(x0,512,u,y+122,x,y,3,'#719237');
    if(k===5){
     const h=rr(55,123);
     for(let j=0;j<30;j++){
      let q=j/30;leaf(x+rr(-8,8),y+h*(.47-q),rr(-1.4,1.4),rr(14,24),.55,pick(['#6556bc','#8b6cc8','#c79ef4','#9f72f2','#593997']),1)
     }
    }else daisy(x,y,rr(11,26),k===7?'#ffd12d':'#fffef3')
   }
  }else if(k===11){
   leaf(256,498,0,466,.765,'#ffffff');
  }else if(k===13||k===14){
   for(let j=-2;j<=2;j++){
    let dx=j*78,dy=rr(183,327)-abs(j)*45;
    stem(256,513,256+dx*.4,398-dy,256+dx,515-dy-107,6,'#526c31');
    let col=pick(colors);
    for(let i=0;i<18;i++){
     let t=i/18,xx=256+.8*t*dx+.2*dx*t*t,yy=514-(218+2*dy)*t+(111+dy)*t*t;
     for(let s of [-1,1])leaf(xx,yy,j*.24+s*.94,rr(41,82)*(1-t*.68),.24,col)
    }
   }
  }else{
   c.translate(256,256);
   let g=c.createRadialGradient(0,0,16,0,0,247);g.addColorStop(0,'#a3bb4e');g.addColorStop(.7,'#699332');g.addColorStop(1,'#91a339');
   c.fillStyle=g;c.beginPath();c.moveTo(0,0);
   for(let i=0;i<=128;i++){let a=i*6.03/128,rad=rr(234,245)+sin(5*a)*4;c.lineTo(rad*cos(a),rad*sin(a))}
   c.closePath();c.fill();c.clip();
   for(let i=0;i<25;i++){c.rotate(.251);stem(0,0,20,174,0,244,2,'#eafa9a79')}
  }
  c.restore()
 }
 // Reserve gutters for mipmapping. All sprigs root at the lower centre.
 for(let [k,sheet,i] of [[0,1,0],[1,1,1],[3,1,2],[5,0,2],[6,0,3],[8,0,0],[9,0,1],[10,1,1],[13,1,3]]){
   const im=photos[sheet],x=(k%4)*512,y=Math.floor(k/4)*512,w=im.width/2,h=im.height/2;
   c.clearRect(x,y,512,512);
   c.drawImage(im,(i%2)*w+3,Math.floor(i/2)*h+5,w-8,h-9,x+9,y+12,494,496);
 }
 });
}
const data={p:[],n:[],u:[],c:[],i:[],f:[]},co=new T.Color();
export function spray(type,x,y,z,w,h,a,lean,col=0xffffff,bri=1,mode=0,stem=null){
 if(mode===0){
  if(y<.12&&Math.hypot(x+19.72,z-46.91)<1.32){w*=.62;h*=.44}
  // Give the giant square plinths and the stone basin lips a clear reveal.
  if(y<.16&&y>-.10&&Math.abs(x)>14&&Math.abs(x)<25&&Math.abs(z)>16){
    const Z=Math.abs(z),axis=Math.round(Z/20)*20;
    const reveal=Math.max(Math.abs(Math.abs(x)-20),Math.abs(Z-axis))-(axis===20?2.81:2.39);
    if(reveal<.063&&axis<=80)return;
    if(axis<=80){let room=Math.min(1,.16+reveal*.83);w*=room;h*=room}
  }
  if(y<.13&&y>-.10&&Math.abs(z)>=28&&Math.abs(z)<77&&Math.abs(x)<8.33){
    if(Math.abs(x)<7.21)return;
    let room=Math.min(1,.29+(Math.abs(x)-7.21)*1.48);
    w*=room;h*=room;
  }
  if(y>4.5&&y<10.5){
    // Keep the trailing foliage on the garden side of both upper balustrades.
    let s=Math.sign(x);
    if(Math.abs(x)>32.5&&Math.abs(x)<38.5){
      x=s*Math.min(35.61,Math.abs(x));w*=.66;h*=.78;
    }else if(Math.abs(x)>44&&Math.abs(x)<50){
      x=s*Math.max(46.41,Math.abs(x));w*=.72;h*=.81;
    }
  }
  if(y<1.96){
   let opening=clearing(x,z);
   if(opening<.879)return;
   const scale=Math.min(1,.14+(opening-.86)*.68);
   h*=scale;w*=scale;
   if(y<.04&&x< -9&&x>-22&&z>36&&z<55)y=Math.min(y,-.031*h);
  }
  const species=(type===8||type===9||type===5||type===6);
  if(species){
    let size=type===8||type===9?.726:.814;
    if(y<1.1&&Math.abs(x)<14.1)size*=.88;
    h*=size;w*=size;
  }
  if(y<.12&&Math.abs(x)>11&&Math.abs(x)<25){
    const tuft=.848+.19*sin(x*1.14+z*.88)+.163*sin(z*2.47+x*.41);
    h*=tuft;w*=Math.min(tuft,1.08);
  }
 }
 let cs=cos(a),sn=sin(a),ux=cs*w*.5,uz=-sn*w*.5,l=sin(lean)*h,vx=sn*l,vz=cs*l,vy=cos(lean)*h;
 // Keep the entire stem on the planting side where it passes the upper
 // rail. A root clamp alone leaves broad tilted flowers poking through
 // the marble or emerging from under the seats. Above the rail they can
 // still arch back onto the gallery. Container plants use mode 1.
 if(mode===0&&min(y,y+vy)<10.17&&max(y,y+vy)>8.48){
  const u=abs(x),outer=u>44&&u<50,inner=u>32.5&&u<38.5;
  if(inner||outer){
   const dir=(outer?1:-1)*Math.sign(x);
   const low=vy>0?8.48:10.17,high=vy>0?10.17:8.48;
   const a=vy?max(0,(low-y)/vy):0,b=vy?min(1,(high-y)/vy):1;
   const near=x*dir-abs(ux)+min(vx*dir*a,vx*dir*b);
   x+=dir*max(0,(outer?46.04:-35.96)-near);
  }
 }
 if(stem)stem.push([x,y,z]);
 const {p,n,u,c,i,f}=data,start=p.length/3;
 let tx=(type%4)*.25,ty=.75-Math.floor(type/4)*.25;
 p.push(x-ux,y,z-uz,x+ux,y,z+uz,x+ux+vx,y+vy,z+uz+vz,x-ux+vx,y+vy,z-uz+vz);
 for(let k=0;k<4;k++){
  let right=k===1||k===2,top=k>=2,sg=right?.24:-.24;
  n.push(.58*sn+cs*sg,mode===2?1.83:top?.95:.55,.58*cs-sn*sg);
  u.push(tx+(right?.249:.001),ty+(top?.249:.001));
  co.set(col).multiplyScalar(bri*(top?1:mode===2?.94:type===8||type===9?.7:.38));c.push(co.r,co.g,co.b);
  f.push(mode===2?0:Math.min(1,abs(h))*(top?.056:0));
 }
 i.push(start,start+1,start+2,start,start+2,start+3);
}
export function floral(scene){
 const tex=atlas();tex.anisotropy=4;
 const m=new T.MeshLambertMaterial({map:tex,alphaTest:.395,side:T.DoubleSide,vertexColors:true});
 m.shadowSide=T.DoubleSide;
 m.onBeforeCompile=sh=>{
  sh.uniforms.clock=time;
  // Transmitted light in thin petals is gated by the same filtered direct
  // visibility as the diffuse lobe. No transmission on the shaded side.
  const leaves=T.ShaderChunk.lights_lambert_pars_fragment.replace(
   'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',`
    float offAxis=max(0.,-dot(geometryViewDir,directLight.direction));
    float paper=pow(offAxis,4.)*.41+.08*(1.-dotNL);
    vec3 translucent=vec3(1.36,1.17,.713)*paper;
    vec3 waxNormal=normalize(geometryNormal+.132*vec3(.4,-.7,.2));
    float gloss=pow(max(0.,dot(reflect(-directLight.direction,waxNormal),geometryViewDir)),27.);
    reflectedLight.directDiffuse+=directLight.color*((dotNL*.93+translucent)*BRDF_Lambert(material.diffuseColor)+gloss*.009);
   `);
  sh.fragmentShader=sh.fragmentShader.replace('#include <lights_lambert_pars_fragment>',leaves);
  sh.vertexShader='attribute float flutter; uniform float clock;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
  vec3 transformed = position;
  float sw = sin(position.x*2.1+position.z*1.6+clock*1.81)+.43*sin(3.45*clock+position.z*3.2+position.y*2.);
  transformed.xz+=vec2(.75,-.46)*flutter*sw;
  `);
  sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n normal *= faceDirection;').replace('#include <opaque_fragment>','outgoingLight+=diffuseColor.rgb*vec3(0.062,0.07,0.055);\n#include <opaque_fragment>');
 };
 let g=new T.BufferGeometry();for(let [name,d,n] of [['position',data.p,3],['normal',data.n,3],['color',data.c,3],['uv',data.u,2],['flutter',data.f,1]])g.setAttribute(name,new T.Float32BufferAttribute(d,n));
 g.setIndex(data.i);let mesh=new T.Mesh(g,m);mesh.castShadow=mesh.receiveShadow=true;mesh.name='Blossoms';scene.add(mesh);
 for(const k in data)data[k]=[];
}
export function tuft(x,y,z,h,type=4,density=3,b=1){
 let phase=r()*TAU;
 for(let i=0;i<density;i++)spray(type,x,y,z,h*rr(.68,1.36),h*rr(.71,1.22),phase+i*2.09,rr(.04,.73),0xffffff,rr(.73,1.28)*b)
}
export function bush(x,y,z,h,type=1,b=1){
 for(let i=0;i<11;i++){
  let a=i*2.399,l=rr(.11,.41)*h;
  spray(type,x+sin(a)*l*.6,y,z+cos(a)*l*.6,h*rr(.5,.89),h*rr(.57,1.18),a,rr(0,1.04),0xffffff,rr(.68,1.25)*b);
 }
}
export function spill(x,y,z,radius,type=8,full=1,anchor=null){
 for(let j=0;j<full*21;j++){
  let a=rr(0,TAU),t=r()**.5,dx=sin(a)*t*radius,dz=cos(a)*t*radius;
  let h=rr(.5,1.04)*radius;
  const species=r()<.48?pick([0,1,2]):type,dy=rr(-.53,.19)*radius,w=h*rr(.76,1.52),angle=rr(-.4,1.46);
  if(anchor){
   // The roots stay in the trough. The outermost blossoms lean over its lip.
   spray(species,anchor[0]+dx*.214,anchor[1]+dy*.106,anchor[2]+dz*.568,w*.81,h*.89,a,angle*.674,0xffffff,rr(.71,1.37));
  }else spray(species,x+dx*.76,y+dy,z+dz*.76,w,h,a,angle,0xffffff,rr(.71,1.37));
 }
}
export function vine(x,y,z,len,direction=0,bloom=10){
 let points=[],n=Math.ceil(len*8),off=r()*5;
 for(let j=0;j<=n;j++){
  const a=j/n,h=y-len*a,l=sin(6*a+off)*.09+a*.12;
  let X=x+cos(direction)*l,Z=z-sin(direction)*l;points.push([X,h,Z]);
  for(let side of [-1,1]){
   let s=rr(.11,.26)*(1-a*.35);
   spray(r()<.17?bloom:11,X,h,Z,s*1.18,s*(bloom===10?1:1.25),direction+side*rr(.6,2),rr(1.82,2.93),pick([0x689e24,0x97c83c,0x537f16,0x5d982c,0xa1bf36]),rr(.74,1.25))
  }
  if(bloom!==10&&r()<.33)tuft(X,h-.22,Z,.26,bloom,2)
 }
 tube(points,.009,0x63532b,M.plain,4)
}
export function creeper(x,z,h,spread=.55,clr=8,y=0){
 let a=rr(.38,2.18);
 for(let j=0;j<3;j++){
  let pts=[];
  for(let i=0;i<11;i++){
   let t=i/10,b=a+t*(4.8+j*.4)+j*.89,X=x+sin(b)*spread,Z=z+cos(b)*spread,Y=y+t*h;
   pts.push([X,Y,Z]);
   if(i>=1){tuft(X,Y-.03,Z,rr(.43,.771),r()<.27?clr:pick([1,10,2]),4);if(j===2)vine(X,Y+.097,Z,.562,b,10)}
  }
  tube(pts,j?.017:.037,0x624729,M.rock,6)
 }
 spill(x,y+h,z,.84,clr,1.8)
}
export function bed(x,z,w,d,count,y=.009,style=0){
 patch(x,z,w,d,y,pick([0x718034,0x819244,0x66732f]));
 const ht=min(1.15,min(w,d)*1.55);
 for(let i=0;i<count;i++){
  let a=r()*TAU,rad=sqrt(r()),X=x+w*rad*sin(a),Z=z+d*rad*cos(a),h=ht*rr(.24,1.08)*(1-rad*.49);
  let kind=r();
  if(kind<.12)bush(X,y-.04,Z,h*1.36,pick([0,1,2,13]));
  else if(kind<.5)tuft(X,y-.02,Z,h*rr(.79,1.26),style?pick([5,6,5,6,2]):pick([5,6,6,7,12,13]),3);
  else tuft(X,y-.019,Z,h,pick([3,3,4,4,4,14]));
  if(i%6===0){const tint=pick([0x9b916d,0xd6cbad,0x747650]);if(clearing(X,Z)>1.13)bulb(X,y,Z,h*.314,h*.164,h*.232,tint,M.rock,a,true)}
 }
 shadow(x,z,2.45*w,2.33*d,y+.002)
}
export function urn(x,y,z,s=1,kind=8,clay=0xc36735){
 const profile=[[.001,0],[.245,0],[.275,.025],[.275,.065],[.255,.083],[.24,.118],[.32,.245],[.389,.42],[.405,.55],[.384,.69],[.32,.78],[.254,.845],[.237,.91],[.24,.97],[.263,.978],[.27,1.023],[.251,1.043],[.209,1.043],[.206,.955],[.001,.91]];
 if(Math.abs(z)<=61&&Math.abs(x)<18)add(krater,M.rock,clay,x,y,z,0,0,0,s,s,s);
 else lathe(x,y,z,profile,clay,M.rock,40,s);
 for(let [h,rad] of [[.73,.366],[.692,.386],[.676,.39],[.223,.313],[.243,.321]]){
  cyl(x,y+h*s,z,rad*s,s*.011,h>.7||h===.243?0xf4d9a4:0x884223,M.stone,24);
 }
 for(let j of [-1,1])tube([[x+j*.246*s,y+s*.91,z],[x+j*.41*s,y+s*.907,z],[x+j*.439*s,y+.76*s,z],[x+j*.382*s,y+.674*s,z]],.028*s,clay,M.rock);
 cyl(x,y+.97*s,z,.212*s,.013,0x4b3919,M.moss);
 if(kind>=0){bush(x,y+.954*s,z,s*.63,kind);tuft(x,y+.981*s,z,s*.91,kind===8?2:kind,4)}
 if(s>.63)circle(x,z,s*.36);
 shadow(x,z,1.48*s,1.48*s,y+.012);
}
export function lotus(x,z,d){
 for(let j=0;j<14;j++){
  let a=j*2.39999,h=.019+(j/14)*.052,r=d*(1-j/21);
  let geo=new T.SphereGeometry(1,5,4);
  add(geo,M.plain,pick([0xff8aaf,0xffcddf,0xfffffc]),x+sin(a)*r*.41,-.069+h*.48,z+cos(a)*r*.41,-.35+j*.085,a,0,d*.22,h*.49,r*.66)
 }
 bulb(x,-.03,z,d*.21,.023,d*.21,0xffc624,M.plain,0,true)
}
