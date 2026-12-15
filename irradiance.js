import * as T from 'three';
import {GI_SIZE,GI_DATA} from './gi-data.js';

// Signed-axis diffuse probes. Source colors and powers can be tuned at runtime.
// An irradiance of 1 produces radiance 1/pi on a white Lambertian surface.
const [NX,NY,NZ]=GI_SIZE;
function volume(data,width,height,depth){
  const tex=new T.Data3DTexture(data,width,height,depth);
  tex.magFilter=tex.minFilter=T.LinearFilter;
  tex.wrapS=tex.wrapT=tex.wrapR=T.ClampToEdgeWrapping;
  tex.generateMipmaps=false;
  tex.needsUpdate=true;
  return tex;
}
function decode(){
  const stream=atob(GI_DATA);
  let cursor=0, previous=0;
  const next=()=>{
    const value=stream.charCodeAt(cursor>>>1);
    return (cursor++&1)?value&15:value>>>4;
  };
  const rgba=new Uint8Array(4*12*NX*NY*NZ);
  for(const channel of [1,0,2]){
    for(let i=0;i<rgba.length;i+=4){
      let code=next();
      if(code===15)code=16*next()+next();
      previous=(previous+((code>>>1)^-(code&1)))&255;
      rgba[i+channel]=channel===1?previous:previous+rgba[i+1];
    }
  }
  return rgba;
}
function compact(a){
  // Group adjacent probes into 4x4 m cells. Keep sky and bounce as two
  // hemispheres each, giving mobile GPUs one filtered read per fragment.
  const w=Math.ceil(NX/2),d=Math.ceil(NZ/2);
  const data=new Uint8Array(w*NY*d*4);
  const acc=new Float32Array(4);
  for(let z=0;z<d;z++)for(let y=0;y<NY;y++)for(let x=0;x<w;x++){
    acc.fill(0);
    for(let dz=0;dz<2;dz++)for(let dx=0;dx<2;dx++){
      const a0=Math.min(2*x+dx,NX-1), b0=Math.min(2*z+dz,NZ-1);
      const base=4*((b0*NY*6+y)*NX*2+a0);
      for(let field=0;field<2;field++)for(let sign=0;sign<2;sign++){
        const first=base+4*(field*6*NX*NY+sign*NX);
        let value=0;
        for(let face=0;face<3;face++){
          const j=first+face*8*NX*NY;
          const c=.25*a[j]+.6*a[j+1]+.15*a[j+2];
          value+=c*c*(face===1?.75:.125);
        }
        acc[2*field+sign]+=value*.25;
      }
    }
    const to=4*((z*NY+y)*w+x);
    for(let i=0;i<4;i++)data[to+i]=Math.round(Math.sqrt(acc[i]));
  }
  return volume(data,w,NY,d);
}
const pixels=decode();
export const irradianceUniforms={
  giField:{value:volume(pixels,2*NX,6*NY,NZ)},
  giSmall:{value:compact(pixels)},
  giSky:{value:new T.Color(0xbcdcff).multiplyScalar(1.23)},
  giBounce:{value:new T.Color(0xffd69f).multiplyScalar(5.6)}
};
const common=`
uniform vec3 giSky, giBounce;
vec3 giLocation(vec3 p,vec3 n,vec3 size) {
  // Offset out of the supporting surface before trilinear reconstruction.
  p+=n*vec3(.84,.665,.84);
  float indexY=p.y<9.48?(p.y-.48)/1.5:4.5+sqrt(2.25+2.*max(0.,p.y-9.48));
  vec3 q=vec3(.5+p.x/120.,(indexY+.5)/size.y,.5+p.z/220.);
  vec3 margin=.5001/size;
  return clamp(q,margin,1.-margin);
}
`;
export const irradianceGLSL=common+`
uniform highp sampler3D giField;
vec3 giAxis(vec3 uv) {
  vec3 f=texture(giField,uv).rgb;
  return f*f;
}
vec3 gardenIrradiance(vec3 worldPosition,vec3 worldNormal){
  const vec3 grid=vec3(${NX}.,${NY}.,${NZ}.);
  vec3 n=worldNormal;
  vec3 uv=giLocation(worldPosition,n,grid)*vec3(.5,1./6.,1.);
  vec3 sx=(1.-step(vec3(0.),n))*.5;
  vec3 a=uv+vec3(sx.x,0.,0.);
  vec3 b=uv+vec3(sx.y,1./6.,0.);
  vec3 c=uv+vec3(sx.z,2./6.,0.);
  vec3 w=n*n;
  vec3 sky=w.x*giAxis(a)+w.y*giAxis(b)+w.z*giAxis(c);
  vec3 off=vec3(0.,.5,0.);
  vec3 bounce=w.x*giAxis(a+off)+w.y*giAxis(b+off)+w.z*giAxis(c+off);
  return sky*giSky+bounce*giBounce;
}
`;
export const irradianceLiteGLSL=common+`
uniform highp sampler3D giSmall;
vec3 gardenIrradiance(vec3 worldPosition,vec3 worldNormal){
  const vec3 grid=vec3(${Math.ceil(NX/2)}.,${NY}.,${Math.ceil(NZ/2)}.);
  vec4 lobes=texture(giSmall,giLocation(worldPosition,worldNormal,grid));
  lobes*=lobes;
  vec2 light=mix(lobes.yw,lobes.xz,worldNormal.y*.5+.5);
  return light.x*giSky+light.y*giBounce;
}
`;
