import {fountainSites} from './fountain-impact.js';
import {leafSounds} from './leaves.js';
import stone from './stone.pcm';
// The garden's soundscape. No media requests or microphone permissions.
const TAU = Math.PI * 2
const rand = (lo, hi) => lo + Math.random() * (hi - lo)
const pick = values => values[Math.floor(Math.random() * values.length)]
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi,n))
const RATE = 24000

function scaleSamples(samples, factor) {
  for (let i = 0; i < samples.length; i++) samples[i] *= factor
}

// Each side of each sound runs on a different length, to obscure repeats.
// The loops themselves are stationary textures. Gusts are added at run time.
function makeBed(ctx, kind, seconds) {
  const b = ctx.createBuffer(1, Math.floor(seconds*RATE), RATE)
  const d = b.getChannelData(0)
  let lows=0, body=0, mid=0, high=0, top=0
  for (let i=0; i<d.length; i++) {
    const w = Math.random()*2-1
    top += .82*(w-top)
    high += .54*(top-high)
    mid += .21*(high-mid)
    body += .083*(mid-body)
    lows += .022*(body-lows)
    if (kind==='wind') {
      d[i] = body-lows + .32*(mid-body) + .045*(high-mid)
    } else {
      d[i] = (.31*body+.42*mid+.20*high+.045*top-.975*lows)
    }
  }
  if (kind==='water') {
    // The pitch of a small entrained air bubble rises as it collapses.
    // Many quiet short transients together make the sound of a small spring.
    const wave=new Float32Array(8192)
    for (let i=0;i<wave.length;i++) wave[i]=Math.sin(TAU*i/wave.length)
    for (let j=0; j<seconds*180; j++) {
      const at = Math.floor(Math.random()*d.length)
      const hz = 325 * Math.pow(11, Math.random())
      const length = Math.floor(rand(670,2170)*Math.sqrt(680/hz))
      const delta = wave.length*hz/RATE
      const rise = rand(.11,.54)
      const amplitude = (.037+.29*Math.pow(Math.random(),4))*Math.min(1,1520/hz)
      let phase = 0
      for (let k=0; k<length; k++) {
        const p=k/length
        phase += delta*(1+p*rise)
        const j=at+k, fade=1-p, f2=fade*fade
        d[j<d.length?j:j-d.length] += amplitude*wave[phase & 8191]*Math.min(1,k/18)*fade*f2*f2
      }
    }
  }
  let energy=0
  for (let i=0; i<d.length; i++) {
    d[i] *= Math.min(1,i/570,(d.length-1-i)/570)
    energy += d[i]*d[i]
  }
  scaleSamples(d, .1/Math.sqrt(energy/d.length))
  return b
}

// A short open-air acoustic. Scattered early returns from stone and trees
// are followed by a much softer, rapidly darkening tail.
function courtyard(ctx) {
  const rate = ctx.sampleRate
  const b = ctx.createBuffer(2, Math.ceil(rate*.86),rate)
  for(let ch=0; ch<2; ch++){
    const d = b.getChannelData(ch)
    let a=0, power=0
    for(let i=0; i<d.length; i++){
      const sec = i/rate
      a += (.56-.47*sec)*(Math.random()*2-1-a)
      const v = a*Math.exp(-sec*8.8)*clamp((sec-.022)/.055,0,1)
      power += v*v
      d[i] = v
    }
    scaleSamples(d,.76/Math.sqrt(power))
    for(const delay of [.017,.031,.051,.077,.12,.151]){
      d[Math.floor(rate*(delay+rand(-.004,.004)))] += pick([-.39,.39])*Math.exp(-8*delay)
    }
  }
  const reverb = ctx.createConvolver()
  reverb.normalize=false
  reverb.buffer=b
  return reverb
}

