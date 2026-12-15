import * as T from 'three';
import {V,pi,cos,sin,abs,r,rr,pick,canvas,M,box,line,white,cream,ivory,gold,panel,add,lathe,cyl,wall,shadow} from './core.js';
import {sign} from './signs.js';
import {lamp} from './lanterns.js';
import {spray,spill,tuft,vine,urn} from './flora.js';
import {acanthus} from './carvings.js';
import tiles from './majolica.webp';

const both=[-1,1],ink=0x183b57,cedar=0x17636c,bronze=0x74401e,ochre=0xb37632;
const X=41;
export async function glaze(){
 const map=await new T.TextureLoader().loadAsync(tiles);
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 M.majolica=new T.MeshPhongMaterial({map,specular:0x525454,shininess:54,vertexColors:true});
 M.majolica.name='Garden maiolica';
}

// The three tileworks occupy the same sheet. Raise each fired tile separately
// so the narrow, irregular rolled edges pick up a moving glint in the sun.
function makePanel(index){
 const pos=[],uv=[],ix=[],normal=[],color=[];
 const grid=[[1,33,106,181,256,331,405,478,511],[513,546,618,692,767,843,918,990,1023],[1025,1056,1130,1205,1278,1353,1427,1501,1535]][index];
 const rows=[1,35,98,164,230,297,365,432,500,567,635,703,771,838,907,974,1023];
 for(let j=0;j<rows.length-1;j++)for(let i=0;i<grid.length-1;i++){
  let a=grid[i],b=grid[i+1],c=rows[j],d=rows[j+1],h=rr(.006,.0085),tone=rr(.94,1.025);
  const start=pos.length/3;
  for(let k=0;k<3;k++)for(const [u,v] of [[0,0],[0,1],[1,1],[1,0]]){
   const off=[.38,1.16,2.3][k],slope=[.54,.184,0][k];
   const x=u?b-off:a+off,y=v?d-off:c+off;
   pos.push((x-index*512-256)*.0045,(512-y)*.0045,[0,h-.001,h][k]);
   const n=new V(slope*(u*2-1),slope*(1-v*2),1).normalize();
   normal.push(n.x,n.y,n.z);uv.push(x/1536,1-y/1024);
   const t=tone*(k===0?.76:1);color.push(t,t,t);
  }
  for(let k=start;k<start+8;k+=4)for(let a=0;a<4;a++){
   const b=(a+1)%4;ix.push(k+a,k+b,k+4+b,k+a,k+4+b,k+4+a)
  }
  ix.push(start+8,start+9,start+10,start+10,start+11,start+8);
 }
 const g=new T.BufferGeometry();
 for(const [name,arr,n] of [['position',pos,3],['normal',normal,3],['color',color,3],['uv',uv,2]])
  g.setAttribute(name,new T.Float32BufferAttribute(arr,n));
 g.setIndex(ix);return g
}
function exedra(x,z,face,id,panels,stair){
 // Narrow paired pediments straddle a shared masonry backing. One sits in
 // the shadow of the stair and two others stand in the openings to the bay.
 const width=2.304;
 const block=(dz,h,w,t,d,col=white,m=M.stone,dx=0,angle=0)=>box(x+dx,h,z+dz,w,t,d,col,m,0,angle);
 block(0,.118,1.04,.236,3.66,cream);
 block(0,.312,.91,.162,3.49);
 block(0,.488,.86,.188,3.333,ivory);
 block(0,.634,.98,.114,3.527);
 block(0,2.991,.432,4.63,width+.15,0xc7bca2);
 block(0,5.362,.68,.168,3.338);
 block(0,5.499,.86,.104,3.664,cream);
 block(0,5.558,.94,.038,3.717,gold,M.brass);
 const tri=new T.Shape();
 tri.moveTo(-1.74,0);tri.lineTo(1.74,0);tri.lineTo(0,.669);tri.closePath();
 const g=new T.ExtrudeGeometry(tri,{depth:.505,bevelEnabled:false});
 add(g,M.stone,cream,x-.252,5.57,z,0,pi/2,0,1,1,1,2);
 for(const f of both){
  block(f*1.398,3.006,.418,4.608,.4);
  for(const [h,t,w] of [[.793,.222,.544],[.983,.116,.491],[5.144,.237,.543],[4.983,.084,.475]])
   block(f*1.398,h,w,t,w,cream);
  const a=Math.atan2(.669,1.74)*f;
  block(f*.909,5.94,.79,.128,2.074,white,M.stone,0,a);
  block(f*.904,6.017,.811,.036,2.118,ochre,M.brass,0,a);
 }
 const faces=stair?[face]:both;
 for(const f of faces){
  const a=pi*.5*f;
  add(panels[f===face?id:(id+1)%3],M.majolica,white,x+f*.219,2.994,z,0,a);
  for(const side of both){
   const Z=z+side*1.398;
   const X=x+f*.235;
   cyl(X,2.999,Z,.151,3.994,cream,M.stone,16,.122);
   lathe(X,4.791,Z,[[.121,0],[.139,.019],[.133,.082],[.172,.129],[.19,.2],[.16,.214]],white,M.stone,16);
   cyl(X,1.077,Z,.177,.061,gold,M.brass,16);
   cyl(X,4.768,Z,.139,.047,gold,M.brass,16);
   block(side*1.17,2.981,.057,4.64,.046,gold,M.brass,.217*f);
   // Marble seat, one scrolled foot and one bronze fillet at either end.
   block(side*.992,.214,.493,.421,.191,cream,M.stone,.759*f);
   block(side*.992,.055,.603,.11,.277,white,M.stone,.759*f);
   block(side*.992,.37,.614,.108,.245,white,M.stone,.759*f);
  }
  block(0,.483,.652,.149,2.64,white,M.stone,.763*f);
  block(0,.408,.628,.017,2.58,ochre,M.brass,.763*f);
  wall(x+.757*f,z,.651,2.61);
  add(acanthus,M.stone,white,x+f*.126,6.115,z,0,a,0,.316,.42,.16);
 }
 shadow(x,z,3.73,5.6);
 wall(x,z,.966,3.53);
 for(const f of both){
  const X=x+face*.346,Z=z+f*2.187;
  urn(X,0,Z,1.183,id===1?8:9,id===0?0x236970:0xb86033);
  tuft(X,1.14,Z,1.124,1,5);
  spray(id===1?8:9,X,1.12,Z,1.23,1.46,rr(0,pi),.22);
  const p=pick(both);
  for(let k=0;k<2;k++)vine(X+face*.157,1.196,Z+p*(.04+.109*k),rr(.46,.92),p*.786,10);
 }
 spill(x,5.652,z+1.54,.807,id===1?9:8,1.18);
 for(let i=0;i<5;i++){
   const zz=z+rr(1.47,1.8);
   const length=rr(.6,1.54);
   for(let t=0;t<length;t+=.137){
     const w=(.39-.258*t/length)*rr(.64,1.35);
     spray(i%2===0?1:id===1?9:8,x+face*.41,5.71-t,zz+.126*sin(t*3.8+i),w,w*1.34,rr(-2.86,2.86),rr(2.46,3.32))
   }
 }
}


