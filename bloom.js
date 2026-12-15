import {sunGLSL,SUN} from './sun.js';
import * as T from 'three';

// A linear light pyramid. Each octave contributes a wider halo. The layers
// are blended before tone mapping, so sun glints can light the surrounding air.
export function effects(renderer, camera, scene, small) {
  const hdr = !!renderer.extensions.has('EXT_color_buffer_float');
  const type = hdr ? T.HalfFloatType : T.UnsignedByteType;
  const target = new T.WebGLRenderTarget(1, 1, {
    type,
    samples: small ? 0 : Math.min(4, renderer.capabilities.maxSamples),
    depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType)
  });
  const post = new T.Scene();
  const lens = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  post.add(quad);
  const levels = small ? 5 : 6;
  const layer = () => new T.WebGLRenderTarget(1, 1, {
    type, depthBuffer: false, stencilBuffer: false
  });
  const down = Array.from({length: levels}, layer);
  const up = Array.from({length: levels - 1}, layer);
  let strength = 1.61;

  const vertexShader = `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy, 0., 1.);
    }
  `;
  function shader(uniforms, fragmentShader) {
    return new T.ShaderMaterial({uniforms, vertexShader, fragmentShader,
      depthWrite: false, depthTest: false, toneMapped: false});
  }
  const makeDown = first => shader({
    img: {value: null}, stepUV: {value: new T.Vector2()}
  }, `
    varying vec2 vUv;
    uniform sampler2D img;
    uniform vec2 stepUV;
    vec3 tap(float x, float y) {
      vec3 c = texture2D(img, vUv + vec2(x,y)*stepUV).rgb;
      ${first ? `
        c = clamp(c, 0., 7.);
        float light = dot(c, vec3(.23,.64,.13));
        float level = mix(light, max(c.r,max(c.g,c.b)), .24);
        float mask = smoothstep(${hdr ? '.73, 1.32' : '.435, .96'}, level);
        c *= mask / (1.+.08*max(level-1.,0.));
      ` : ''}
      return c;
    }
    void main() {
      vec3 filtered = tap(0.,0.)*.125;
      filtered += (tap(-2.,-2.)+tap(2.,-2.)+tap(-2.,2.)+tap(2.,2.))*.03125;
      filtered += (tap(-2.,0.)+tap(2.,0.)+tap(0.,-2.)+tap(0.,2.))*.0625;
      filtered += (tap(-1.,-1.)+tap(1.,-1.)+tap(-1.,1.)+tap(1.,1.))*.125;
      gl_FragColor = vec4(filtered,1.);
    }
  `);
  const bright = makeDown(true);
  const reduce = makeDown(false);
  const spread = shader({
    base: {value: null}, img: {value: null},
    stepUV: {value: new T.Vector2()}, scatter: {value: .73}
  }, `
    varying vec2 vUv;
    uniform sampler2D img, base;
    uniform vec2 stepUV;
    uniform float scatter;
    vec3 tap(float x,float y) {
      return texture2D(img,vUv+vec2(x,y)*stepUV).rgb;
    }
    void main() {
      vec3 halo = tap(0.,0.)*4.;
      halo += (tap(0.,-1.)+tap(0.,1.)+tap(-1.,0.)+tap(1.,0.))*2.;
      halo += tap(-1.,-1.)+tap(1.,-1.)+tap(-1.,1.)+tap(1.,1.);
      gl_FragColor = vec4(mix(texture2D(base,vUv).rgb,halo*.0625,scatter),1.);
    }
  `);

  // Single-scattering sunlight. Integrate along the visible part of each
  // camera ray against the same depth atlas that shades the architecture.
  const sun=scene.children.find(o=>o.isDirectionalLight&&o.castShadow);
  const shafts=layer();
  const scatter=shader({
    zmap:{value:target.depthTexture},solar:{value:null},
    cam:{value:camera.matrixWorld},sm:{value:sun.shadow.matrix},
    clip:{value:new T.Vector2(camera.near,camera.far)},wh:{value:new T.Vector2()}
  },`
   #include <packing>
   varying vec2 vUv;
   uniform sampler2D zmap,solar;
   uniform mat4 cam,sm;
   uniform vec2 clip,wh;
   void main(){
    float d=clip.x*clip.y/(clip.y+(clip.x-clip.y)*texture2D(zmap,vUv).r);
    vec3 ray=mat3(cam)*vec3((vUv*2.-1.)*wh,-1.);
    float L=min(94.,d*length(ray));
    vec3 dir=normalize(ray);
    float towards=max(dot(dir,${sunGLSL}),0.);
    vec3 start=(sm*cam[3]).xyz;
    vec3 stepper=mat3(sm)*dir;
    float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    float clear=0.;
    const int steps=${small?26:46};
    for(int i=0;i<steps;i++){
     float s=L*((float(i)+jitter)/float(steps));
     vec3 q=start+stepper*s;
     float z=unpackRGBAToDepth(texture2D(solar,q.xy));
     float h=cam[3].y+dir.y*s;
     float glow=step(q.z,z)*(1.-smoothstep(32.,61.,h));
     clear+=glow*exp(-.020*s)*(.76+.52*smoothstep(.0,17.,h)+.85*exp(-.066*h*h));
    }
    float amount=clear*L/float(steps)*(.00104+.0054*towards*towards*towards+.0149*pow(towards,14.));
    gl_FragColor=vec4(amount,L/94.,0.,1.);
   }
  `);
  // One visibility sample across the solar disc for all the lens highlights.
  const disc=layer(),sunUV={value:new T.Vector2()},viewSun=new T.Vector3();
  const occlusion=shader({point:sunUV,depth:{value:target.depthTexture},
   wh:{value:scatter.uniforms.wh.value}},`
   uniform vec2 point,wh;
   uniform sampler2D depth;
   void main(){
    vec2 edge=min(point,1.-point);
    if(min(edge.x,edge.y)<.001){gl_FragColor=vec4(0.);return;}
    float light=0.;
    for(int j=0;j<32;j++){
      float t=float(j)+.5;
      vec2 q=vec2(sin(2.39996*t),cos(2.39996*t))*sqrt(t/32.);
      light+=smoothstep(.99966,.99994,texture2D(depth,point+.011*q/wh).r);
    }
    gl_FragColor=vec4(light*(1./32.)*smoothstep(.0,.061,min(edge.x,edge.y)));
   }`);
  const end = shader({
    point:sunUV,visible:{value:disc.texture},
    shafts:{value:shafts.texture},
    clr: {value: target.texture}, zmap: {value: target.depthTexture},
    inv: {value: new T.Vector2()}, wh: {value: new T.Vector2()},
    clip: {value: new T.Vector2()}, light: {value: null}, gain: {value: 1}
  }, `
    varying vec2 vUv;
    uniform sampler2D zmap, clr, light, shafts, visible;
    uniform vec2 point;
    uniform vec2 inv, wh, clip;
    uniform float gain;
    float z(vec2 uv) {
      return clip.x*clip.y / (clip.y+(clip.x-clip.y)*texture2D(zmap,uv).r);
    }
    vec3 pos(vec2 uv) { return vec3((uv*2.-1.)*wh,-1.)*z(uv); }
    vec3 diff(vec3 c, vec2 d) {
      vec3 a=pos(vUv+d)-c, b=c-pos(vUv-d);
      return abs(a.z)<abs(b.z)?a:b;
    }
    float occ(vec3 p) {
      vec3 n=normalize(cross(diff(p,vec2(inv.x,0.)),diff(p,vec2(0.,inv.y))));
      float angle=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283;
      vec2 dir=vec2(cos(angle),sin(angle));
      float reach=1.+smoothstep(6.,65.,-p.z)*2.15;
      float radius=clamp(.28*reach/(-p.z*wh.y),inv.y*5.,.085);
      float amount=0.;
      for (int i=0;i<16;i++) {
        float f=(float(i)+1.)/16.;
        vec2 delta=dir*max(radius*f*f,inv.y*1.5)*vec2(inv.x/inv.y,1.);
        vec3 v=pos(vUv+delta)-p;
        float dis=dot(v,v);
        amount+=max(0.,dot(v,n)*inversesqrt(dis+.000001)-.072)/(1.+dis*3./(reach*reach));
        dir=mat2(-.737369,.67549,-.67549,-.737369)*dir;
      }
      return clamp(1.-amount*.144,.29,1.);
    }
    vec3 optics(vec2 uv){
     float power=texture2D(visible,vec2(.5)).r;
     if(power<.004)return vec3(0.);
     vec2 lens=(uv-.5)*wh,source=(point-.5)*wh;
     vec2 off=lens-source;
     float rad=length(off);
     vec3 tint=vec3(1.,.83,.55);
     float sunRay=pow(abs(cos(6.*atan(off.y,off.x)+.31)),66.)*exp(-rad*15.);
     float halo=exp(-rad*9.7)*.12+sunRay*.46;
     vec3 fl=tint*halo;
     vec2 d=lens+.67*source;
     float q=length(d);
     fl+=vec3(.024,.059,.043)*exp(-58.*q);
     fl+=vec3(.008,.0145,.012)*exp(-96.*abs(q-.064));
     fl+=vec3(.047,.022,.016)*exp(-36.*length(lens+.344*source));
     fl+=vec3(.013,.017,.026)*(1.-smoothstep(.036,.043,length(lens+1.48*source)));
     return fl*power;
    }
    void main() {
      vec3 col=texture2D(clr,vUv).rgb;
      vec3 p=pos(vUv);
      float ao=p.z< -76.?1.:mix(occ(p),1.,smoothstep(9.,76.,-p.z));
      col*=vec3(ao,ao*.986+.014,ao*.916+.084);
      col*=vec3(1.005,1.017,1.052);
      float D=min(1.,length(p)/94.);
      vec2 beam=vec2(.0);
      for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
       vec2 v=texture2D(shafts,vUv+vec2(float(x),float(y))*inv*1.95).xy;
       float w=1./(1.+abs(v.y-D)*60.);
       beam+=vec2(v.x*w,w);
      }
      float hazelight=beam.x/beam.y;
      col+=vec3(1.,.704,.386)*hazelight;
      float l=dot(col,vec3(.23,.69,.08));
      col=mix(vec3(l),col,1.057);
      col=pow(max(vec3(.0),col),vec3(1.119,1.108,1.087));
      col+=vec3(.0015,.0025,.005);
      if(gain>0.){
        vec3 glow=texture2D(light,vUv).rgb;
        float response=.67+.33*smoothstep(.01,.24,l);
        col+=glow*vec3(1.,.947,.875)*(.136*gain*response);
        col+=optics(vUv)*min(1.65,.62*gain);
      }
      vec3 shoulder=max(vec3(0.),col-.405);
      col=min(col,vec3(.405))+.611*(1.-exp(-shoulder*1.635));
      vec2 radius=(vUv-.5)*1.41;
      col*=1.042-.277*pow(dot(radius,radius),1.37);
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }
  `);
  function pass(material, output) {
    quad.material = material;
    renderer.setRenderTarget(output);
    renderer.render(post, lens);
  }
  function resize() {
    let w = Math.max(1,renderer.domElement.width);
    let h = Math.max(1,renderer.domElement.height);
    target.setSize(w,h);shafts.setSize(Math.ceil(w/(small?4:2.6)),Math.ceil(h/(small?4:2.6)));
    end.uniforms.inv.value.set(1/w,1/h);
    for (let i=0; i<levels; i++) {
      w=Math.max(1,Math.ceil(w/2));
      h=Math.max(1,Math.ceil(h/2));
      down[i].setSize(w,h);
      if(up[i]) up[i].setSize(w,h);
    }
  }
  function draw() {
    renderer.setRenderTarget(target);
    renderer.render(scene,camera);
    if (strength>0) {
      for(let i=0; i<levels; i++) {
        const mat=i===0?bright:reduce;
        const source=i===0?target:down[i-1];
        mat.uniforms.img.value=source.texture;
        mat.uniforms.stepUV.value.set(1/source.width,1/source.height);
        pass(mat,down[i]);
      }
      let source=down[levels-1];
      for(let i=levels-2; i>=0; i--) {
        spread.uniforms.base.value=down[i].texture;
        spread.uniforms.img.value=source.texture;
        spread.uniforms.stepUV.value.set(1/source.width,1/source.height);
        spread.uniforms.scatter.value=i===0?.83:.72;
        pass(spread,up[i]);
        source=up[i];
      }
    }
    const u=end.uniforms, e=camera.projectionMatrix.elements;
    u.light.value=strength>0?up[0].texture:null;
    u.gain.value=strength;
    u.wh.value.set(1/e[0],1/e[5]);
    u.clip.value.set(camera.near,camera.far);
    scatter.uniforms.wh.value.copy(u.wh.value);
    scatter.uniforms.solar.value=sun.shadow.map.texture;
    viewSun.copy(SUN).transformDirection(camera.matrixWorldInverse);
    if(viewSun.z<-.12){
      sunUV.value.set(.5-.5*e[0]*viewSun.x/viewSun.z,.5-.5*e[5]*viewSun.y/viewSun.z);
    }else sunUV.value.set(-2,-2);
    if(strength>0)pass(occlusion,disc);
    pass(scatter,shafts);
    pass(end,null);
  }
  function setBloom(value) {
    if (Number.isFinite(value)) strength=Math.max(0,Math.min(2.5,value));
  }
  resize();
  return {draw,resize,setBloom};
}