// Sketch syllables as irregular pitch contours in kHz, then vary their
// length, dynamics, tuning and timbre independently for every reply.
function call(ctx, species) {
  const notes = []
  let offset = 0
  const speed = rand(.9,1.14)
  const tuning = rand(.925,1.075)
  function note(ms, pitch, strength=1, rest=20, texture=.16) {
    const duration = ms*speed*rand(.94,1.06)
    notes.push({at:offset, duration, pitch, strength:strength*rand(.84,1), texture})
    offset += duration + rest*rand(.82,1.23)
  }
  if(species===0){
    // Blackbird-like flutes and a softer tumbling finish.
    if(Math.random() < .5){
      note(120, [1.66,1.86,1.93,1.92,2.26], .74, 37)
      note(83, [2.29,2.45,2.26,1.72], 1, 16)
      note(137, [1.69,1.58,1.71,1.65,1.97,2.5], .79, 88)
    }else{
      note(167, [1.79,1.95,2.23,2.33,2.26,2.18,1.67], .87, 48)
      note(108, [1.64,1.87,1.96,1.95,2.16], .78, 8)
      note(74, [2.2,2.5,2.31,1.74,1.58], 1, 79)
    }
    if(Math.random() < .84){
      note(61,[2.3,3.07,2.87,2.25],.54,12,.42)
      note(69,[2.23,2.79,2.46,2.72,2.03],.55,8,.44)
      note(72,[2.32,2.83,2.15,1.77],.38,18,.33)
    }
  }else if(species===1){
    // A chatty little bird. Occasionally two calls nearly overlap.
    const n = pick([1,2,2,3,3,4])
    for(let i=0; i<n; i++){
      note(rand(68,118), pick([
        [2.72,3.02,3.7,3.82,3.41,2.9,2.48],
        [2.38,3.23,3.61,3.22,3.08,2.53],
        [2.78,3.38,3.04,3.82,4.22],
        [3.94,3.42,3.84,3.14,2.47],
      ]),rand(.65,1),rand(65,245),rand(.53,.89))
    }
  }else{
    note(66,[3.16,4.08,4.29,3.83],.72,rand(28,152),.29)
    note(99,[3.19,3.73,4.12,4.18,3.89,3.6],.92,26,.25)
    const n = pick([3,4,5,7,8])
    const trill = pick([[3.86,3.46,2.92,3.19],[2.94,3.79,4.03,3.16]])
    for(let i=0; i<n; i++) note(rand(30,47),trill,.94-.56*(i/n),rand(9,18),.47)
  }
  const b = ctx.createBuffer(1, Math.ceil(offset*.001*RATE),RATE)
  const d = b.getChannelData(0)
  for (const s of notes) {
    const start = Math.floor(s.at*.001*RATE)
    const length = Math.floor(s.duration*.001*RATE)
    const curve = s.pitch, end = curve.length-1
    const root = TAU*1000*tuning*rand(.949,1.051)/RATE
    const vibrato = TAU*rand(23,48)/RATE
    const second = rand(.87,1.19)
    const r = s.texture
    let phase = 0, jitter=0, breath=0, noise=0
    for (let i=0; i<length; i++){
      const t=i/length
      const u=t*end, j=Math.floor(u), a=u-j
      const p=curve[Math.max(0,j-1)], q=curve[j], h=curve[j+1], k=curve[Math.min(j+2,end)]
      const hz=q+.5*a*(h-p+a*(2*p-5*q+4*h-k+a*(-p+3*q-3*h+k)))
      noise += .5*(Math.random()*2-1-noise)
      breath += .15*(noise-breath)
      jitter += .035*(breath-jitter)
      const trem = Math.sin(i*vibrato)
      phase += root*hz*(1 + .009*trem + jitter*(.067+.36*r))
      const air = noise-breath
      const envelope = Math.min(1,t*6,(1-t)*3.35)
      const pressure = envelope*envelope*(3-2*envelope)*(.88 + .102*trem + .28*jitter)
      const voice = Math.sin(phase + (.066+.22*r)*Math.sin(phase))
      const grain = r*(.4*Math.sin(phase*second) + .32*air)
      d[start+i] += (voice*(1-.22*r) + grain + .067*air)*s.strength*pressure
    }
  }
  return b
}

