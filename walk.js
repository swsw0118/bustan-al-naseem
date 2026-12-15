import {recorder} from './recorder.js';
import {mouseLook} from './look.js';
import {mainRoute,oliveRoute,galleryRoute} from './route.js';
import {mixer} from './mixer.js';
import {createSound} from './sound.js';
import {canStep,floorHeight} from './navigation.js';
const {abs,max,min,hypot,exp,cos,sin}=Math;
const clamp=(x,l,h)=>max(l,min(x,h));
export function walk(canvas,camera,ripple,fx,setResolution,canopies){
 const el=s=>document.getElementById(s),body=document.body,help=el('guide');
 const coarse=matchMedia('(pointer:coarse)').matches;
 const phone=(coarse||navigator.maxTouchPoints>0)&&(
  navigator.userAgentData?.mobile||/iPhone|iPod|Android.*Mobile/i.test(navigator.userAgent)||
  (coarse&&Math.min(screen.width,screen.height)<=600));
 const touch=coarse||phone;
 body.classList.toggle('touch',touch);body.classList.toggle('phone',phone);
 const hint=el('hint');
 const sound=createSound(canopies),keys=new Set();
 const mix=mixer(sound,activate,()=>soundSet(!audio));
 const quality=el('quality'),framingMode=el('framing'),notice=el('notice'),record=el('record'),info=el('captureInfo');
 if(touch){
  hint.textContent=phone?'Left stick to walk · Right stick to look':'Move at lower left · Swipe to look · Tap for sound';
  el('keys').textContent=(phone?'Use the left stick to walk and the right stick to look.':'Use the lower left corner to walk.')+' Swipe to look around and tap water for ripples.';
  quality.value='1080-60';framingMode.value=innerHeight>innerWidth?'vertical':'wide';
 }
 let audio=false,engaged=false,noticeTimer,sensitivity=1,pid=null;
 let capture,frameRatio=null,wasRecording=false;
 const aspect=()=>frameRatio||innerWidth/innerHeight;
 function label(id,text){el(id).querySelector('span').textContent=text}
 function soundSet(state){
  engaged=true;audio=sound.set(state);mix.syncAudio(audio);
  el('audio').setAttribute('aria-pressed',audio);
  label('audio',audio?'Mute sound':'Enable sound')
 }
 function activate(){
  if(!engaged)soundSet(true);
  hint.classList.add('hide')
 }
 document.addEventListener('visibilitychange',()=>{if(audio)sound.set(!document.hidden)});
 function notify(text,ms=2200){
  notice.textContent=text||'';clearTimeout(noticeTimer);
  if(text&&ms)noticeTimer=setTimeout(()=>notice.textContent='',ms)
 }
 function settings(){
  let [h,fps]=quality.value.split('-').map(Number);
  if(!h)return {w:canvas.width,h:canvas.height,fps};
  const w=h*16/9;
  return framingMode.value==='vertical'?{w:h,h:w,fps}:{w,h,fps}
 }
 function describe(){
  const {w,h,fps}=settings();
  framingMode.disabled=quality.disabled||quality.value==='0-60';
  info.textContent=w+' × '+h+' · '+fps+' fps target. Frame rate depends on your device. No menus or cursor.'
 }
 function warmRecorder(){
  if(capture.busy())return;
  const {fps,w,h}=settings();
  capture.preflight?.(fps,w,h)
 }
 quality.onchange=framingMode.onchange=()=>{describe();warmRecorder()};
 const two=n=>String(n).padStart(2,'0');
 function recordingUI(state,seconds=0,message,url){
  if(state==='unsupported'){el('captureHelp').hidden=true;record.hidden=true;return}
  const rolling=state==='recording',waiting=state==='saving';
  el('elapsed').textContent=two(Math.floor(seconds/60))+':'+two(Math.floor(seconds%60));
  el('taking').hidden=!rolling;
  if(rolling&&message)info.textContent=canvas.width+' × '+canvas.height+' · '+message;
  if(rolling&&wasRecording)return;
  wasRecording=rolling;
  record.disabled=waiting;
  quality.disabled=framingMode.disabled=rolling||waiting;
  record.setAttribute('aria-pressed',String(rolling));
  label('record',rolling?'Stop and save':waiting?'Saving…':'Start recording');
  if(rolling){
   const {w,h,fps}=settings();
   notify('Recording · '+w+' × '+h+' · '+fps+' fps target',1600);
  }else if(waiting){
   info.textContent='Finishing your recording…';notify('Saving video…',0)
  }else{
   sound.release?.();
   frameRatio=null;setResolution?.();
   describe();
   if(state==='error'){
    info.textContent=message||'Unable to save this video.';
    notify(info.textContent,6000)
   }else{
    if(url){
     const link=el('lastTake');
     link.href=url;link.download=message;
     link.textContent='Download last take · '+two(Math.floor(seconds/60))+':'+two(seconds%60);
     link.hidden=false
    }
    notify('Recording ready · Check Downloads',2300)
   }
  }
 }
 capture=recorder(canvas,sound,recordingUI);
 if(capture.supported===false)recordingUI('unsupported');
 function recordVideo(){
  if(record.hidden||record.disabled)return;
  if(capture.busy()){capture.stop();return}
  activate();
  const {w,h,fps}=settings();
  try{
   frameRatio=w/h;
   setResolution?.(w,h);
   capture.toggle({fps});
  }catch{
   recordingUI('error',0,'Unable to start capture. Try a lower quality setting.')
  }
 }
 const look=mouseLook(canvas,{dialog:help,menu:openMenu,turn,activate,notify,hit:(u,v)=>ripple(camera,u*innerWidth,v*innerHeight)});
 el('sensitivity').oninput=e=>sensitivity=+e.target.value/100;

 let x,y,z,yaw,pitch,fov,viewYaw,viewPitch,elapsed=-1,playing=false,pending=false;
 let vx=0,vz=0,stride=0,bob=0,scroll=0,level=0;
 let yawVel=0,pitchVel=0,drive=0;
 let nextStep=1.5*Math.PI,foot=-1;
 function contact(speed,side){
  if(audio&&!document.hidden)sound.step(speed,side)
 }
 let amplitude=1,smoothing=.52;
 el('steps').oninput=e=>amplitude=+e.target.value/100;
 el('smooth').oninput=e=>smoothing=+e.target.value/100;
 function stopMotion(){
  drive=vx=vz=scroll=bob=yawVel=pitchVel=0;stride=.82*Math.PI;nextStep=1.5*Math.PI;foot=-1
 }
 // Critically damped angular response, integrated over the actual frame time.
 function aim(dt){
  if(!smoothing){viewYaw=yaw;viewPitch=pitch;yawVel=pitchVel=0;return}
  const w=10.9/smoothing,fall=exp(-w*dt);
  const a=viewYaw-yaw,b=viewPitch-pitch,U=yawVel+w*a,V=pitchVel+w*b;
  viewYaw=yaw+(a+U*dt)*fall;viewPitch=pitch+(b+V*dt)*fall;
  yawVel=(yawVel-w*U*dt)*fall;pitchVel=(pitchVel-w*V*dt)*fall;
 }
 let route=mainRoute;
 function framing(dt){
  if(route!==mainRoute||aspect()>=.86)return;
  let amount=1-clamp((dt-3.75)/5.8,0,1);
  amount=amount*amount*(3-2*amount);
  x-=1.903*amount;z+=1.64*amount;yaw+=.176*amount;pitch-=.058*amount
 }
 function start(){
  [x,y,z,yaw,pitch,fov]=route.trace(0);level=0;
  framing(0);
  viewYaw=yaw;viewPitch=pitch;stopMotion();elapsed=-1;
 }
 start();
 function tour(state){
  playing=state;body.classList.toggle('touring',playing);
  el('tour').setAttribute('aria-pressed',String(playing));
  label('tour',playing?'Pause walk':elapsed>=0?'Resume walk':'Guided walk');
 }
 function manual(){
  if(elapsed>=0)level=floorHeight(x,z,y-1.68);
  if(playing||elapsed>=0){elapsed=-1;tour(false)}
 }
 function release(){
  keys.clear();pid=null;movement.clear();cameraStick.clear();stopMotion()
 }
 function reset(play=false,next=mainRoute){
  if(pending)return;
  release();
  const nums=next.trace(0);
  const apply=()=>{route=next;start();if(play){elapsed=0;tour(true)}else tour(false);pending=false};
  if((hypot(x-nums[0],z-nums[2])<.18&&abs(yaw-nums[3])<.10&&abs(pitch-nums[4])<.12)||(aspect()<.86&&hypot(x-nums[0]+1.903,z-nums[2]-1.64)<.12&&abs(yaw-nums[3]-.176)<.08&&abs(pitch-nums[4]+.058)<.09)){apply();return}
  pending=true;el('curtain').classList.add('show');
  setTimeout(()=>{apply();requestAnimationFrame(()=>requestAnimationFrame(()=>el('curtain').classList.remove('show')))},254)
 }
 function toggleTour(){
  activate();
  if(playing)tour(false);else if(elapsed>=0)tour(true);else reset(true)
 }
 let menuOpened=-Infinity;
 function openMenu(){
  if(help.open||!body.classList.contains('entered'))return;
  release();hint.classList.add('hide');
  menuOpened=performance.now();
  mix.show(false);help.showModal();help.scrollTop=0;look.exit();
  if(!capture.busy())describe()
 }
 function resume(lock=true){
  if(!help.open)return;
  help.close();
  if(!touch&&lock&&!playing){
   activate();look.enter()
  }
 }
 help.addEventListener('cancel',e=>{
  e.preventDefault();
  if(performance.now()-menuOpened>140)resume()
 });
 help.addEventListener('click',e=>{
  if(e.target!==help||!e.detail)return;
  const b=help.getBoundingClientRect();
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)resume()
 });
 for(const id of ['close','resume'])el(id).onclick=()=>resume();
 el('help').onclick=openMenu;
 el('audio').onclick=()=>soundSet(!audio);
 el('reset').onclick=()=>{if(help.open)manual();resume();reset()};
 el('tour').onclick=()=>{resume(false);toggleTour()};
 el('record').onclick=()=>{
  if(!capture.busy())resume();
  recordVideo()
 };
 function fullscreen(){
  try{
   const result=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.();
   result?.catch(()=>notify('Full screen is unavailable'))
  }catch{notify('Full screen is unavailable')}
 }
 el('full').onclick=fullscreen;
 if(!document.fullscreenEnabled)el('full').hidden=true;
 document.addEventListener('fullscreenchange',()=>{
  const full=!!document.fullscreenElement;
  label('full',full?'Windowed':'Full screen');
  el('full').setAttribute('aria-pressed',String(full))
 });

 const views=[
  null,[0,16.53,0,.632,0],[-37.44,5.112,-1.45,.187,8.93],[-4.171,56,-.26,.261,.231],[8.54,-104.32,.146,.052,3.65],[33.129,39.391,Math.PI,.353,0],[-22.9,46.25,-1.157,.116,0],[-7.58,42.446,-1.087,.062,0],
  [40.864,8.14,-2.825,.146,0],[41.33,64.72,-1.596,-.195,8.93],[41.3,-66.97,-1.57,-.035,8.93],[7.25,-16.32,1.475,.853,0]
 ];
 el('glow').oninput=e=>fx.setBloom(Number(e.target.value)/100);
 el('places').onchange=e=>{
  if(['nave','olive','gallery'].includes(e.target.value)){
    const next=e.target.value==='gallery'?galleryRoute:e.target.value==='olive'?oliveRoute:mainRoute;
    e.target.value='';resume(false);activate();reset(true,next);return;
  }
  const p=views[Number(e.target.value)];e.target.value='';if(!p||pending)return;
  release();manual();resume();pending=true;el('curtain').classList.add('show');
  setTimeout(()=>{
   [x,z,yaw,pitch,level]=p;viewYaw=yaw;viewPitch=pitch;
   y=level+1.68;fov=78;stopMotion();pending=false;
   requestAnimationFrame(()=>requestAnimationFrame(()=>el('curtain').classList.remove('show')))
  },260)
 };
 function onKey(e){
  if(e.altKey||e.metaKey||e.ctrlKey)return;
  const key=e.code;
  if(key==='Escape'){
   if(!help.open){e.preventDefault();if(!e.repeat)openMenu()}
   return
  }
  if(key==='KeyH'){
   e.preventDefault();
   if(!e.repeat){if(help.open)resume();else openMenu()}
   return
  }
  if(help.open){
   if(key==='KeyM'&&!e.repeat){e.preventDefault();soundSet(!audio)}
   if(key==='KeyV'&&!e.repeat){e.preventDefault();record.click()}
   return
  }
  if(!body.classList.contains('entered'))return;
  if((key==='KeyG'||key==='KeyJ')&&!e.repeat){
    const next=key==='KeyG'?oliveRoute:galleryRoute;
    e.preventDefault();activate();
    if(route===next&&elapsed>=0)tour(!playing);else reset(true,next);
    return
  }
  if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight','ShiftRight','ShiftLeft'].includes(key)){
   e.preventDefault();keys.add(key);if(!key.startsWith('Shift')){activate();manual()}
  }else if(!e.repeat){
   const btn={KeyV:'record',KeyM:'audio',KeyR:'reset',KeyT:'tour',KeyF:'full'}[key];
   if(btn){e.preventDefault();hint.classList.add('hide');el(btn).click()}
  }
 }
 window.addEventListener('keydown',onKey);
 window.addEventListener('keyup',e=>keys.delete(e.code));
 window.addEventListener('blur',release);
 function turn(a,b,swipe){
  if(pending||help.open)return;
  manual();
  const k=sensitivity*(swipe?1.49*clamp(2.25/innerHeight,.00185,.0056):.0021);
  yaw-=a*k;pitch=clamp(pitch-b*k,-1.44,1.539)
 }
 let mx,my,moved=0;
 canvas.onpointerdown=e=>{
  if(e.pointerType==='mouse'||pid!==null||e.button!==0||help.open)return;
  e.preventDefault();activate();pid=e.pointerId;
  canvas.setPointerCapture(pid);mx=e.clientX;my=e.clientY;moved=0;
 };
 canvas.onpointermove=e=>{
  if(e.pointerId!==pid)return;
  const a=e.clientX-mx,b=e.clientY-my;
  moved+=abs(a)+abs(b);
  if(moved>3)turn(a,b,true);
  mx=e.clientX;my=e.clientY
 };
 canvas.onpointerup=e=>{
  if(pid===e.pointerId){
   pid=null;
   if(moved<6){
    const w=min(innerWidth,innerHeight*aspect()),h=w/aspect();
    let u=(e.clientX-innerWidth/2)/w+.5,v=(e.clientY-innerHeight/2)/h+.5;
    if(u>=0&&u<=1&&v>=0&&v<=1)ripple(camera,u*innerWidth,v*innerHeight)
   }
  }
 };
 canvas.onlostpointercapture=e=>{if(pid===e.pointerId)pid=null};
 canvas.addEventListener('wheel',e=>{e.preventDefault();if(!help.open){manual();scroll=clamp(scroll-e.deltaY*.019,-3,3)}},{passive:false});
 // A finger owns only the control it pressed, even after crossing the screen.
 function joystick(id,curve){
  const pad=el(id),thumb=pad.querySelector('b'),axis={x:0,y:0};
  let finger=null,cx,cy,radius;
  function move(e){
   if(finger!==e.pointerId)return;
   const x=e.clientX-cx,y=e.clientY-cy,len=hypot(x,y);
   const travel=min(1,len/radius),scale=travel/max(1,len);
   const response=Math.pow(max(0,(travel-.115)/.885),curve)/max(1,len);
   axis.x=x*response;axis.y=y*response;
   thumb.style.transform='translate('+x*scale*radius+'px,'+y*scale*radius+'px)'
  }
  function clear(e){
   if(finger===null||(e&&finger!==e.pointerId))return;
   const old=finger;finger=null;
   axis.x=axis.y=0;
   pad.classList.remove('moving');thumb.style.transform='';
   if(pad.hasPointerCapture(old))pad.releasePointerCapture(old)
  }
  pad.onpointerdown=e=>{
   if(finger!==null||pending||help.open||e.button!==0||!body.classList.contains('entered'))return;
   e.preventDefault();
   finger=e.pointerId;pad.setPointerCapture(finger);
   const b=pad.getBoundingClientRect();
   cx=b.left+b.width/2;cy=b.top+b.height/2;radius=b.width*.29;
   pad.classList.add('moving');activate();manual();move(e)
  };
  pad.onpointermove=move;
  pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=clear;
  pad.oncontextmenu=e=>e.preventDefault();
  return {axis,clear}
 }
 const movement=joystick('move',1.1),cameraStick=joystick('aim',1.6);
 if(touch){
  window.addEventListener('resize',()=>{movement.clear();cameraStick.clear()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)release()})
 }
 const down=k=>keys.has(k)?1:0;
 function update(dt,t){
  if(help.open||pending)dt=0;
  if(playing){
   let prev=elapsed;elapsed+=dt;
   route.tourSteps(prev,elapsed,contact);
   [x,y,z,yaw,pitch,fov]=route.trace(elapsed,amplitude);framing(elapsed);
   viewYaw=yaw;viewPitch=pitch;
   const ripAt=route===oliveRoute?13.77:10.4;
   if(route!==galleryRoute&&prev<ripAt&&elapsed>=ripAt)ripple(camera,.619*innerWidth,.785*innerHeight);
   if(elapsed>=route.end){manual()}
  }else if(elapsed<0){
   const lateral=movement.axis.x+down('KeyD')-down('KeyA'),forward=-movement.axis.y+down('KeyW')-down('KeyS')+down('ArrowUp')-down('ArrowDown');
   const pace=(down('ShiftLeft')||down('ShiftRight')?6.84:2.62)/max(1,hypot(lateral,forward)),speed=forward*pace+scroll;
   scroll*=exp(-4*dt);
   yaw+=(down('ArrowLeft')-down('ArrowRight'))*dt*1.44;
   if(cameraStick.axis.x||cameraStick.axis.y){
    yaw-=cameraStick.axis.x*dt*1.95*sensitivity;
    pitch=clamp(pitch-cameraStick.axis.y*dt*1.32*sensitivity,-1.44,1.539)
   }
   aim(dt);
   let u=1-exp(-(13-6*smoothing)*dt);
   vx+=(cos(viewYaw)*lateral*pace-sin(viewYaw)*speed-vx)*u;
   vz+=(-sin(viewYaw)*lateral*pace-cos(viewYaw)*speed-vz)*u;
   let oldX=x,oldZ=z,n=max(1,Math.ceil(dt*hypot(vx,vz)/.057));
   for(let i=0;i<n;i++){
    if(canStep(x+vx*dt/n,z,level))x+=vx*dt/n;
    if(canStep(x,z+vz*dt/n,level))z+=vz*dt/n;
    level=floorHeight(x,z,level);
   }
   const dist=hypot(x-oldX,z-oldZ),v=dt>0?dist/dt:0;
   const sprint=clamp((v-2.62)/4.22,0,1);
   // Keep a natural cadence as the stride gets longer at running speed.
   drive+=(sprint-drive)*(1-exp(-dt*6.4));
   stride+=dist*(4.68-1.93*sprint);
   // A sole reaches the marble at the lowest point of each step.
   // Actual distance, not held keys, drives contacts, including on stairs.
   if(dt>0&&stride>=nextStep){
    if(v>.245)contact(v,foot);
    foot=-foot;nextStep+=Math.PI*2;
   }
   if(dt>0&&v<.083&&bob<.002){
    stride=.82*Math.PI;nextStep=1.5*Math.PI
   }
   bob+=(min(1,v/2.08)*(.039+.019*sprint)-bob)*(1-exp(-dt*9.1));
   y+=(level+1.68-y)*(1-exp(-dt*12.4));
   fov+=(78+drive*2.14-fov)*(1-exp(-dt*3.65))
  }
  let ratio=aspect();
  let amount=bob*amplitude,side=amount*.64*sin(.5*stride);
  let lift=amount*(sin(stride)+.105*sin(2*stride+.4));
  let tilt=amount*.055*cos(stride-.25);
  camera.position.set(x+side*cos(viewYaw),y+lift,z-side*sin(viewYaw));
  camera.rotation.set(viewPitch+tilt,viewYaw+side*.079,side*.127,'YXZ');
  camera.fov=clamp(fov+max(0,1.47-ratio)*15-max(0,ratio-1.92)*14,55,95);
  camera.aspect=ratio;camera.updateProjectionMatrix();sound.update(x,z,t,viewYaw,camera.position.y)
 }
 update.locked=()=>frameRatio!==null;
 update.frame=now=>{if(frameRatio!==null)capture.frame?.(now)};
 update.ready=()=>{describe();setTimeout(warmRecorder,1500);setTimeout(()=>hint.classList.add('hide'),5300)};
 return update
}