// Beneath the gallery slab, gilded suspension chains carry jewel-shaped
// lanterns. Their shaded sides retain the colour of amber under the arches.
function blownGlass(){
 const map=canvas(384,256,(c,w,h)=>{
  const a=c.createLinearGradient(0,0,0,h);
  for(const [v,col] of [[0,'#5b2c13'],[.08,'#c5712b'],[.2,'#ffbc4b'],[.46,'#fff2af'],[.77,'#ffd375'],[.93,'#cf7632'],[1,'#712910']])a.addColorStop(v,col);
  c.fillStyle=a;c.fillRect(0,0,w,h);
  for(let j=0;j<2;j++)for(let i=-1;i<10;i++){
   const x=48*i+(j?0:24),y=62+j*119;
   c.fillStyle=i%2?'rgba(133,47,5,.145)':'rgba(255,247,128,.186)';
   c.strokeStyle='#803e14';c.lineWidth=3;
   c.beginPath();c.moveTo(x,y-61);c.lineTo(x-24,y);c.lineTo(x,y+61);c.lineTo(x+24,y);c.closePath();c.fill();c.stroke()
  }
 });
 const m=new T.MeshBasicMaterial({vertexColors:true,map});
 m.name='Faceted amber';m.cast=false;m.color.setRGB(2.51,1.84,1.17);return m
}
function pendant(x,z,h,k=1){
 // The central pendants are between beams. Their canopies seat against the slab.
 const top=abs(z%20)===10?8.306:7.923;
 line([x,h,z],[x,top,z],.025,bronze,M.brass);
 lathe(x,top-.231,z,[[.052,0],[.118,.04],[.134,.102],[.272,.18],[.325,.2],[.325,.31],[0,.31]],ochre,M.brass,12);
 lathe(x,h,z,[[0,-.37],[.049,-.246],[.099,-.14],[.083,-.078],[.116,0],[.211,.076],[.243,.106],[.228,.144]],gold,M.brass,8,k);
 lathe(x,h,z,[[.204,.121],[.383,.401],[.347,.834],[.199,1.097]],white,M.opal,8,k);
 lathe(x,h,z,[[.206,1.061],[.249,1.116],[.162,1.181],[.096,1.247],[.064,1.37],[.082,1.42],[.033,1.479]],ochre,M.brass,8,k);
 const point=(a,t,R)=>[x+sin(a)*R*k,h+t*k,z+cos(a)*R*k];
 for(let i=0;i<8;i++){
   const a=pi*i/4;
   line(point(a,.128,.223),point(a,.401,.393),.016*k,bronze,M.brass);
   line(point(a,.399,.39),point(a,.831,.354),.019*k,bronze,M.brass);
   line(point(a,.83,.354),point(a,1.1,.214),.017*k,bronze,M.brass);
   for(const [y,d] of [[.401,.393],[.832,.351]])
    line(point(a,y,d),point(a+pi*.25,y,d),.022*k,ochre,M.brass)
 }
}
function pillar(x,z){
 for(const [h,t,w,c,m] of [
  [.088,.165,1.577,white,M.stone],[.203,.068,1.507,cream,M.stone],[.796,.059,1.451,ivory,M.stone],
  [.864,.024,1.44,ochre,M.brass],[.94,.105,1.494,white,M.stone],[1.011,.051,1.269,cream,M.stone],
  [3.462,.069,1.201,cream,M.stone],[3.537,.069,1.32,white,M.stone],[3.616,.039,1.452,bronze,M.brass],
  [3.929,.055,1.484,white,M.stone],[4.044,.051,1.513,cream,M.stone]
 ])box(x,h,z,w,t,w,c,m);
 for(let i=0;i<4;i++){
  const a=pi*.5*i,dx=sin(a),dz=cos(a);
  panel(x+.739*dx,3.761,z+.739*dz,1.456,.246,M.frieze,a);
  let depth=i%2?.541:.562;
  // A slender flush groove in each facet, with mitred ends at the collar.
  for(let side of both){
   box(x+dx*depth+dz*.403*side,2.254,z+dz*depth-dx*.403*side,.027,2.334,.015,0xbba383,M.marble,a);
  }
  for(let h of [1.098,3.407])box(x+dx*depth,h,z+dz*depth,.807,.028,.015,0xbba383,M.marble,a);
 }
}
function trailing(x,z,s,kind){
 const w=rr(.76,1.01);
 const heading=s>0?0:pi;
 // Terracotta wall baskets hooked over the projecting abacus.
 const X=x+s*.914;
 line([x+s*.579,3.822,z],[X,4.088,z],.038,bronze,M.brass);
 line([x+s*.579,4.089,z],[X+s*.208,4.089,z],.028,gold,M.brass);
 lathe(X,3.611,z,[[.003,.006],[.119,.047],[.245,.142],[.294,.281],[.301,.302],[.312,.346],[.263,.37],[0,.36]],0xaf663d,M.rock,12,w);
 spill(X,3.985,z,w*.744,kind,1.314);
 for(let j=0;j<9;j++){
  const a=rr(-1.4,1.4)+heading;
  const L=rr(.411,1.87),xx=X+.254*cos(a),zz=z-.254*sin(a);
  for(let t=0;t<L;t+=.184){
   const f=(L-t)/L,v=rr(.117,.232)*(.38+f*1.21);
   spray(r()<.19?kind:1,xx+.119*sin(t*3.8),3.93-t,zz-.14*cos(t*3.6),v,v*1.56,a+t*2.6,3+rr(-.63,.28))
  }
 }
}
function jardin(x,z,s,kind){
 // Earthen trough, inset soil and dense low aromatic herbs at the edge.
 const L=rr(2.22,3.16);
 box(x,.106,z,1.108,.211,L+.059,cream);
 box(x,.344,z,.961,.31,L,white);
 box(x,.412,z,.991,.026,L+.028,ochre,M.brass);
 box(x,.518,z,1.143,.12,L+.11,cream);
 box(x,.581,z,.965,.023,L-.075,0x3a2c18,M.rock);
 shadow(x,z,2.034,L*1.58);
 wall(x,z,1.05,L+.05);
 for(let i=0;i<19;i++){
   const dz=rr(-.432,.432)*L,v=rr(.52,1.04)*(1-abs(dz)*.296);
   const X=x+rr(-.277,.277),Z=z+dz;
   tuft(X,.549,Z,v,pick([2,1,13,kind,kind]),5);
   if(i%3===0)tuft(X,.561,Z,v*1.24,kind,4)
 }
 for(const side of both){
   const t=z+L*.388*side;
   spill(x+s*.236,.689,t,.441,1,1.3);
   vine(x+s*.525,.681,t,.542,s>0?0:pi,10)
 }
}
// A dressed stringer hides the ends of the individual treads. Both faces
// follow the same pitch as the brass handrail, including on mirrored stairs.
function stringers(s,f){
 const slope=8.93/18,rad=-f*Math.atan(slope);
 for(const side of both){
  const at=(off,h,z,w,t,d,c=white,m=M.stone,a=0)=>box((33.127+side*(2.847+off))*s,h,z*f,w,t,d,c,m,0,a);
  const g=new T.Shape();
  g.moveTo(0,0);g.lineTo(18,0);g.lineTo(18,8.93);g.closePath();
  const geo=new T.ExtrudeGeometry(g,{depth:.098,bevelEnabled:false});
  add(geo,M.stone,cream,(33.127+side*2.871)*s+.049*f,0,42*f,0,-f*pi/2,0,1,1,1,3.2);
  for(const [h,t,w,c,m] of [[.118,.207,.288,white,M.stone],[-.009,.044,.239,gold,M.brass],[-.134,.143,.196,cream,M.stone],[-.219,.027,.193,ink,M.marble]]){
    at(0,h+8.93*.5,51,w,t,Math.hypot(18,8.93),c,m,rad)
  }
  at(.074,.098,51.47,.203,.184,17.183,white);
  at(.066,.225,51.594,.162,.076,16.846,cream);
  at(.066,.29,51.713,.131,.024,16.56,ochre,M.brass);
  // Quiet relief panels below the incline, open around the tiled seat.
  for(const [z,d] of [[46.62,5.15],[55,7.789]]){
   if(side===1&&f===-s&&z>50)continue;
   const y=(z-42)*slope-.461;
   for(const e of both){
    const zz=z+e*d*.5,limit=(zz-42)*slope-.452;
    at(.104,(limit+.431)*.5,zz,.051,limit-.372,.087,ivory);
   }
   at(.104,.454,z,.051,.09,d,ivory);
   at(.103,y,z,.052,.079,d/Math.cos(rad),ivory,M.stone,rad);
  }
  // Cap the rail in turned stone and mark each stair entrance.
  const x=(side<0?30.63:34.84)*s;
  for(const top of [0,1]){
    if(top&&side<0){
     // The inside stair rail ends at the gallery's existing corner newel.
     lamp(30.412*s,10.2155,60.045*f,.749);
     continue;
    }
    const z=(42+18*top)*f,h=top*8.93;
    box(x,h+.538,z,.385,1.086,.385);
    for(const [y,w,t,c,m] of [[.176,.48,.24,cream,M.stone],[.917,.421,.047,gold,M.brass],[1.079,.519,.148,white,M.stone]])
     box(x,h+y,z,w,t,w,c,m);
    lamp(x,h+1.154,z,top?.749:.906);
  }
 }
}
export function loggias(){
 M.opal=blownGlass();
 const panels=[0,1,2].map(makePanel);
 for(const s of both){
  const x=s*X;
  exedra(s*46,s*15,-s,s>0?0:2,panels,false);
  exedra(s*46,-s*65,-s,s>0?2:0,panels,false);
  exedra(s*36.558,-s*55,s,1,panels,true);
  for(let k=-8;k<=8;k++){
   for(let x0 of [36,46])pillar(x0*s,k*10);
   if(abs(k)%2===1)pendant(x,10*k,4.815,1.382);
   if(k%4===0){
    for(const side of both)pendant(x+side*2.849,10*k,5.194,.952)
   }
  }
  for(const f of both)stringers(s,f);
  // Place the inscription on the sheltered flank of the flight opposite
  // the cypress tiles. Leave the passages under the other arches open.
  const title=s>0?'ظِلالُ اللَّيْمون':'رِواقُ الرُّمَّان';
  sign(title,s*36.145,2.786,s*55,4.273,1.372,s*pi/2,false,0,'Amiri');
  for(const side of both){
    const z=s*55+side*2.87;
    box(s*36.241,1.925,z,.491,.146,.562,cream);
    box(s*36.211,1.735,z,.231,.277,.283,white);
    line([s*36.116,1.486,z],[s*36.394,1.871,z],.031,gold,M.brass);
    lamp(s*36.31,1.998,z,.926);
  }
  jardin(s*36.711,s*54.06,s,s>0?9:8);
  urn(s*36.821,0,s*56.969,.974,5,ink);
  urn(s*37.226,0,s*57.771,.631,9,0xb1663d);
  for(const [gx,gz] of [[36,-7],[46,-5],[36,-3],[46,-1],[36,0],[46,3],[36,4],[46,6],[36,8]]){
    trailing(gx*s,gz*10*s,gx===36?s:-s,pick([8,9,8,1]))
  }
  for(const [gx,gz,t] of [[46,-76,5],[36,-72,9],[46,-43,8],[36,-34,5],[46,-22,9],[36,-12,1],[46,2,5],[36,17,8],[46,33,9],[36,45,5],[46,57,5],[36,66,9],[46,73,8]]){
    jardin(s*(gz===45?36.705:gx),s*gz,gx===36?s:-s,t)
  }
  // The narrow stone keyline guides the eye between the floor medallions.
  for(const side of both){
    const u=x+side*3.342;
    for(const [off,w,c,m] of [[0,.159,ink,M.marble],[.038,.019,gold,M.brass],[.134,.037,cedar,M.marble],[-.129,.022,ink,M.marble]])
     box(u+off*side,.0086+(off===.038?.003:0),0,w,.012,160,c,m);
  }
 }
}