// Distant breakers. The low rolling part reaches the listener before the
// short wash of foam. Each stereo side has its own noise and swell timing.
function shore(ctx,seconds){
  const b=ctx.createBuffer(1,Math.floor(seconds*RATE),RATE),d=b.getChannelData(0)
  let low=0,mid=0,foam=0,dc=0,sum=0
  for(let i=0;i<d.length;i++){
    const w=Math.random()*2-1,t=i/RATE
    foam+=.24*(w-foam);mid+=.086*(foam-mid);low+=.034*(mid-low);dc+=.014*(low-dc)
    const phase=t*TAU/6.4+.42*Math.sin(.78*t)+.63*Math.sin(.32*t)
    const wash=(.5+.5*Math.sin(phase-.76))**4
    const value=((low-dc)*(.82+.42*Math.sin(phase))+(mid-low)*(.21+.64*wash)+(foam-mid)*.14*wash)
    d[i]=value*Math.min(1,i/1200,(d.length-1-i)/1200)
    sum+=d[i]*d[i]
  }
  scaleSamples(d,.1/Math.sqrt(sum/d.length))
  return b
}

export const originalMix={level:70,feet:60,wind:70,trees:70,water:70,birds:70,sea:0,echo:60,soft:0,activity:1}
export const defaultMix={...originalMix,wind:29,trees:52,water:29,feet:24}
export function createSound(canopies=[]) {
  let leaves,listenerY=1.68,sceneTime=0
  let ctx, master, wet, volume=.7, enabled=false
  let x=0, z=0, yaw=0, last=-1, nextCall=.7, first=true, timer, quietTimer
  let species=1, nextReply=false
  const beds=[], voices=new Set()
  let recorder=null,recording=false
  let mix={...defaultMix},tone,returns,shoreStarted=false
  const buses={},steps=new Set()
  // Eighteen individual stone-floor contacts from xkeril, CC0.
  // Sample bank is 24 kHz signed 16-bit mono. Each contact lasts 430 ms.
  // Each shoe draws from a separate shuffled set without immediate repeats.
  const bank=[], lastShoe=[-1,-1], bags=[[],[]]
  function decodeSteps(){
    if(bank.length)return
    const pcm=atob(stone), stride=10320
    for(let k=0;k<pcm.length/2;k+=stride){
      const b=ctx.createBuffer(1,stride,RATE),d=b.getChannelData(0)
      for(let i=0;i<stride;i++){
        const j=2*(k+i),v=pcm.charCodeAt(j)|(pcm.charCodeAt(j+1)<<8)
        d[i]=((v<<16)>>16)/32768
      }
      bank.push(b)
    }
  }
  function step(speed,side,at) {
    if(!enabled||!ctx||!volume||!mix.feet||!(speed>0))return
    decodeSteps()
    const f=side>0?1:0, bag=bags[f]
    if(!bag.length){
      for(let i=f;i<bank.length;i+=2)bag.push(i)
      for(let i=bag.length-1;i>0;i--){
        const j=Math.floor(rand(0,i+1)),tmp=bag[i]
        bag[i]=bag[j];bag[j]=tmp
      }
      if(bag.at(-1)===lastShoe[f])bag.unshift(bag.pop())
    }
    const sample=lastShoe[f]=bag.pop(),sprint=clamp((speed-2.62)/4.22,0,1)
    const pace=clamp((speed-.37)/2.25,0,1)
    const gainLevel=(.908+.162*pace+.15*sprint)*rand(.9,1.055)
    const voice=source(bank[sample],false,gainLevel*mix.feet/100,side*rand(.075,.139))
    voice.base=gainLevel;steps.add(voice)
    voice.input.playbackRate.value=rand(.977,1.034)+.136*sprint
    // The recording already has a short room return. Blend in just the
    // early reflections of the original garden to position it in the hall.
    const send=gain(.162,wet)
    voice.stereo.connect(send)
    voice.input.onended=()=>{steps.delete(voice);voice.stereo.disconnect();send.disconnect()}
    voice.input.start(at===undefined?ctx.currentTime:at)
  }
  const smooth = (param,value,rate) => param.setTargetAtTime(value,ctx.currentTime,rate)
  function gain(value, sink) {
    const node=ctx.createGain()
    node.gain.value=value
    node.connect(sink)
    return node
  }
  function source(buffer,loop,level,pan,sink=tone) {
    const stereo = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain()
    if(stereo.pan) stereo.pan.value=pan
    stereo.connect(sink)
    const fader = gain(level,stereo)
    const input=ctx.createBufferSource()
    input.buffer=buffer
    input.loop=loop
    input.connect(fader)
    return {input,level:fader.gain,pan:stereo.pan,stereo,fader}
  }
  function init() {
    master=gain(0,ctx.destination)
    tone=ctx.createBiquadFilter()
    tone.type='highshelf'
    tone.frequency.value=1750
    tone.gain.value=-.18*mix.soft
    tone.connect(master)
    for(const name of ['wind','trees','water','sea'])buses[name]=gain(mix[name]/70,tone)
    leaves=leafSounds(ctx,canopies,source,buses.trees)
    returns=gain(mix.echo/60,tone)
    wet=courtyard(ctx)
    wet.connect(returns)
    if(mix.sea)startSea()
    // Spread first-use synthesis across frames so the view stays responsive.
    const lengths=[8.28,10.16,6.47,7.71]
    function addLayer(index=0) {
      const side=index%2 ? 1 : -1
      const kind=['wind','water'][Math.floor(index/2)]
      const buffer=makeBed(ctx,kind,lengths[index])
      const bed=source(buffer,true,0,.7*side,buses[kind])
      bed.input.start(0, Math.random()*buffer.duration)
      beds.push({...bed,side,kind})
      last=-1
      move()
      if (index+1<lengths.length) {
        if (window.requestAnimationFrame) window.requestAnimationFrame(()=>addLayer(index+1))
        else addLayer(index+1)
      }
    }
    addLayer()
  }
  function startSea(){
    if(shoreStarted)return
    shoreStarted=true
    for(const side of [-1,1])requestAnimationFrame(()=>{
      const bed=source(shore(ctx,side<0?16.35:19.72),true,0,.52*side,buses.sea)
      bed.input.start(0,side<0?2.6:2.04)
      beds.push({...bed,side,kind:'sea'})
      last=-1
    })
  }
  function sing(t) {
    if(!first) species=pick([0,1,1,2].filter(v=>v!==species))
    const far=first ? false : Math.random()<.51
    const bearing=rand(-Math.PI,Math.PI)
    const level=[.161,.117,.086][species]*rand(.78,1)*(far ? .51 : 1)
    const voice=source(call(ctx,species),false,level*mix.birds/70,.74*Math.sin(bearing+yaw))
    voice.base=level
    const send=gain(far ? .64 : .31,wet)
    voice.stereo.connect(send)
    voice.bearing=bearing
    voice.input.onended=()=>{
      voices.delete(voice)
      voice.stereo.disconnect()
      send.disconnect()
    }
    voices.add(voice)
    voice.input.start()
    nextReply = !nextReply && (first || Math.random()<.28)
    nextCall=t+(nextReply?rand(1.12,2.36):rand(2.59,6.81)*[2.45,1,.54][mix.activity])
    first=false
  }
  function move() {
    const time=ctx.currentTime
    if(time-last<.09) return
    last=time
    const [cx,cz]=fountainSites[z>20.4?2:z< -20?0:1]
    const dx=cx-x, dz=cz-z, dist=Math.hypot(dx,dz)
    const sideOfPool=(dx*Math.cos(yaw)-dz*Math.sin(yaw))/Math.max(3,dist)
    const water=1/(1+.021*dist*dist)
    const apply=(param,n,dt)=>{
      if(param) smooth(param,n,dt)
    }
    for(const b of beds){
      const s=b.side
      const u=time+1.08*s
      const breeze=.52+.19*Math.sin(.59*u)+.14*Math.sin(.897*u+2.8)+.12*Math.sin(.183*u+2)
      apply(b.input.playbackRate, .93 + .14*breeze, .75)
      if(b.kind==='wind') {
        apply(b.level,.224+.224*breeze,.54)
      } else if(b.kind==='sea'){
        const open=clamp(Math.max(Math.abs(x)/48,Math.abs(z)/104),0,1)
        apply(b.level,.15+.15*open,.65)
        apply(b.pan,.51*s+.18*Math.sin(yaw),.24)
      } else {
        apply(b.level,(.043+.323*water)*(.94+.059*Math.sin(time*1.7+s)),.3)
        apply(b.pan,.53*sideOfPool+s*(.25+.15*water),.13)
      }
    }
    leaves(x,listenerY,z,yaw,sceneTime,enabled&&mix.trees>0)
    for(const voice of voices) apply(voice.pan,.74*Math.sin(voice.bearing+yaw),.11)
  }
  function tick(){
    if(!ctx || !enabled || ctx.state!=='running') return
    move()
    if(mix.birds&&ctx.currentTime>=nextCall) sing(ctx.currentTime)
  }
  function resume() {
    const Audio=window.AudioContext||window.webkitAudioContext
    if(!Audio)return false
    if(!ctx)ctx=new Audio()
    ctx.resume().catch(()=>{})
    if(!master)init()
    return true
  }
  function rest(){
    clearTimeout(quietTimer)
    if(!recording&&!enabled&&ctx)quietTimer=setTimeout(()=>{
      if(!enabled&&!recording)ctx.suspend().catch(()=>{})
    },550)
  }
  // Tap the same post-volume signal used by the listener. Keep rendering
  // silent frames through a mute so the video and audio clocks stay aligned.
  function capture(){
    try{
      if(!resume()||!ctx.createMediaStreamDestination){rest();return null}
      if(!recorder||recorder.stream.getAudioTracks()[0]?.readyState==='ended'){
        if(recorder)master.disconnect(recorder)
        recorder=ctx.createMediaStreamDestination()
        master.connect(recorder)
      }
      clearTimeout(quietTimer)
      recording=true
      return recorder.stream
    }catch{rest();return null}
  }
  function release(){
    recording=false
    rest()
  }
  function set(on) {
    if(!on && !ctx) return false
    if(on&&!resume())return false
    clearTimeout(quietTimer)
    clearInterval(timer)
    enabled=Boolean(on)
    if(enabled){
      smooth(master.gain,volume,.235)
      timer=setInterval(tick,222)
      tick()
    }else{
      smooth(master.gain,0,.066)
      rest()
    }
    return enabled
  }
  function update(px,pz,time,rotation=0,height=1.68) {
    sceneTime=time;listenerY=height
    x=px
    z=pz
    yaw=rotation
    if(enabled&&ctx) move()
  }
  function setMix(next){
    const before=mix
    mix={...next}
    volume=mix.level/100
    if(!master)return
    if(enabled&&before.level!==mix.level)smooth(master.gain,volume,.06)
    for(const [id,bus] of Object.entries(buses)){
      if(before[id]!==mix[id])smooth(bus.gain,mix[id]/70,.065)
    }
    if(mix.sea)startSea()
    if(before.echo!==mix.echo)smooth(returns.gain,mix.echo/60,.055)
    if(before.soft!==mix.soft)smooth(tone.gain,-.18*mix.soft,.045)
    if(before.feet!==mix.feet)for(const v of steps)smooth(v.level,v.base*mix.feet/100,.018)
    if(before.birds!==mix.birds)for(const v of voices)smooth(v.level,v.base*mix.birds/70,.025)
    if(mix.birds&&(!before.birds||before.activity!==mix.activity))nextCall=ctx.currentTime+.65
  }
  let previewSide=1,lastPreview=-1
  function preview(id){
    if(!ctx||!enabled||!volume||!mix[id]||ctx.currentTime-lastPreview<.32)return
    lastPreview=ctx.currentTime
    if(id==='feet')step(2.62,previewSide*=-1)
    else if(id==='birds'&&!voices.size)sing(ctx.currentTime)
  }
  return {set,update,setMix,capture,release,step,preview}
}
