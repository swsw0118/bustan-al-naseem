import samples from './canopy.pcm'

// Seven three-second mono takes. The first two are a summer breeze.
// The others are individual movements of foliage, softened and de-clicked.
const rate=16000, length=3*rate
function decode(ctx){
  const pcm=atob(samples),clips=[]
  for(let p=0;p<pcm.length;p+=length*2){
    const b=ctx.createBuffer(1,length,rate),d=b.getChannelData(0)
    for(let i=0,j=p;i<length;i++,j+=2){
      const val=pcm.charCodeAt(j)|(pcm.charCodeAt(j+1)<<8)
      d[i]=((val<<16)>>16)/32768
    }
    clips.push(b)
  }
  return clips
}
const between=(a,b)=>a+(b-a)*Math.random()

// Trigger one small group of branches per gust. Track their world positions
// through a turn so a tree stays on the correct side of the listener.
export function leafSounds(ctx,trees,source,bus){
  const active=new Set()
  let clips,next=0,previous,detail=-1,side=Math.floor(Math.random()*2)
  function sway(tree,index,start,level,seconds){
    // The envelope is independent of changes in direction and distance.
    const envelope=ctx.createGain()
    envelope.connect(bus)
    const v=source(clips[index],false,0,0,envelope)
    const speed=index<2?between(.81,.98):between(.68,.87)
    const span=Math.min(seconds*speed,3),duration=span/speed
    const offset=between(0,3-span)
    v.input.playbackRate.value=speed
    const peak=between(.32,.52),curve=new Float32Array(64)
    for(let i=0;i<curve.length;i++){
      const u=i/(curve.length-1)
      const rise=u<peak?u/peak:(1-u)/(1-peak)
      curve[i]=level*Math.sin(rise*Math.PI/2)**2
    }
    envelope.gain.setValueCurveAtTime(curve,start,duration)
    v.tree=tree
    active.add(v)
    v.input.onended=()=>{
      active.delete(v)
      v.stereo.disconnect();envelope.disconnect()
    }
    v.input.start(start,offset)
    v.input.stop(start+duration)
  }
  function choose(x,y,z,t){
    let best=-1,chosen
    for(const tree of trees){
      const dx=tree.x-x,dz=tree.z-z,dy=tree.y-y
      const d=dx*dx+dz*dz+dy*dy
      // Favour nearby boughs moving with the foliage shader's two wind waves.
      const speed=Math.abs(1.57*Math.cos(.72*tree.x+.36*tree.y+.38*tree.z-t*1.57)
        +1.01*Math.cos(.44*tree.x-.38*tree.y-1.1*tree.z-t*1.91))
      const score=(tree===previous ? .54 : 1)*between(.62,1.3)*(.84+.21*speed)/(80+d)
      if(score>best){best=score;chosen=tree}
    }
    previous=chosen
    return chosen||{x:x+4,y:y+4,z:z-4}
  }
  return (x,y,z,yaw,time,enabled)=>{
    const now=ctx.currentTime
    if(!enabled&&!active.size)next=now
    if(enabled&&now>=next){
      clips??=decode(ctx)
      const tree=choose(x,y,z,time+1.2)
      const start=now+.025,span=between(2.55,3.6)
      const level=between(.166,.226)
      side=1-side
      sway(tree,side,start,level,span)
      if(Math.random()<.86){
        const count=clips.length-2
        detail=(detail+1+Math.floor(Math.random()*(count-1)))%count
        sway({x:tree.x+between(-3,3),y:tree.y,z:tree.z+between(-3,3)},detail+2,
          start+between(.36,1.62),level*between(.38,.63),between(1.46,2.42))
      }
      next=start+span+between(-.65,1.8)
    }
    const c=Math.cos(yaw),s=Math.sin(yaw)
    for(const v of active){
      const dx=v.tree.x-x,dz=v.tree.z-z,dy=v.tree.y-y
      const d2=dx*dx+dy*dy+dz*dz
      const pan=.78*(dx*c-dz*s)/Math.sqrt(d2+8)
      v.pan?.setTargetAtTime(pan,now,.115)
      v.level.setTargetAtTime(.24+.85/(1+d2*.009),now,.18)
    }
  }
}
