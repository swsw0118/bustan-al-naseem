import * as T from 'three';
import {M, add, white, cream, time, TAU} from './core.js';
import {SUN} from './sun.js';
import reflections from './fountain-reflections.jpg';
import {fountainSites,tiers,bowlWakeGLSL,landingRadius} from './fountain-impact.js';

const {sin,cos,sqrt,hypot,min,max,PI}=Math;
const bowls=[
  // lip radius, lip elevation, depth, water elevation
  [2.75,1.44,.87,1.407],
  [1.55,3.41,.695,3.382],
  [.708,4.862,.50,4.841]
];
// The first three sets of jets each emerge from a turned ferrule through
// the lip. The crown of the fountain has a single upward-facing nozzle.
const outlets=[
  // radius, height, initial upwards speed, bore radius
  [2.837,1.374,.495,.047],
  [1.619,3.354,.39,.039],
  [.761,4.818,.31,.028],
  [.047,5.098,4.93,.0135]
];
const brass=0xd2a456;

// A local reflection probe at each fountain, baked from six views of the
// hall. Correct parallax with a box extending from the water to the vault.
// The bright parts of each probe are stored up to 3.5 in scene-linear light.
const hallMap=new T.TextureLoader().load(reflections);
hallMap.wrapS=T.RepeatWrapping;
function probeOrigin(i){
  const [x,z,s]=fountainSites[i];
  return 'vec3('+[x,2.35*s,z].map(v=>v.toFixed(6)).join(',')+')';
}
const probeGLSL=`
  uniform sampler2D hallMap;
  vec3 hall(vec3 world,vec3 ray,float roughness){
    float k=world.z< -20.?-1.:(world.z>20.?1.:0.);
    vec3 origin=k<0.?${probeOrigin(0)}:(k>0.?${probeOrigin(2)}:${probeOrigin(1)});
    vec3 p=world-origin;
    vec3 limit=vec3(17.,ray.y>0.?47.:-origin.y,22.);
    limit.xz*=sign(ray.xz+1.e-9);
    vec3 hit=(limit-p)/(ray+1.e-8);
    vec3 dir=normalize(p+ray*max(0.,min(hit.x,min(hit.y,hit.z))));
    float u=atan(dir.x,dir.z+1.e-8)*.159154943+.5;
    float v=asin(clamp(dir.y,-1.,1.))*.318309886+.5;
    vec2 uv=vec2(u,(k+1.+clamp(v,.023,.977))/3.);
    vec3 radiance=textureLod(hallMap,uv,roughness).rgb;
    return radiance*radiance*3.5;
  }
`;

