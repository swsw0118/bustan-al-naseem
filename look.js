// Escape may be consumed by the browser while it releases pointer lock.
// Observe the lock itself as well as keyboard events. The dialog is the only
// owner of the mouse outside gameplay, including when full screen is active.
export function mouseLook(canvas,{dialog,menu,turn,activate,hit,notify}){
 let captured=false,request=0,fallback=false,lookAfter=0;
 const locked=()=>document.pointerLockElement===canvas;
 const failure=token=>{
  if(!request||token!==request||locked())return;
  request=0;
  if(dialog.open)return;
  fallback=true;
  notify('Mouse unlocked · Click the scene to try again',2500);
 };
 let serial=0;
 function enter(){
  if(request||dialog.open||locked())return;
  const token=request=++serial;
  fallback=false;
  if(!canvas.requestPointerLock){failure(token);return}
  try{
   const permission=canvas.requestPointerLock();
   permission?.catch(()=>failure(token));
  }catch{failure(token)}
 }
 function exit(){
  fallback=false;request=0;
  if(locked())document.exitPointerLock();
 }
 document.addEventListener('pointerlockerror',()=>failure(request));
 document.addEventListener('pointerlockchange',()=>{
  request=0;
  if(locked()){
   if(dialog.open){exit();return}
   captured=true;fallback=false;lookAfter=performance.now()+40;
  }else if(captured){
   captured=false;fallback=false;
   if(!dialog.open)menu()
  }
 });
 document.addEventListener('mousemove',e=>{
  if(dialog.open||(!locked()&&!fallback)||performance.now()<lookAfter)return;
  if((e.movementX||e.movementY)&&Number.isFinite(e.movementX+e.movementY))
   turn(e.movementX,e.movementY,false)
 });
 // Mouse buttons remain free after entry. Aim at water with screen centre.
 canvas.addEventListener('mousedown',e=>{
  if(dialog.open||e.button!==0||e.sourceCapabilities?.firesTouchEvents)return;
  activate();
  if(locked()){hit(.5,.5);return}
  if(fallback)hit(e.clientX/innerWidth,e.clientY/innerHeight);
  enter()
 });
 return {enter,exit,locked}
}
