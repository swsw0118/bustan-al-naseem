import * as T from 'three';
import {irradianceUniforms,irradianceGLSL,irradianceLiteGLSL} from './irradiance.js';
import {sunlight,sunPower} from './sun.js';

// Short-range diffuse component from the lamps in the galleries. Fold the
// paired wings onto the same local coordinates and evaluate just the nearest
// fixture in each row. The cutoff is inside half the inter-lamp spacing.
const lanternLight=`
float poolOfLight(vec3 p,vec3 n,vec3 lamp,float radius,float soft){
 vec3 L=lamp-p;
 float d2=dot(L,L);
 float cutoff=max(0.,1.-d2/(radius*radius));
 float lambert=clamp((dot(n,L)+soft*.33)*inversesqrt(d2+.21*soft),0.,1.);
 return lambert*cutoff*cutoff/(soft+d2);
}
vec3 hallLamps(vec3 p,vec3 n){
 if(abs(p.x)<27.||abs(p.x)>50.||p.y>12.||abs(p.z)>86.)return vec3(0.);
 float intensity=0.;
 n.x*=sign(p.x);n.z*=sign(p.z);
 vec3 wp=abs(p);
 if(wp.x>33.&&p.y<8.38){
   float z=clamp(10.+20.*floor(wp.z/20.),10.,70.);
   intensity+=2.26*poolOfLight(wp,n,vec3(41.,5.65,z),7.86,1.3);
   vec3 twin=vec3(wp.x<41.?38.151:43.849,5.785,40.*floor(wp.z/40.+.5));
   vec3 other=vec3(82.-twin.x,twin.yz);
   intensity+=1.07*(poolOfLight(wp,n,twin,6.78,.81)+poolOfLight(wp,n,other,6.78,.81));
   if(sign(p.x)==sign(p.z)&&wp.x>36.0){
    intensity+=.219*poolOfLight(wp,n,vec3(36.31,2.446,wp.z<55.?52.13:57.87),2.34,.081);
   }
 }
 if(wp.x<37.){
   vec3 lamp=vec3(wp.x<32.735?30.63:34.84,1.59,42.);
   if(wp.z>51.)lamp=wp.x<32.735?vec3(30.412,10.578,60.045):vec3(34.84,10.452,60.);
   intensity+=.389*poolOfLight(wp,n,lamp,2.1,.21);
 }
 return vec3(1.,.505,.173)*intensity;
}
`;
// Preserve the material-specific shaders and the shadowed key. Substitute the
// diffuse input in Three's lighting chunks, where it is still in irradiance units.
export function bounce(scene,small) {
 const unique=new Set();
 irradianceUniforms.giSky.value.set(0xbad8ff).multiplyScalar(1.82);
 irradianceUniforms.giBounce.value.set(sunlight).multiplyScalar(sunPower*1.29);
 scene.traverse(obj=>{
   if(!obj.isMesh)return;
   for(let m of Array.isArray(obj.material)?obj.material:[obj.material]){
     if(!m||unique.has(m)||!(m.isMeshPhongMaterial||m.isMeshLambertMaterial||m.isMeshStandardMaterial))continue;
     unique.add(m);
     const before=m.onBeforeCompile,key=m.customProgramCacheKey();
     m.customProgramCacheKey=()=>key+'|courtyard'+small;
     m.onBeforeCompile=function(s,...args){
       before.call(this,s,...args);
       if(s.fragmentShader.includes('gardenIrradiance('))return;
       Object.assign(s.uniforms,irradianceUniforms);
       // Inverse view rotation also works for the mirrored pool camera.
       s.fragmentShader=(small?irradianceLiteGLSL:irradianceGLSL)+lanternLight+'\n'+s.fragmentShader.replace('#include <lights_fragment_maps>',`
         vec3 probePt=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
         vec3 probeN=inverseTransformDirection(normal,viewMatrix);
         irradiance=gardenIrradiance(probePt,probeN);
         // In the deepest arcade reduce the contrast of sparse probe samples.
         float dark=1.-smoothstep(.094,.47,dot(irradiance,vec3(.24,.68,.08)));
         irradiance*=1.+.184*dark;
         irradiance+=hallLamps(probePt,probeN);
         #include <lights_fragment_maps>
       `);
     }
   }
 })
}