// A continuous cut through the stone. World coordinates preserve the
// direction and scale of the grain around rolled lips and turned stems.
// uv.x carries the spray footprint and uv.y the waterline.
function marble(){
  const mat=new T.MeshPhongMaterial({vertexColors:true,name:'Carved basin marble'});
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{hallMap:{value:hallMap},grainMap:{value:M.calcite},crystalMap:{value:M.thassos},clock:time});
    shader.vertexShader='varying vec3 marblePos; varying vec2 wetMap;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nmarblePos=position;wetMap=uv;');
    shader.fragmentShader=`
      varying vec3 marblePos;
      varying vec2 wetMap;
      uniform sampler2D grainMap, crystalMap;
      uniform float clock;
      ${probeGLSL}
    `+shader.fragmentShader
      .replace('#include <lights_phong_fragment>',`
        vec3 wn=inverseTransformDirection(normal,viewMatrix);
        vec2 warp=vec2(dot(marblePos,vec3(.51,.29,.69)),dot(marblePos,vec3(.14,.91,-.33)));
        vec3 axes=pow(abs(wn),vec3(4.));
        axes/=max(.00001,dot(axes,vec3(1.)));
        vec3 p=marblePos*.79;
        float chalk=dot(axes,vec3(texture2D(grainMap,p.zy).g,texture2D(grainMap,p.xz).g,texture2D(grainMap,p.xy).g));
        vec3 stone=texture2D(crystalMap,warp*.336).rgb;
        float grain=texture2D(grainMap,warp*2.77).g;
        float wet=smoothstep(.088,.74,wetMap.x+(chalk-grain)*1.44);
        wet=max(wet,wetMap.y*.92);
        diffuseColor.rgb*=clamp(.98+.835*(chalk-.763)+.88*(stone-.81)+.23*(grain-.763),.61,1.08);
        diffuseColor.rgb*=mix(vec3(1.),vec3(.74,.778,.776),wet);
        // A broken film of water pools in the shallowest parts of the stone.
        float relief=(chalk+.27*grain+.33*stone.g)*mix(.191,.082,wet);
        vec2 slope=clamp(vec2(dFdx(relief),dFdy(relief)),vec2(-.033),vec2(.033));
        normal=normalize(normal+vec3(slope,0.));
        #include <lights_phong_fragment>
        material.specularShininess=mix(28.,147.,wet)*clamp(.35+.84*grain,.67,1.2);
        material.specularColor=mix(vec3(.012),vec3(.038),wet);
      `)
      .replace('#include <lights_fragment_end>',`
        #include <lights_fragment_end>
        // Grazing reflection in the damp stone and a little moving pool
        // bounce on the down-facing petals of the bowl.
        vec3 eye=normalize(cameraPosition-marblePos);
        float fres=pow(1.-clamp(dot(wn,eye),0.,1.),4.);
        vec3 reflected=hall(marblePos,reflect(-eye,inverseTransformDirection(normal,viewMatrix)),2.72-2.13*wet);
        reflectedLight.indirectSpecular+=reflected*(.016+.082*wet+fres*(.09+.45*wet));
        float flicker=sin(warp.x*34.+clock*1.33+sin(warp.y*19.-clock))+sin(warp.y*26.+clock+sin(warp.x*27.+clock*.74));
        vec3 bounce=reflectedLight.indirectDiffuse;
        float luminance=dot(bounce,vec3(.213,.715,.072));
        reflectedLight.indirectDiffuse=mix(bounce,vec3(luminance),max(-wn.y,0.)*.32);
        reflectedLight.indirectDiffuse*=1.137+vec3(.028,.051,.059)*max(-wn.y,0.)*flicker;
      `);
  };
  return mat;
}
let basinStone;
function sculpture(x,z,s){
  basinStone??=marble();
  // Measure the neighbourhood of every outlet and every landing. Dry
  // marble between the impacts keeps its lighter, less reflective finish.
  const wet=[];
  for(let k=0;k<4;k++){
    const [n,start]=tiers[k];
    const [r,y,,w]=outlets[k];
    for(let i=0;i<n;i++){
      const a=start+i*TAU/n;
      const h=k===0?-.086/s:bowls[k-1][3];
      const d=landingRadius(tiers[k],i);
      if(k<3)wet.push([r*sin(a),y,r*cos(a),1/(5.95*w),1/(6.4*w)]);
      wet.push([d*sin(a),h,d*cos(a),1/(.699*tiers[k][4]),1/(.4*tiers[k][4])]);
    }
  }
  function turn(path,n=64,color=white,flutes=0,material=basinStone){
    const geo=new T.LatheGeometry(path.map(v=>new T.Vector2(v[0],v[1])),n);
    if(material===basinStone){
      const v=geo.attributes.position,uv=geo.attributes.uv,tones=[],m=path.length;
      for(let j=0;j<=n;j++){
        const a=j*TAU/n,c=cos(a),u=sin(a);
        const lobe=Math.pow(.5+.5*cos(flutes*a),.73);
        for(let i=0;i<m;i++){
          const [base,height,relief=0,shade=1,slope=0]=path[i],idx=j*m+i;
          const r=base+relief*lobe,y=height-relief*lobe*slope;
          v.setXYZ(idx,r*u,y,r*c);
          const tone=shade*(1-.23*(1-lobe)*min(relief*37,1));
          tones.push(tone,tone,tone);
          let splash=0;
          for(const [X,Y,Z,A,B] of wet){
            if(Math.abs(y-Y)*B>1)continue;
            splash=max(splash,1-((X-r*u)**2+(Z-r*c)**2)*A*A-(Y-y)**2*B*B);
          }
          uv.setXY(idx,splash,min(1,max(0,(.127-y*s)*5.1)));
        }
      }
      geo.setAttribute('color',new T.Float32BufferAttribute(tones,3));
      geo.computeVertexNormals();
      // Weld the cut line of the lathe before batching.
      const normals=geo.attributes.normal;
      for(let i=0;i<m;i++){
        const normal=new T.Vector3().fromBufferAttribute(normals,i)
          .add(new T.Vector3().fromBufferAttribute(normals,i+n*m)).normalize();
        normals.setXYZ(i,...normal);normals.setXYZ(i+n*m,...normal);
      }
    }
    add(geo,material,color,x,0,z,0,0,0,s,s,s);
  }
  function fillet(r,y,h,n=72){
    turn([[r-.029,y-h],[r-.003,y-h],[r+.002,y-h*.46],[r+.002,y+h*.46],[r-.003,y+h],[r-.029,y+h]],n,brass,0,M.brass);
  }
  turn([[.01,-.52],[1.683,-.52],[1.683,.021],[1.674,.045],[1.641,.072],
    [1.492,.072,0,.69],[1.488,.087,0,.65],[1.488,.123],[1.462,.158],[1.427,.178],
    [1.316,.182],[1.27,.197,0,.77],[1.27,.261,0,.74],[1.249,.281],[1.201,.29],[.01,.29,0,.57]],72,cream);
  turn([[.01,.26],[1.174,.26,0,.54],[1.167,.305],[1.147,.341],[1.09,.375],[1.046,.375],
    [1.023,.395,0,.62],[.989,.415,0,.78],[.958,.446],[.938,.479],[.943,.49],[.962,.51],
    [.966,.538],[.945,.556],[.866,.577,0,.62],[.795,.602,0,.64],[.776,.709],[.626,.84],[.01,.84]]);
  fillet(1.278,.217,.013);
  function bowl(k){
    const [r,y,d]=bowls[k],[n,start]=tiers[k];
    // The petals lighten the undercut and flare out into a broad torus.
    const profile=[
      [.158,0,0,.58],[.268,0,0,.67],[.287,.013],[.305,.058],[.308,.099],
      [.296,.131,0,.63],[.32,.159,0,.66],[.358,.173,.011,.81],
      [.43,.202,.018],[.51,.24,.023],[.632,.306,.026],
      [.745,.392,.025],[.832,.496,.022],[.894,.601,.017],[.924,.68,.011],
      [.931,.706],[.928,.73,0,.72],[.937,.749,0,.62],[.964,.761],[.972,.783],
      [.971,.802],[.963,.818,0,.77],[.967,.838],[.988,.867],[.998,.9],
      [1,.943],[.998,.962],[.991,.984],[.98,.998],[.963,1],[.949,.995],
      [.936,.979],[.927,.951],[.925,.886,0,.8],[.902,.76,0,.77],[.765,.55,0,.69],[.15,.49,0,.49]
    ].map(([a,t,w=0,m])=>[a*r,y-d*(1-t),w*r,m,.76]);
    turn(profile,n*8,white,n*2);
    fillet(.973*r,y-d*.184,d*.012,n*5);
    const [rad,h,vy,w]=outlets[k];
    const collar=new T.LatheGeometry([[1.62,-3.4],[1.56,-1.67],[1.34,-1.49],[1.23,-1.31],
      [1.2,-.61],[1.32,-.5],[1.32,-.26],[1.25,-.09],[1.12,-.03],[.945,0],[.91,-1.97]].map(([X,Y])=>new T.Vector2(X*w,Y*w)),12);
    const bore=new T.CircleGeometry(.928*w,12);
    for(let i=0;i<n;i++){
      const a=start+i*TAU/n;
      const {vx}=pathOf(k,i,s);
      const theta=Math.atan2(vx,vy);
      const X=x+s*rad*sin(a),Z=z+s*rad*cos(a);
      add(collar,M.brass,brass,X,h*s,Z,theta,a,0,s,s,s);
      add(bore,M.plain,0x402b14,X,h*s,Z,theta-PI*.5,a,0,s,s,s);
    }
  }
  function shaft(y,h,r){
    const contour=[
      [.001,-.18],[1.31,-.18],[1.31,.006,0,.68],[1.292,.041],[1.241,.067],
      [1.147,.069,0,.74],[1.115,.085],[1.112,.104],[1.065,.127],[1.026,.128,0,.71],
      [.989,.147],[.924,.157,.026],[.837,.189,.068],[.708,.251,.086],[.612,.343,.093],
      [.574,.435,.092],[.591,.528,.096],[.637,.611,.094],[.734,.678,.071],
      [.821,.713,.027],[.847,.729],[.864,.752],[.856,.768],[.826,.786,0,.73],
      [.837,.809],[.87,.82],[.87,.838],[.828,.852,0,.78],[.797,.866,0,.72],[.785,.9],
      [.84,.941],[1.011,.966],[1.047,.987],[1.042,1.036,0,.63],[.001,1.04]
    ].map(([u,t,w=0,m])=>[r*u,y+h*t,w*r,m]);
    turn(contour,96,white,16);
    fillet(.853*r,y+.868*h,.012);
    fillet(1.022*r,y+.138*h,.009);
  }
  bowl(0);shaft(1.44,1.30,.552);
  bowl(1);shaft(3.41,.97,.308);
  bowl(2);
  turn([[.001,4.77],[.217,4.77],[.211,4.854],[.19,4.9],[.166,4.925],[.137,4.933],[.114,4.959],[.099,5.011],[.125,5.044],[.123,5.077],[.076,5.101],[.066,5.085]],48);
  fillet(.128,5.062,.013,40);
  turn([[.089,5.082],[.093,5.1],[.088,5.111],[.063,5.111],[.062,5.079],[.001,5.079]],32,brass,0,M.brass);
}

