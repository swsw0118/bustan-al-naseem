import * as T from 'three';
import {walk} from './walk.js';
import {createWorld} from './world.js';
async function init(){
 const canvas=document.getElementById('view'),small=innerWidth<800;
 const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});
 renderer.setPixelRatio(1);renderer.setSize(innerWidth,innerHeight,false);
 const {camera,ripple,fx,draw,canopies}=await createWorld(renderer,small);
 const update=walk(canvas,camera,ripple,fx,setResolution,canopies);
 let previous=performance.now(),ts=7.3,ready=false,quality=1,frames=0,check=previous,poor=0;
 function setResolution(w,h){
  if(!w){size();return}
  if(w>renderer.capabilities.maxTextureSize||h>renderer.capabilities.maxTextureSize)throw Error('Frame too large');
  renderer.setSize(w,h,false);fx.resize();
  if(canvas.width!==w||canvas.height!==h)throw Error('Frame size unavailable');
 }
 function size(){
  if(update.locked())return;
  const area=innerWidth*innerHeight;
  const ratio=Math.min(Math.max(1,window.devicePixelRatio),small?2:1.6,Math.sqrt((small?1330000:3510000)/area));
  const scale=Math.max(.4,ratio*quality);
  // Even dimensions work with hardware H.264 encoders at any window size.
  renderer.setSize(2*Math.max(1,Math.round(innerWidth*scale/2)),2*Math.max(1,Math.round(innerHeight*scale/2)),false);fx.resize()
 }
 size();
 window.addEventListener('resize',size);
 document.addEventListener('visibilitychange',()=>{previous=check=performance.now();frames=0});
 function loop(now){
  // Leave GPU time for 4K encoding on high-refresh displays. Draw at up
  // to roughly twice the capture rate. The next frame uses the full dt.
  if(update.locked()&&canvas.width*canvas.height>=7600000&&now-previous<7.6){
   requestAnimationFrame(loop);return
  }
  const dt=ready?Math.min(.087,Math.max(0,(now-previous)/1000)):0;
  previous=now;ts+=dt;
  update(dt,ts);draw(ts);update.frame(now);
  if(!ready){
   ready=true;check=now;
   requestAnimationFrame(()=>{
    document.body.classList.add('entered');update.ready();
    const info=document.getElementById('loading');
    info.style.opacity=0;setTimeout(()=>info.remove(),800)
   })
  }
  frames++;
  if(now-check>2400&&!document.hidden){
   let fps=frames*1000/(now-check);frames=0;check=now;
   poor=fps<29?poor+1:0;
   if(!update.locked()&&poor>=2&&quality>.66){quality*=.816;size();poor=0}
  }
  requestAnimationFrame(loop)
 }
 requestAnimationFrame(loop)
}
init().catch(e=>{
 console.error(e);
 document.getElementById('error').textContent='This garden needs WebGL 2. Try a browser with hardware acceleration enabled, or watch the Grand Conservatory video.';
 document.querySelector('.bar').style.display='none'
});
