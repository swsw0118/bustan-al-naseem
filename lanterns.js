import * as T from 'three';
import {add, canvas, M, TAU, cos, sin} from './core.js';

// Cast bronze in the reveals, burnished gold along moulding edges.
const bronze=0x76401c, gold=0xe0a549, gilt=0xffda83, aged=0xa3682d, enamel=0x168d97;
const light = new T.MeshBasicMaterial({vertexColors:true});
light.color.setRGB(2.5,1.86,.9);
light.cast=false;
light.name='Honey glass';

const pin=new T.OctahedronGeometry(1);
const up=new T.Vector3(0,1,0), delta=new T.Vector3(), q=new T.Quaternion();
const stem=new T.CylinderGeometry(1,1,1,4,1,true);
function wire(a,b,w,finish=aged){
  delta.set(b[0]-a[0], b[1]-a[1], b[2]-a[2]);
  const d=delta.length();
  if(d<1e-6)return;
  q.setFromUnitVectors(up,delta.normalize());
  add(stem,M.brass,finish,(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5,0,q,0,w,d,w);
}

function profile(points,n=8){
  return new T.LatheGeometry(points.map(([r,h])=>new T.Vector2(r,h)),n);
}
const finial=profile([[0,0],[.54,.13],[.44,.24],[1,.36],[.93,.52],[.32,.7],[0,1]]);
const lanternBase=profile([[0,0],[.139,0],[.151,.016],[.146,.032],[.131,.034],
  [.124,.071],[.084,.082],[.069,.109],[.067,.15],[.085,.166],[.135,.185],[.159,.216],[.159,.24],[0,.24]]);
const lanternFrame=profile([[.165,.228],[.181,.245],[.174,.266],[.166,.268],[.166,.692],
  [.182,.701],[.184,.722],[.154,.736]]);
const lanternTop=profile([[0,.719],[.18,.719],[.169,.746],[.129,.76],[.12,.787],[.112,.824],
  [.082,.853],[.041,.877],[.024,.916],[.021,.946],[0,.95]]);
const lanternLight=profile([[0,.235],[.157,.235],[.157,.48],[.157,.7],[0,.7]]);
const pendantGlass=profile([[0,.031],[.5,.1],[.924,.211],[1,.33],[.873,.464],[.325,.78],[.32,.851],[0,.855]],7);
const pendantCap=profile([[0,.766],[.61,.766],[.55,.861],[.245,.905],[0,1]],7);
const pendantTip=profile([[0,-.222],[.268,-.097],[.334,.017],[.619,.083],[0,.097]],7);
const crownGlass=profile([[0,.105],[.52,.163],[.853,.249],[.972,.328],[.995,.433],
   [.888,.537],[.504,.668],[.464,.714],[.634,.785],[0,.785]],14);
const crownTop=profile([[0,.731],[.66,.73],[.75,.77],[.76,.814],[.528,.837],[.417,.892],[.143,.94],[.113,.997],[0,1]],14);
const crownFoot=profile([[0,0],[.127,.041],[.117,.081],[.396,.097],[.606,.143],[.663,.178],[0,.196]],14);
const collar=profile([[.002,-.64],[.41,-.56],[.54,-.34],[.82,-.292],[1,-.14],[1,.14],[.82,.292],[.54,.34],[.41,.56],[.002,.64]]);
const narrow=profile([[0,-.57],[.9,-.39],[1,.26],[.68,.48],[0,.51]]);
const hub=profile([[0,.001],[.32,.097],[.52,.184],[.88,.267],[1,.375],[.99,.487],[.813,.527],[.659,.541],[.476,.65],[.285,.677],[.21,.93],[0,1]],12);
const hoopCache=new Map();
// Dim the blown glass around the bronze mounts and keep a warm central core.
for(const geometry of [lanternLight,pendantGlass,crownGlass]){
  const pos=geometry.attributes.position,uv=geometry.attributes.uv;
  const colors=[];
  for(let i=0;i<pos.count;i++){
    const h=uv.getY(i);
    const core=Math.max(0,1-2.6*Math.abs(h-.5));
    const flute=.89+.11*Math.cos(TAU*4*uv.getX(i));
    colors.push((.58+.49*core)*flute,(.38+.63*core)*flute,(.19+.84*core)*flute);
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
}
let fret;
function metalwork(){
  if(fret)return fret;
  // A repeating pierced arch and eight-pointed rosette. The rectangular sheet
  // wraps the hoops and lantern faces with the spaces cut all the way through.
  const map=canvas(384,512,(c,w,h)=>{
    const field=c.createLinearGradient(0,0,0,h);
    for(let [t,tint] of [[0,'#84420f'],[.023,'#ffde8a'],[.047,'#aa672b'],[.29,'#e3ac4f'],
      [.54,'#c28a42'],[.81,'#fcd171'],[.929,'#c38234'],[.955,'#ffedaf'],[.98,'#8f4e1d']])field.addColorStop(t,tint);
    c.fillStyle=c.strokeStyle=field;
    c.fillRect(0,0,w,h);
    c.globalCompositeOperation='destination-out';
    c.beginPath();
    c.moveTo(21,456); c.lineTo(21,249);
    c.bezierCurveTo(21,136,110,183,192,51);
    c.bezierCurveTo(274,183,363,136,363,249);
    c.lineTo(363,456); c.closePath(); c.fill();
    function rosette(x,y,r){
      c.beginPath();
      for(let j=0;j<=16;j++){
        const phi=j*TAU/16,rad=(j%2?.53:1)*r;
        c.lineTo(x+rad*cos(phi),y+rad*sin(phi));
      }
      c.closePath();
    }
    for(const x of [0,w]){
      rosette(x,89,52); c.fill();
    }
    c.globalCompositeOperation='source-over'; c.lineWidth=12;
    rosette(192,274,92); c.stroke();
    for (const x of [0,w]) {
      c.beginPath();
      c.moveTo(x,246);
      const side=x===0?1:-1;
      c.bezierCurveTo(x+side*43,140,x+side*159,226,x+side*100,274);
      c.bezierCurveTo(x+side*176,341,x+side*90,424,x+side*20,370);
      c.stroke();
      c.beginPath();c.moveTo(192,182);c.lineTo(x+side*192,51);c.stroke();
      c.beginPath();c.moveTo(192,366);c.quadraticCurveTo(159+x*.177,420,x+side*125,456);c.stroke();
    }
    c.beginPath();c.arc(192,274,26,0,TAU);c.fill();
    c.globalCompositeOperation='destination-out';
    for(let j=0;j<6;j++){
      c.beginPath(); c.arc(32+64*j,485,8,0,TAU); c.fill();
    }
  },true);
  fret=new T.MeshPhongMaterial({map,vertexColors:true,side:T.DoubleSide,alphaTest:.39,shininess:18,specular:0xffc97b});
  fret.name='Pierced brass';
  return fret;
}
function detailBand(n,repeats,template){
  const key=n+':'+repeats+':'+(template?'frame':'hoop');
  if(hoopCache.has(key))return hoopCache.get(key);
  const geo=template||new T.CylinderGeometry(1,1,1,n,1,true);
  const uv=geo.attributes.uv;
  for(let i=0;i<uv.count;i++){
    uv.setX(i,uv.getX(i)*repeats);
    if(template)uv.setY(i,(template.attributes.position.getY(i)-.228)/(.736-.228));
  }
  hoopCache.set(key,geo);
  return geo;
}
function shape(geo,x,y,z,width,height,finish=gold,mat=M.brass,angle=0){
  add(geo,mat,finish,x,y,z,0,angle,0,width,height,width);
}
function jewel(x,y,z,w,h,tint=enamel,mat=M.brass){
  shape(pin,x,y,z,w,h,tint,mat);
}

// A glazed, freestanding lantern. Its lower rim starts at the supplied y.
export function lamp(x,y,z,h=1){
  shape(lanternBase,x,y,z,h,h,aged);
  shape(narrow,x,y+.127*h,z,h*.087,h*.066,gold);
  shape(lanternLight,x,y,z,h,h,0xfff9d6,light);
  shape(detailBand(8,8,lanternFrame),x,y,z,h,h,0xffffff,metalwork());
  shape(lanternTop,x,y,z,h,h,gold);
  shape(narrow,x,y+h*.751,z,h*.168,h*.047,bronze);
  shape(finial,x,y+h*.879,z,h*.044,h*.121,gilt);
  for(let i=0;i<8;i++){
    const a=TAU*i/8,X=x+.161*h*sin(a),Z=z+.161*h*cos(a);
    wire([X,y+h*.233,Z],[X,y+h*.714,Z],h*.012,bronze);
    jewel(x+sin(a)*h*.142,y+h*.771,z+cos(a)*h*.142,h*.026,h*.047);
  }
}

function hoop(x,y,z,rad,h,lights){
  const n=lights*4;
  shape(detailBand(n,2*lights),x,y,z,rad,h,0xffffff,metalwork());
  const key='edge:'+n;
  if(!hoopCache.has(key)){
    hoopCache.set(key,profile([[.982,-.5],[1.012,-.5],[1.012,.5],[.982,.5],[.982,-.5]],n));
  }
  for(const side of [-1,1]){
    shape(hoopCache.get(key),x,y+side*.486*h,z,rad,h*.148,side>0?aged:gold);
  }
}
function drop(x,y,z,H){
  const w=H*.23;
  shape(pendantGlass,x,y,z,w,H,0xfff6ce,light);
  shape(pendantCap,x,y,z,w,H,aged);
  shape(pendantTip,x,y,z,w,H,gold);
}

// The tier heights follow the lamp radius. The suspension stem alone changes
// length with the ceiling, so the pendants stay at a consistent scale.
export function chandelier(x,z,top,bottom,radius){
  const R=radius,big=R>4;
  const point=(a,r,y)=>[x+sin(a)*r*R,bottom+y*R,z+cos(a)*r*R];
  const hoopY=.825,lowY=.475,joinY=Math.min(2.04,.5*(top-bottom)/R+.51);
  const anchor=bottom+R*joinY;
  const y=h=>bottom+h*R;
  const n=big?24:12,secondary=big?12:6;
  hoop(x,y(hoopY),z,.968*R,.096*R,n);
  hoop(x,y(lowY),z,.54*R,.063*R,secondary);
  wire([x,y(.353),z],[x,top,z],.009*R,bronze);
  shape(hub,x,anchor-.079*R,z,.128*R,.194*R,gold);
  shape(hub,x,top-.24*R,z,.177*R,.24*R,aged);
  shape(collar,x,top-.029*R,z,.206*R,.066*R,gold);
  for(let u=0;u<3;u++){
    let s=(u+1)/4,Y=anchor+(top-anchor)*s;
    shape(collar,x,Y,z,R*.029,.071*R,gold);
  }
  for(let i=0;i<(big?8:6);i++){
    let a=i*TAU/(big?8:6);
    let last=point(a,.087,joinY);
    for(let j=1;j<=5;j++){
      let t=j/5;
      const p=point(a,.087+t*(.969-.087),joinY+(.863-joinY)*t-.34*t*(1-t));
      wire(last,p,.0052*R,gold);
      if(j===2||j===4){
        jewel(...p,R*.017,R*.038,aged);
        jewel(p[0],p[1]-.049*R,p[2],R*.015,R*.026,enamel);
      }
      last=p;
    }
    const foot=point(a,.969,hoopY-.05),inner=point(a,.54,lowY+.031);
    wire(foot,inner,R*.005,gold);
    wire(inner,point(a,.009,.337),R*.0042,gold);
    wire(inner,point(a,.027,1.28),R*.0038,aged);
    jewel(...point(a,.968,.906),R*.025,R*.072,gold);
    jewel(...point(a,.968,.955),R*.013,R*.029,enamel);
    jewel(...point(a,.542,.47),R*.029,R*.053,gilt);
  }
  for(let i=0;i<n;i++){
    const a=i*TAU/n;
    let upper=point(a,.968,hoopY-.04),lower=point(a,.968,i%2?.635:.572),H=i%2?.132:.165;
    wire(upper,[lower[0],lower[1]+H*R,lower[2]],R*.0058,aged);
    drop(...lower,H*R);
    jewel(...point(a,.98,hoopY),R*.022,R*.052,gilt);
    jewel(...point(a,.997,hoopY),R*.012,R*.03,enamel);
    const b=a+Math.PI/n;
    wire(point(b,.968,hoopY-.042),point(b,.968,.724),R*.0033,gold);
    jewel(...point(b,.968,.718),.012*R,.031*R,0xffedb8,light);
  }
  for(let i=0;i<secondary;i++){
    const a=i*TAU/secondary;
    wire(point(a,.54,lowY),point(a,.54,.42),R*.004,aged);
    drop(...point(a,.54,.293),R*.13);
  }
  shape(collar,x,y(1.26),z,.051*R,.126*R,gold);
  shape(collar,x,y(.42),z,.049*R,.116*R,aged);
  shape(crownGlass,x,bottom,z,.092*R,.387*R,0xfff7d2,light);
  shape(crownTop,x,bottom,z,.092*R,.387*R,gold);
  shape(crownFoot,x,bottom,z,.092*R,.387*R,aged);
  for(let i=0;i<7;i++){
    const a=i*TAU/7;
    wire(point(a,.064,.299),point(a,.096,.157),R*.0039,aged);
    wire(point(a,.096,.157),point(a,.055,.066),R*.0039,aged);
    jewel(...point(a,.096,.157),R*.011,R*.022,enamel);
  }
}