function pathOf(k,i,s){
  const [r,y,pressure,w]=outlets[k];
  const tier=tiers[k];
  const reach=landingRadius(tier,i);
  const endY=k===0?-.086/s:bowls[k-1][3];
  const vy=pressure*(1+sin(i*2.018+3.9*k)*.034);
  const flight=(vy+sqrt(vy*vy+19.62*(y-endY)))/9.81;
  const vx=(reach-r)/flight;
  return {r,y,w,reach,endY,vy,vx,flight};
}


// Shared light transport for the jets, spray and basin surfaces. The
// transparent sheet transmits most of the garden behind it. The remainder
// is a grazing sky reflection and shadow-tested, directional sunlight.
const vertexHead=`
  #include <common>
  #include <fog_pars_vertex>
  #include <shadowmap_pars_vertex>
  uniform float clock;
  uniform float invTime;
  varying vec3 vWorld;
`;
const project=`
  vec4 worldPosition=modelMatrix*vec4(p,1.);
  vWorld=worldPosition.xyz;
  vec4 mvPosition=viewMatrix*worldPosition;
  gl_Position=projectionMatrix*mvPosition;
  vec3 transformedNormal=normalMatrix*axis;
  #include <shadowmap_vertex>
  #include <fog_vertex>
`;
const fragmentHead=probeGLSL+`
  #include <common>
  #include <packing>
  #include <lights_pars_begin>
  #include <shadowmap_pars_fragment>
  #include <shadowmask_pars_fragment>
  #include <fog_pars_fragment>
  uniform vec3 sunDir;
  varying vec3 vWorld;
  vec3 sunLight(){
    #if NUM_DIR_LIGHTS > 0
      return directionalLights[0].color;
    #else
      return vec3(0.);
    #endif
  }
  vec3 skylight(){
    #if NUM_HEMI_LIGHTS > 0
      return hemisphereLights[0].skyColor;
    #else
      return vec3(.26,.38,.53);
    #endif
  }
  vec4 waterHighlight(vec3 normalW, float gloss){
    vec3 eye=normalize(cameraPosition-vWorld);
    vec3 R=reflect(-eye,normalW);
    float rim=pow(1.-min(1.,abs(dot(normalW,eye))),3.);
    float light=getShadowMask();
    float sky=smoothstep(-.27,.63,R.y);
    float cosine=max(0.,dot(R,sunDir));
    float gleam=pow(cosine,gloss)*light;
    float back=pow(max(0.,dot(-eye,sunDir)),7.)*light;
    float rough=mix(.57,2.44,smoothstep(.09,1.75,length(fwidth(normalW))));
    vec3 reflected=hall(vWorld,R,rough);
    vec3 transmitted=hall(vWorld,refract(-eye,normalW,.57),rough);
    vec3 c=mix(transmitted,reflected,.33+.57*rim);
    c+=sunLight()*(gleam*.91+light*pow(cosine,18.)*.041+back*.062);
    c+=skylight()*(.045+.115*rim);
    return vec4(c,min(.97,.295+.51*rim+.42*gleam+.15*back));
  }
`;
const finish=`
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
`;
const jetVS=vertexHead+`
  attribute vec4 stream;
  varying vec3 vJetNormal;
  varying vec4 vFlow;
  void main(){
    float f=stream.x,phase=stream.y,flight=stream.z;
    float emission=clock*invTime-f*flight;
    float wave=sin(39.*emission+phase)+.54*sin(82.*emission+phase*.66);
    float late=smoothstep(.3,.92,f);
    float pinch=max(.18,1.-late*.49+(.09+.284*late)*wave);
    vec3 axis=normal;
    vec3 p=position+normal*stream.w*pinch;
    p.xz+=vec2(sin(19.1*emission+phase),cos(17.16*emission-phase))*(.002+.014*late)*sin(f*3.141593);
    vJetNormal=normal;
    vFlow=vec4(f,emission,phase,uv.y);
    ${project}
  }
`;
const jetFS=fragmentHead+`
  varying vec3 vJetNormal;
  varying vec4 vFlow;
  void main(){
    float f=vFlow.x, h=vFlow.y, ph=vFlow.z, a=vFlow.w*6.2831853;
    float late=smoothstep(.36,1.,f);
    float pinch=sin(39.*h+ph)+.54*sin(82.*h+ph*.66);
    float aa=.16+min(1.,fwidth(pinch)*.43);
    float stream=smoothstep(-aa,aa,1.67+pinch-late*2.47);
    float fine=1.-smoothstep(.002,.022,fwidth(h));
    vec3 waves=sin(h*vec3(42.,56.,61.)+a*vec3(2.,4.,3.)+ph);
    waves+=.46*fine*sin(h*vec3(132.,159.,124.)-a*vec3(3.,4.,2.)-ph);
    vec3 N=normalize(vJetNormal+waves*(.137+.11*late));
    vec4 clear=waterHighlight(N,68.+fine*57.);
    gl_FragColor=vec4(clear.rgb,clear.a*stream);
    ${finish}
  }
`;

