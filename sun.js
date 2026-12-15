import * as T from 'three';
// Right handed space. The horizon over the sea lies toward -Z.
const az = 59*Math.PI/180;
const el = 33*Math.PI/180;
export const SUN=new T.Vector3(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el)).normalize();
export const sunGLSL='vec3('+SUN.toArray().map(v=>v.toFixed(8)).join(',')+')';
export const sunlight=0xffd396, sunPower=6.34;
export function lightHall(renderer,scene,small) {
 const sun=new T.DirectionalLight(sunlight,sunPower);
 const hemi=new T.HemisphereLight(0xbcdcff,0xb9aa95,.64);
 sun.castShadow=true;
 const size=Math.min(small?3584:8192,renderer.capabilities.maxTextureSize);
 sun.shadow.mapSize.set(size,size);
 // Project the full walkable volume, dome, vault and parapets onto the solar camera.
 const right=new T.Vector3().crossVectors(new T.Vector3(0,1,0),SUN).normalize();
 const up=new T.Vector3().crossVectors(SUN,right);
 const extent=axis=>Math.ceil(62*Math.abs(axis.x)+40*Math.abs(axis.y)+112*Math.abs(axis.z))+1;
 const w=extent(right),h=extent(up),d=extent(SUN);
 sun.target.position.set(0,36,0);
 sun.position.copy(sun.target.position).addScaledVector(SUN,d+4);
 Object.assign(sun.shadow.camera,{left:-w,right:w,bottom:-h,top:h,near:1,far:2*d+8});
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.023;sun.shadow.bias=-.000023;
 scene.add(hemi,sun,sun.target);
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 return sun;
}
