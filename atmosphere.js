import {fountainSites} from './fountain-impact.js';
import {sunGLSL,SUN} from './sun.js';
import * as T from 'three';
import {rr,r,time,TAU} from './core.js';

// A tile of pollen, seeds and tiny highlights follows the viewer, but
// each fleck keeps a stable position in the world as the tile wraps.
export function atmosphere(scene,sun,small){
 const uniforms={t:time,solar:{value:null},sm:{value:sun.shadow.matrix},density:{value:1}};
 function cloud(name,points,seeds,vertex,frag,order){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setAttribute('seed',new T.Float32BufferAttribute(seeds,4));
  const m=new T.ShaderMaterial({
   uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`
    #include <packing>
    uniform mat4 sm;
    uniform sampler2D solar;
    uniform float t,density;
    attribute vec4 seed;
    varying float light;
    varying vec3 tint;
    float sunshine(vec3 p){
     vec3 q=(sm*vec4(p,1.)).xyz;
     return smoothstep(-.00016,.00035,unpackRGBAToDepth(texture2D(solar,q.xy))-q.z);
    }
    void main(){`+vertex+'}',
   fragmentShader:`
    varying vec3 tint;
    varying float light;
    void main(){
     vec2 uv=gl_PointCoord*2.-1.;
     float d=dot(uv,uv);
     if(d>1.)discard;
     `+frag+`
     gl_FragColor=vec4(tint,mask*light);
    }`
  });
  const obj=new T.Points(g,m);
  obj.name=name;obj.renderOrder=order;obj.frustumCulled=false;
  obj.layers.set(1);scene.add(obj)
 }
 const dust=[],dx=[];
 for(let i=0;i<(small?1550:3170);i++){
  dust.push(rr(0,42),rr(0,19),rr(0,42));
  dx.push(r(),r(),r(),r()*TAU)
 }
 cloud('Sunlit pollen',dust,dx,`
   float a=seed.w,omega=.29+seed.y*.586;
   float b=t*omega+a;
   vec3 offset=vec3(.41*sin(.71*b)+t*(.146+.13*seed.x),.32*cos(.78*b)+t*(.11*seed.z-.057),.38*cos(b)-t*.093);
   vec3 tile=vec3(42.,19.,42.);
   vec3 p=cameraPosition+mod(position+offset-cameraPosition+.5*tile,tile)-.5*tile;
   vec3 rel=p-cameraPosition;
   vec4 view=viewMatrix*vec4(p,1.);
   gl_Position=projectionMatrix*view;
   float dist=length(rel);
   float fade=(1.-smoothstep(14.,20.8,dist))*(1.-smoothstep(6.,9.4,abs(rel.y)))*smoothstep(.35,1.8,dist)*smoothstep(.12,.53,p.y);
   float illuminated=sunshine(p);
   float size=(13.2+27.*pow(seed.x,3.))*density/max(1.,dist);
   float pulse=pow(.5+.5*sin(1.349*b),4.);
   float forward=max(dot(normalize(rel),${sunGLSL}),0.);
   float smallseed=step(.96,seed.z);
   gl_PointSize=clamp(size*(1.+.63*smallseed),1.24,22.);
   light=fade*(.077+.93*illuminated+.31*smallseed)*(.32+.98*pulse+.51*forward)*smoothstep(.2,1.65,size);
   tint=mix(vec3(1.6,1.42,.78),vec3(1.21,1.48,1.51),seed.y);
 `,`float mask=exp(-4.75*d)*(1.-d);`,6);

 // Short-lived reflected points on the pool. The glints are depth-tested
 // against the marble rims, bridges and lily pads.
 const surface=[],phases=[];
 for(let i=0;i<575;i++){
  let x,z;
  if(i<226){
   const a=rr(0,TAU),r0=rr(4.58,11.64);
   x=Math.sin(a)*r0;z=Math.cos(a)*r0
  }else{x=rr(-6.13,6.13);z=rr(27.3,76.7)*(i%2?1:-1)}
  surface.push(x,-.068,z);phases.push(r(),r(),r(),r()*TAU)
 }
 cloud('Caustic highlights',surface,phases,`
   float p0=t*(.127+.14*seed.z)+seed.x;
   float f=fract(p0);
   vec3 p=position+vec3(sin(1.73*t+seed.w)*.082,.008*cos(t*3.+seed.w),.12*cos(t+seed.w));
   float a=max(0.,1.-abs(f-.51)*9.8);
   float d=length(p-cameraPosition);
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   gl_PointSize=clamp((14.+18.*seed.y)*density*7.2/max(4.,d),3.,48.);
   light=(.139+1.22*sunshine(p))*a*a*(1.-smoothstep(19.,46.,d));
   tint=vec3(2.11,2.32,2.37);
 `,`
   float star=exp(-abs(uv.x)*47.)+exp(-abs(uv.y)*42.);
   float mask=exp(-36.*d)*1.6+(1.-d)*(1.-d)*star*.55+.082*exp(-3.7*d);
 `,5);

 // Sun catches the fine mist above the broad lower basins.
 const mist=[],params=[];
 for(const [x,z,s] of fountainSites)for(let i=0;i<69;i++){
   let a=r()*TAU,u=rr(3.01,3.89)*s;
   mist.push(x+Math.sin(a)*u,.041,z+Math.cos(a)*u);
   params.push(r(),r(),r(),s)
 }
 cloud('Fountain mist',mist,params,`
   float q=t*(.146+seed.z*.079)+seed.x;
   float f=fract(q),s=seed.w;
   vec3 p=position+s*vec3(.57*f+.16*sin(q*4.),(.468+.65*seed.y)*f,-.46*f);
   float d=length(p-cameraPosition);
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   gl_PointSize=clamp(density*(620.+seed.y*371.)*s/max(1.,d),8.,184.);
   float a=sin(3.14159265*f);
   light=a*a*(.037+.094*sunshine(p))*(1.-smoothstep(22.,47.,d));
   tint=vec3(.71,.96,1.18);
 `,`float mask=exp(-3.3*d)*(1.-d);`,4);
 return h=>{
  uniforms.density.value=Math.min(h/900,2);
  uniforms.solar.value=sun.shadow.map?.texture||null;
 }
}