// Ballistic instanced beads. Each impact launches its splash from exactly
// the same centre as the surface displacement in the water shader.
const beadVS=vertexHead+`
  attribute vec4 initial;
  attribute vec4 impulse;
  attribute vec4 scatter;
  varying vec2 vCircle;
  varying float vAlpha;
  void main(){
    float life=impulse.w;
    float f=fract(clock*invTime/life+scatter.z);
    bool falling=scatter.w>0.;
    float dt=f*life;
    vec3 p=initial.xyz+impulse.xyz*dt;
    p.y-=4.905*dt*dt;
    p.xz+=scatter.xy*f*f*(falling?sin(f*3.141593):1.);
    vec3 axis=vec3(0.,1.,0.);
    ${project}
    vec3 v=impulse.xyz-vec3(0.,9.81*dt,0.);
    vec2 motion=(mat3(viewMatrix)*v).xy;
    vec2 line=normalize(motion+vec2(.00001));
    float size=initial.w*length(modelMatrix[0].xyz);
    vec2 shift=line*position.y*(1.+length(motion)*.217)+vec2(line.y,-line.x)*position.x;
    gl_Position.xy+=shift*size*vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
    vCircle=line*position.y+vec2(line.y,-line.x)*position.x;
    float fade=falling?smoothstep(scatter.w-.14,scatter.w+.07,f):smoothstep(0.,.14,f);
    vAlpha=fade*(1.-smoothstep(.951,1.,f));
  }
`;
const beadFS=fragmentHead+`
  varying vec2 vCircle;
  varying float vAlpha;
  void main(){
    float r=dot(vCircle,vCircle);
    if(r>1.)discard;
    vec3 N=inverseTransformDirection(vec3(vCircle,sqrt(max(0.,1.-r))),viewMatrix);
    vec4 clear=waterHighlight(N,54.);
    float sparkle=pow(max(0.,dot(sunDir,N)),3.)*getShadowMask();
    vec3 color=clear.rgb+sunLight()*.14*sparkle+skylight()*.131;
    gl_FragColor=vec4(color,vAlpha*(clear.a+.239)*(1.-smoothstep(.64,1.,r)));
    ${finish}
  }
`;

