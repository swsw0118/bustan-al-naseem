import * as T from 'three';
import {M} from './core.js';

// Retain Three's PCF, fog and light handling. Evaluate a GGX distribution with
// correlated Smith masking, a dielectric/conductor split and Schlick Fresnel.
// specularShininess in this private lighting chunk is perceptual roughness.
const distribution=T.ShaderChunk.lights_phong_pars_fragment.replace(
 /reflectedLight.directSpecular \+= [^;]+;/,`
 vec3 N=geometryNormal,V=geometryViewDir,H=normalize(V+directLight.direction);
 float nl=dotNL,nv=max(.001,dot(N,V)),nh=max(0.,dot(N,H));
 float rough=clamp(material.specularShininess,.115,.96);
 float a=rough*rough;
 float a2=a*a;
 float b=(nh*a2-nh)*nh+1.;
 float distribution=a2*RECIPROCAL_PI/max(1.e-6,b*b);
 float mask=.5/max(.0001,nl*sqrt(nv*nv*(1.-a2)+a2)+nv*sqrt(nl*nl*(1.-a2)+a2));
 vec3 fresnel=mix(material.specularColor,vec3(1.),pow(1.-clamp(dot(V,H),0.,1.),5.));
 vec3 highlight=irradiance*fresnel*min(52.,distribution*mask);
 // The planar camera sits below the pool. Keep subpixel brass glints
 // from flooding an entire mip when they first cover a reflection texel.
 if(cameraPosition.y<0.){
   float peak=max(highlight.r,max(highlight.g,highlight.b));
   highlight/=1.+.08*max(0.,peak-2.6);
 }
 reflectedLight.directSpecular+=highlight;
`);
const common=`
uniform sampler2D earth,bedMask;
uniform sampler2D mineral,crystal,fineMap;
vec3 relief(vec3 pos,vec3 n,float height) {
 vec3 ax=dFdx(pos),ay=dFdy(pos);
 vec3 tx=cross(ay,n),ty=cross(n,ax);
 float det=dot(ax,tx);
 vec3 dh=(tx*dFdx(height)+ty*dFdy(height))*sign(det);
 return normalize(n-dh/max(.00000005,abs(det)));
}
float noiseSlab(vec2 v){
 vec3 p=fract(v.xyx*vec3(.1031,.103,.0973));
 p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
}
`;
const setup=`
 vec3 wp=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
 vec3 wn=inverseTransformDirection(normal,viewMatrix);
 float eye=length(vViewPosition),nv=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
 vec3 f0=vec3(.036);
 float rough=.47;
`;
const limestone=`
 // Blend projections at the scale of the room, regardless of the proportions of
 // the lathed or extruded mesh. Cross-cut pores do not stretch up the flutes.
 vec3 weight=wn*wn;weight*=weight;weight*=weight;
 weight/=max(.001,dot(weight,vec3(1.)));
 vec3 q=wp*vec3(.612,.536,.612);
 vec3 rock=texture2D(mineral,q.zy).rgb*weight.x
          +texture2D(mineral,q.xz).rgb*weight.y
          +texture2D(mineral,q.xy).rgb*weight.z;
 vec2 vein=vec2(wp.x-wp.z*.732,wp.y+wp.z*.547+wp.x*.12);
 vec3 cloud=texture2D(crystal,vein*.203).rgb;
 float pit=texture2D(fineMap,vein*.675).r-.5;
 float pock=rock.g-.762;
 float marble=cloud.g-.81;
 vec3 pigment=vec3(.897,.9,.92)+clamp(1.22*pock+.76*marble+.19*pit,-.47,.126);
 diffuseColor.rgb*=pigment;
 float ht=(pock*.0027+pit*.00071+marble*.0013);
 normal=relief(-vViewPosition,normal,ht*(1.-smoothstep(5.,22.,eye)));
 rough=clamp(.474-.45*pock-.196*marble+pit*.21,.325,.69);
 f0=vec3(.041);
`;
const gilt=`
 vec2 uvBrush=vec2(wp.x+.823*wp.z,wp.y+.412*wp.z-.21*wp.x);
 float scratch=texture2D(fineMap,uvBrush*vec2(.1,5.8)).r-.5;
 float oxid=texture2D(mineral,uvBrush*.73).b-.565;
 float polish=clamp(.88+.94*oxid+scratch*.9,.5,1.);
 f0=mix(vec3(.72,.365,.103),vec3(.994,.714,.304),polish);
 rough=.42-.182*polish+.095*scratch;
 normal=relief(-vViewPosition,normal,scratch*.00011+oxid*.00027);
 diffuseColor.rgb*=vec3(.23,.233,.25)*(.73+.36*polish);
`;
const glaze=`
 float craze=texture2D(mineral,vec2(wp.x+wp.z*.752,wp.y+wp.z*.316-wp.x*.275)*1.7).g;
 normal=relief(-vViewPosition,normal,craze*.00063);
 float enamel=smoothstep(.04,.27,diffuseColor.r);
 rough=.239+enamel*.114+(craze-.75)*.298;
 f0=mix(vec3(.054),vec3(.061,.052,.042),enamel);
 diffuseColor.rgb*=clamp(.915+(craze-.75)*.8,.57,1.);
`;
const cloth=`
 vec2 cut=readUV*vec2(594.,1490.);
 vec2 filt=1.-smoothstep(vec2(.16),vec2(.68),fwidth(cut));
 vec2 weave=sin(cut*6.28318)*filt;
 float brocade=smoothstep(.062,.317,diffuseColor.r);
 diffuseColor.rgb*=(1.+.076*weave.x+.061*weave.y+.045*weave.x*weave.y)*vec3(1.,1.19,1.26);
 normal=relief(-vViewPosition,normal,.00027*(weave.x+weave.y)+.001*brocade);
 rough=mix(.65,.346,brocade);
 f0=mix(vec3(.03,.038,.054),vec3(.29,.202,.089),brocade);
 diffuseColor.rgb*=1.-.16*brocade;
`;
const paving=`
 vec2 xz=wp.xz;
 vec2 slab=vec2(1.365,1.825);
 vec2 coord=xz/slab+vec2(.495,.52);
 vec2 id=floor(coord),loc=fract(coord);
 vec2 gap=min(loc,1.-loc)*slab;
 vec2 aa=max(vec2(.0006),.61*fwidth(xz));
 vec2 edges=1.-smoothstep(-aa,aa,gap-.0025);
 float line=max(edges.x,edges.y);
 line*=1.-smoothstep(.012,.083,min(aa.x,aa.y));
 float rnd=noiseSlab(id),rnd2=noiseSlab(id+41.);
 mat2 cut=mat2(1.,0.,0.,mix(-1.,1.,step(.51,rnd)));
 vec2 stoneUv=cut*xz*.427+vec2(rnd,rnd2);
 vec3 marble=textureGrad(crystal,stoneUv,cut*dFdx(xz)*.427,cut*dFdy(xz)*.427).rgb;
 vec3 pore=texture2D(mineral,xz*.917).rgb;
 vec2 hair=texture2D(fineMap,xz*vec2(.53,.79)).rg-.5;
 float pigment=clamp((marble.g-.805)*1.89+(pore.g-.744)*.491,-.334,.155);
 diffuseColor.rgb*=mix(vec3(.702,.725,.738),vec3(.876,.837,.761),rnd2)+pigment;
 diffuseColor.rgb*=1.-line*.69;
 // Micro-bevel on each side of the bedding joint, filtered over its pixel footprint.
 vec2 bevel=(1.-smoothstep(vec2(.0021),vec2(.0095)+aa,gap))*sign(loc-.5);
 bevel*=.41*(1.-smoothstep(vec2(.002),vec2(.032),aa));
 float edge=max(abs(bevel.x),abs(bevel.y));
 vec2 tilt=vec2(rnd-.5,rnd2-.5)*.003;
 float poolEdge=min(length(xz)-12.4,length(vec2(xz.x,abs(xz.y)-clamp(abs(xz.y),28.,77.)))-6.65);
 float streak=texture2D(mineral,xz*.213+hair*.039).b;
 float splash=1.-smoothstep(.61,2.32,poolEdge+(streak-.594)*4.+(pore.r-.86)*1.19);
 float damp=clamp(splash*(.562+.473*smoothstep(.448,.71,streak-pigment*.81))+.104*line,0.,1.);
 float grain=clamp(.5+pigment+hair.g*.87+.39*(pore.g-.75),0.,1.);
 rough=clamp(mix(.389+.072*rnd-.097*grain,.154,damp)+line*.36,.129,.75);
 diffuseColor.rgb*=1.-.205*damp-.077*edge;
 normal=normalize(normal+mat3(viewMatrix)*vec3(bevel.x+tilt.x,0.,bevel.y+tilt.y));
 normal=relief(-vViewPosition,normal,(pore.g*.00067+.00018*hair.x+marble.g*.00082)*(1.-.68*damp));
 f0=vec3(mix(.047,.025,damp));
 float span=texture2D(bedMask,xz/vec2(120.,180.)+.5).r;
 vec3 soil=texture2D(earth,xz*.863).rgb;
 float shag=span+(.67*(pore.r-.823)+.433*(streak-.554)+.38*hair.x+.48*(soil.r-.074))*.64;
 float broad=min(.13,.023+.76*(aa.x+aa.y));
 float bed=smoothstep(.5-broad,.5+broad,shag);
 float fringe=smoothstep(.11,.55,shag);
 diffuseColor.rgb=mix(diffuseColor.rgb*(1.-fringe*.32),soil*vec3(.821,1.107,.962),bed);
 vec3 clods=relief(-vViewPosition,normal,.018*soil.g+.004*hair.r);
 normal=normalize(mix(normal,clods,bed));
 f0*=1.-bed*.88;rough=mix(rough,.82,bed);
`;
// Give the Gaussian taps overlapping footprints on the planar capture,
// even on wet stone. This stops one bright texel from repeating as dots.
export const stoneReflectionGLSL=`
vec3 stoneReflection(sampler2D capture,vec2 uv,vec2 sigma){
 vec2 extent=sigma*vec2(textureSize(capture,0));
 float lod=log2(max(2.,max(extent.x,extent.y)*1.46));
 vec2 stepUV=sigma*.84;
 vec3 reflected=vec3(0.);
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
   float weight=(i==0?.5:.25)*(j==0?.5:.25);
   reflected+=textureLod(capture,uv+vec2(float(i),float(j))*stepUV,lod).rgb*weight;
 }
 return reflected;
}
`;
const reflectedFloor=`
 vec2 at=proj.xy/max(.0001,proj.w);
 vec3 n=inverseTransformDirection(normal,viewMatrix);
 vec2 slope=vec2(dot(n,vec3(viewMatrix[0].x,0.,viewMatrix[2].x)),dot(n,vec3(viewMatrix[0].z,0.,viewMatrix[2].z)));
 at+=(hair*.0042+tilt*1.24+slope*.051)*(1.-damp*.762);
 float footprint=mix(.00352,.00067,damp)*(1.13-.47*grain);
 vec3 reflected=stoneReflection(mirror,at,footprint*vec2(1.23,2.38));
 float gloss=pow(1.-nv,2.92);
 float amount=mix(.102+.426*gloss,.214+.652*gloss,damp)*(1.-line*.875);
 amount*=1.-max(bed,.76*fringe);
 outgoingLight=outgoingLight*(1.-amount*.528)+reflected*amount*1.166;
`;
export function dress(scene,small){
 const done=new Set();
 scene.traverse(obj=>{
  if(!obj.isMesh)return;
  const m=obj.material;
  if(done.has(m))return;
  done.add(m);
  const kind=m===M.stone?'stone':(m===M.brass||m===M.gilt)?'brass':m.name==='Damask'?'silk':m.name==='Paving'?'floor':
      [M.azure,M.sunburst,M.frieze,M.trim,M.marble,M.upper].includes(m)?'glaze':null;
  if(!kind)return;
  const prev=m.onBeforeCompile,key=m.customProgramCacheKey();
  m.customProgramCacheKey=()=>key+kind;
  m.onBeforeCompile=function(s,...args){
    prev.call(this,s,...args);
    Object.assign(s.uniforms,{earth:{value:M.soil},bedMask:{value:M.beds},mineral:{value:M.calcite},crystal:{value:M.thassos},fineMap:{value:M.micro}});
    const surface={stone:limestone,brass:gilt,silk:cloth,floor:paving,glaze:glaze}[kind];
    const sheen=kind==='silk'?'outgoingLight+=vec3(.115,.155,.187)*pow(1.-nv,3.)*(.22+irradiance);':
     kind==='brass'?`
       vec3 R=reflect(-normalize(cameraPosition-wp),wn);
       float above=smoothstep(-.38,.74,R.y);
       vec3 colorSky=mix(vec3(.173,.137,.093),vec3(.41,.504,.537),above);
       float arches=smoothstep(-.17,.39,cos(11.*R.x+R.y*2.9)*.54+R.y*1.1);
       vec3 env=irradiance*RECIPROCAL_PI*(.216+colorSky*(.46+1.93*arches));
       outgoingLight+=env*mix(f0,vec3(1.),pow(1.-nv,4.));
     `:kind==='floor'?reflectedFloor:kind==='glaze'?
       'outgoingLight+=irradiance*RECIPROCAL_PI*(.025+.44*pow(1.-nv,3.1));':
       'outgoingLight+=irradiance*RECIPROCAL_PI*(.016+.075*pow(1.-nv,3.7));';
    s.fragmentShader=(kind==='floor'?stoneReflectionGLSL:'')+common+s.fragmentShader.replace('#include <lights_phong_pars_fragment>',distribution)
      .replace('#include <normal_fragment_maps>',setup+surface)
      .replace('#include <lights_phong_fragment>',`
       #include <lights_phong_fragment>
       material.specularColor=f0;
       material.specularShininess=rough;
      `).replace('#include <opaque_fragment>',sheen+'\n#include <opaque_fragment>');
  }
 });
}
