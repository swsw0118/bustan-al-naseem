import {finish} from './finish.js';
import {dress} from './surfaces.js';
import {bounce} from './bounce.js';
import {lightHall} from './sun.js';
import * as T from 'three';
import {textures,time,flush,withSeed} from './core.js';
import {ornaments} from './ceramic.js';
import {floral,nursery} from './flora.js';
import {vault} from './vault.js';
import {glaze,loggias} from './loggias.js';
import {mezzanine} from './mezzanine.js';
import {galleries} from './gallery.js';
import {makePool} from './pool.js';
import {makeHorizon} from './horizon.js';
import {planting} from './grove.js';
import {banners} from './banners.js';
import {petals} from './petals.js';
import {atmosphere} from './atmosphere.js';
import {effects} from './bloom.js';
export async function createWorld(renderer,small){
 const scene=new T.Scene();scene.background=new T.Color(0x9acbec);scene.fog=new T.FogExp2(0xb4c7cf,.0036);
 const camera=new T.PerspectiveCamera(77,innerWidth/innerHeight,.08,600);
 camera.layers.enable(1);
 const horizon=makeHorizon(scene);
 const sun=lightHall(renderer,scene,small);
 await Promise.all([textures(),nursery(),glaze(),document.fonts.load('40px Ruqaa'),document.fonts.load('40px Amiri')]);
 ornaments();vault(scene);galleries(scene);
 const ripple=makePool(scene,small);flush(scene);
 banners();const trees=planting(scene);
 withSeed(88290,()=>mezzanine(scene));
 withSeed(17191,loggias);
 floral(scene);flush(scene);
 const drift=petals(scene),sky=atmosphere(scene,sun,small);
 dress(scene,small);finish(scene,small);bounce(scene,small);
 // Warm all HDR programs before the first draw rather than forcing each
 // material to stall the GPU on compilation as the first frame is drawn.
 const initial=new T.WebGLRenderTarget(1,1,{type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType});
 renderer.setRenderTarget(initial);renderer.compile(scene,camera);renderer.setRenderTarget(null);initial.dispose();
 const fx=effects(renderer,camera,scene,small);
 function draw(t){
  time.value=t;sky(renderer.domElement.height);drift(t);trees.update(t);horizon(t);fx.draw()
 }
 return {scene,camera,ripple,fx,draw,canopies:trees.canopies}
}
