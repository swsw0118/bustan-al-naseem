import * as T from 'three';
import {M} from './core.js';
import {sunGLSL} from './sun.js';
import {stoneReflectionGLSL} from './surfaces.js';

// Keep the contact line of a nearby object sharp. Broaden the filter as the
// average occluder recedes (the far steelwork is more than 50 metres up).
const soft=T.ShaderChunk.shadowmap_pars_fragment;
const marker='#elif defined( SHADOWMAP_TYPE_VSM )';
const idx=soft.indexOf(marker,soft.indexOf('float getShadow('));
const penumbra=soft.slice(0,idx)+`
 if(shadow>.001 && shadow<.999 || shadowCoord.z<.864){
  float blocker=0.,hits=0.;
  vec2 at=shadowCoord.xy;
  vec2 axis=vec2(.89,.46);
  for(int i=0;i<7;i++){
   vec2 d=axis*sqrt(float(i))*.937*texelSize;
   float dist=shadowCoord.z-unpackRGBAToDepth(texture2D(shadowMap,at+d));
   float activePixel=smoothstep(.001,.004,dist);
   blocker+=max(.0,dist)*activePixel;
   hits+=activePixel;
   axis=mat2(-.737369,.67549,-.67549,-.737369)*axis;
  }
  if(hits>.15&&hits<6.99){
   float separation=blocker/max(.25,hits);
   float radius=clamp(separation*22.,.71,3.32);
   float filtered=0.;
   vec2 rot=vec2(.3827,.9239);
   for(int i=0;i<20;i++){
    float q=(float(i)+.5)/20.;
    vec2 samplePos=at+rot*texelSize*radius*sqrt(q);
    filtered+=texture2DCompare(shadowMap,samplePos,shadowCoord.z-.000039*q);
    rot=mat2(-.737369,.67549,-.67549,-.737369)*rot;
   }
   shadow=mix(shadow,filtered*.05,.72*smoothstep(.034,.163,separation));
  }
 }
 `+soft.slice(idx);

// The raised galleries and terraces have no coplanar water capture. Sample the
// local light field instead of projecting a displaced image along their floors.
const upperStone=`
 vec2 coord=wp.xz/vec2(1.46,1.94)+.48;
 vec2 uvTile=fract(coord);
 float block=noiseSlab(floor(coord));
 vec2 edge=min(uvTile,1.-uvTile);
 vec2 filterUV=max(vec2(.00045),fwidth(coord)*.48);
 vec2 joint=1.-smoothstep(.0018-filterUV,.0018+filterUV,edge);
 float line=max(joint.x,joint.y)*(1.-smoothstep(.009,.04,length(filterUV)));
 vec2 at=wp.xz*.471+block*.61;
 vec3 stone=textureGrad(crystal,at,dFdx(wp.xz)*.471,dFdy(wp.xz)*.471).rgb;
 vec3 pits=texture2D(mineral,wp.xz*1.14).rgb;
 float tone=.966+.074*(block-.5)+clamp((stone.g-.823)*2.03+(pits.g-.77)*.62,-.45,.093);
 diffuseColor.rgb*=vec3(.91,.92,.94)*tone*(1.-.55*line);
 normal=relief(-vViewPosition,normal,.00197*stone.g+.0012*pits.g-.0018*line);
 f0=vec3(.034);
 rough=.324+line*.41+block*.052;
`;
function glass(shader){
 shader.uniforms.silica={value:M.calcite};
 shader.vertexShader='varying vec3 vaultPoint,vaultN;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vaultPoint=position;vaultN=normal;
 `);
 shader.fragmentShader='varying vec3 vaultPoint,vaultN; uniform sampler2D silica;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 eyeDir=normalize(vaultPoint-cameraPosition);
    float cosine=abs(dot(eyeDir,normalize(vaultN)));
    vec2 uvGlass=vec2(vaultPoint.x+vaultPoint.y*.41,vaultPoint.z+.54*vaultPoint.y);
    float coat=texture2D(silica,uvGlass*.126).g;
    float sunSpread=pow(max(.0,dot(eyeDir,${sunGLSL})),22.);
    float dust=max(0.,.84-coat);
    outgoingLight=mix(outgoingLight*vec3(.723,.824,.918),vec3(2.48,1.91,1.17),sunSpread*.456);
    diffuseColor.a=clamp(diffuseColor.a*(.572+1.31*pow(1.-cosine,2.))+.056*sunSpread+dust*.358,.03,.445);
    #include <opaque_fragment>
 `);
}
export function finish(scene,small){
 const water=scene.children.find(o=>o.isReflector),seen=new Set();
 scene.traverse(obj=>{
  if(!obj.isMesh)return;
  const mat=obj.material;
  if(mat===M.sunburst)obj.layers.set(1);
  if(seen.has(mat))return;
  seen.add(mat);
  if(mat===M.glass||mat.name==='Roof glass'){mat.onBeforeCompile=glass;return}
  if(mat!==M.sunburst&&mat!==M.stone&&mat.name!=='Paving'&&mat!==M.upper)return;
  let hook=mat.onBeforeCompile,key=mat.customProgramCacheKey();
  mat.customProgramCacheKey=()=>key+'|finish'+mat.name;
  mat.onBeforeCompile=function(s,...a){
    hook.call(this,s,...a);
    if(!small&&idx>0)s.fragmentShader=s.fragmentShader.replace('#include <shadowmap_pars_fragment>',penumbra);
    if(mat===M.upper)s.fragmentShader=s.fragmentShader.replace(/float craze=[\s\S]*?\.57,1\.\);/,upperStone);
    if(mat===M.sunburst){
      s.uniforms.mirror=water.material.uniforms.tDiffuse;
      s.uniforms.reflectionMatrix=water.material.uniforms.textureMatrix;
      s.fragmentShader=stoneReflectionGLSL+'uniform mat4 reflectionMatrix; uniform sampler2D mirror;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        if(wp.y<.04){
          vec4 plane=reflectionMatrix*vec4(wp.x,-wp.z,-.086-wp.y,1.);
          vec2 ref=plane.xy/plane.w;
          float incidence=1.-nv;
          vec3 reflected=stoneReflection(mirror,ref,vec2(.00162,.00238));
          outgoingLight+=reflected*(.048+.211*incidence*incidence);
        }
        #include <opaque_fragment>
      `);
    }
  }
 })
}