const basinVS=vertexHead+`
  varying vec3 vLocal;
  void main(){
    vec3 axis=vec3(0.,1.,0.);
    vec3 p=position;
    vLocal=position;
    ${project}
  }
`;
const basinFS=fragmentHead+bowlWakeGLSL+`
  uniform float clock;
  uniform float invTime;
  varying vec3 vLocal;
  void main(){
    float t=clock*invTime;
    vec2 p=vLocal.xz;
    vec3 wave=bowlWake(p,t,vLocal.y,length(fwidth(p)));
    vec2 w=wave.xy*.21+sin(p*24.+cos(p.yx*17.+t*3.)+1.77*t)*.035;
    vec3 N=normalize(vec3(w.x,1.,w.y));
    vec3 eye=normalize(cameraPosition-vWorld);
    vec3 R=reflect(-eye,N);
    float light=getShadowMask();
    float radius=vLocal.y<2.?2.56:vLocal.y<4.?1.43:.658;
    float centre=length(p)/radius;
    float edge=smoothstep(.06,.39,centre)*(1.-smoothstep(.81,1.,centre));
    float sheen=.67+.17*sin(p.x*8.+p.y*11.+2.*t)+.12*sin(p.y*25.-t*3.);
    vec3 base=vec3(.146,.515,.48)*(.215+.61*light)*(.47+.64*edge)*(.87+.22*sheen);
    vec3 reflected=hall(vWorld,R,.77);
    float fresnel=pow(1.-clamp(dot(eye,N),0.,1.),3.);
    vec3 c=mix(base,reflected,.25+.71*fresnel);
    c+=light*sunLight()*pow(max(dot(R,sunDir),0.),406.)*.85;
    gl_FragColor=vec4(mix(c,vec3(.57,.77,.79)*(.42+.58*light),wave.z),1.);
    ${finish}
  }
`;
function buildSurface(scene,x,z,s,name,geometry,vs,fs,transparent=true){
  const material=new T.ShaderMaterial({
    name,lights:true,fog:true,transparent,depthWrite:!transparent,
    uniforms:{
      ...T.UniformsUtils.clone(T.UniformsLib.fog),
      ...T.UniformsUtils.clone(T.UniformsLib.lights),
      sunDir:{value:SUN},hallMap:{value:hallMap},clock:time,invTime:{value:1/sqrt(s)}
    },
    vertexShader:vs,fragmentShader:fs
  });
  const mesh=new T.Mesh(geometry,material);
  mesh.position.set(x,0,z);mesh.scale.setScalar(s);
  mesh.name=name;mesh.receiveShadow=true;
  scene.add(mesh);
}
function water(scene,x,z,s){
  const p=[],norm=[],uv=[],stream=[],index=[];
  const basin=[],faces=[];
  const initial=[],impulse=[],scatter=[];
  let seed=(359088+Math.round(73*x+119*z))>>>0;
  function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
  for(const [r,,,y] of bowls){
    const j=basin.length/3;
    basin.push(0,y,0);
    for(let i=0;i<72;++i){
      const a=i*TAU/72;
      basin.push(.947*r*sin(a),y,.947*r*cos(a));
      faces.push(j,j+1+i,j+1+((i+1)%72));
    }
  }
  for(let k=0;k<4;k++){
    const [n,start,,,q]=tiers[k];
    const top=k===3;
    for(let i=0;i<n;i++){
      const {r,y,w,reach,endY,vy,vx,flight}=pathOf(k,i,s);
      const a=start+TAU*i/n,u=sin(a),v=cos(a),phase=random()*TAU;
      const sides=top?6:10,N=top?36:27;
      const speed=hypot(vx,vy);
      for(let j=0;j<=N;j++){
        const f=j/N,t=flight*f,rad=r+vx*t;
        const h=y+t*(vy-4.905*t);
        const dy=vy-9.81*t,vel=hypot(vx,dy),up=dy/vel,out=vx/vel;
        // Conservation of volume causes a jet to neck as it accelerates.
        const width=w*min(top?1.47:1.14,sqrt(speed/vel))*.927;
        for(let m=0;m<=sides;m++){
          const angle=m*TAU/sides,c=cos(angle),b=sin(angle);
          const A=p.length/3,B=A+sides+1;
          if(j<N&&m<sides)index.push(A,A+1,B,B,A+1,B+1);
          p.push(rad*u,h,rad*v);
          norm.push(c*v-u*b*up,b*out,-c*u-v*b*up);
          stream.push(f,phase,flight,width);uv.push(f,m/sides);
        }
      }
      // Elongated drops in the core plus a finer outer mist loosened by air.
      for(let j=0;j<43;j++){
        const a=random()*TAU;
        const fine=j>26;
        const drift=(fine?.038+random()*.22:.011+random()*.046);
        const width=w*(.103+random()*.239)*(fine?.61:1.);
        initial.push(r*u,y,r*v,width);
        impulse.push(vx*u,vy,vx*v,flight);
        scatter.push(drift*sin(a),drift*cos(a),(j+random()*.9)/43,(fine?.35:.53)+.17*random());
      }
      for(let j=0;j<39;j++){
        const a=random()*TAU;
        const span=q*(.035+.308*random());
        const life=(.157+.276*random())*sqrt(q);
        initial.push(u*reach,endY+.002,v*reach,q*(.0027+.0096*random()));
        impulse.push(span*sin(a)/life,4.905*life,span*cos(a)/life,life);
        scatter.push(0,0,random(),-1);
      }
    }
  }
  function field(name,data,n,geo,instance=false){
    const Attr=instance?T.InstancedBufferAttribute:T.BufferAttribute;
    geo.setAttribute(name,new Attr(new Float32Array(data),n));
  }
  const pools=new T.BufferGeometry();
  field('position',basin,3,pools);
  pools.setIndex(faces);
  const sheet=new T.BufferGeometry();
  field('position',p,3,sheet);field('normal',norm,3,sheet);
  field('uv',uv,2,sheet);field('stream',stream,4,sheet);
  sheet.setIndex(index);
  const beads=new T.InstancedBufferGeometry();
  field('position',[-1,-1,0,1,-1,0,-1,1,0,1,1,0],3,beads);
  beads.setIndex([0,1,2,2,1,3]);
  field('initial',initial,4,beads,true);field('impulse',impulse,4,beads,true);field('scatter',scatter,4,beads,true);
  beads.instanceCount=initial.length/4;
  // Include all particle trajectories in the CPU frustum test.
  beads.boundingSphere=new T.Sphere(new T.Vector3(0,2.53,0),5.3);
  buildSurface(scene,x,z,s,'Basin water',pools,basinVS,basinFS,false);
  buildSurface(scene,x,z,s,'Fountain jets',sheet,jetVS,jetFS);
  buildSurface(scene,x,z,s,'Fountain spray',beads,beadVS,beadFS);
}

export function fountain(scene,x,z,scale=1){
  sculpture(x,z,scale);
  water(scene,x,z,scale);
  return seconds=>{time.value=seconds};
}
