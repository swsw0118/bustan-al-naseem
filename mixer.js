import {originalMix,defaultMix} from './sound.js'

// Presets change the balance without changing the listener's master volume.
const profiles={
  original:originalMix,
  morning:{wind:44,trees:68,water:33,birds:82,activity:2,feet:42,echo:55,soft:24},
  court:{wind:34,trees:40,water:95,birds:35,activity:0,feet:47,echo:84,soft:28},
  coast:{wind:40,trees:43,water:16,birds:24,activity:0,sea:80,feet:36,echo:39,soft:37},
  quiet:{wind:32,trees:24,water:24,birds:16,activity:0,feet:36,echo:24,soft:80},
  nature:{feet:0,wind:57,trees:77,water:61,birds:66,echo:56,soft:18}
}
const storeKey='bustan.audio.v1'
const names={wind:'Wind',trees:'Rustling leaves',water:'Fountains',sea:'Distant waves',birds:'Birdsong',level:'Master volume',feet:'Footsteps',echo:'Courtyard echo',soft:'Soften highs'}
const el=id=>document.getElementById(id)
function validated(value){
  const mix={...defaultMix}
  for(const key in mix){
    const n=value?.[key]
    if(Number.isInteger(n)&&n>=0&&n<=(key==='activity'?2:100))mix[key]=n
  }
  return mix
}
export function mixer(sound,activate,toggle){
  const preset=el('preset'),activity=el('activity'),dialog=el('guide')
  let mix,custom
  try{
    const saved=JSON.parse(localStorage.getItem(storeKey))
    mix=validated(saved?.mix)
    if(saved?.custom)custom=validated(saved.custom)
  }catch{mix={...defaultMix}}
  function selected(){
    return Object.keys(profiles).find(k=>{
      const p={...originalMix,...profiles[k]}
      return Object.keys(p).every(id=>id==='level'||mix[id]===p[id])
    })||'custom'
  }
  function apply(save=true){
    const id=selected()
    if(id==='custom')custom={...mix}
    preset.querySelector('[value="custom"]').disabled=!custom
    preset.value=id
    activity.value=String(mix.activity)
    for(const name of Object.keys(names)){
      const input=el('mix-'+name),value=mix[name]
      input.value=value
      input.setAttribute('aria-valuetext',value+'%')
      el('value-'+name).textContent=value+'%'
      if(name==='level'||name==='feet')el(name).value=value
    }
    refreshPreview()
    sound.setMix(mix)
    if(save){
      activate()
      try{localStorage.setItem(storeKey,JSON.stringify({mix,custom}))}catch{}
    }
  }
  for(const [id,name] of Object.entries(names)){
    const row=document.createElement('div')
    row.className='channel'
    row.innerHTML='<label for="mix-'+id+'">'+name+'</label><input type="range" min="0" max="100" id="mix-'+id+'"><output id="value-'+id+'" for="mix-'+id+'"></output>'
    el(['feet','level','echo','soft'].includes(id)?'hallMix':'gardenMix').append(row)
    const adjust=e=>{mix[id]=Number(e.target.value);apply()}
    el('mix-'+id).oninput=adjust
    if(id==='level'||id==='feet')el(id).oninput=adjust
  }
  activity.onchange=()=>{mix.activity=Number(activity.value);apply()}
  preset.onchange=()=>{
    const profile=preset.value==='custom'?custom:profiles[preset.value]
    mix={...originalMix,...profile,level:mix.level}
    apply()
  }
  el('restoreMix').onclick=()=>{mix={...defaultMix};apply()}
  el('mixAudio').onclick=toggle
  function refreshPreview(){
    const muted=el('mixAudio').getAttribute('aria-pressed')!=='true'
    for(const id of ['feet','birds']){
      const button=el('try-'+id)
      button.disabled=muted||!mix.level||!mix[id]
      button.title=muted?'Enable sound to preview':!mix.level?'Raise the master volume':!mix[id]?'Raise '+names[id].toLowerCase()+' to preview':'Play a sample'
    }
  }
  function syncAudio(enabled){
    el('mixAudio').setAttribute('aria-pressed',enabled)
    el('mixAudio').querySelector('span').textContent=enabled?'Mute sound':'Enable sound'
    refreshPreview()
  }
  for(const id of ['feet','birds']){
    el('try-'+id).onclick=()=>sound.preview(id)
  }
  function show(open){
    el('explorePage').hidden=open
    el('mixerPage').hidden=!open
    el('exploreTab').setAttribute('aria-pressed',!open)
    el('mixerTab').setAttribute('aria-pressed',open)
    el('keys').hidden=open
    el('mixNote').hidden=!open
    dialog.scrollTop=0
  }
  el('exploreTab').onclick=()=>show(false)
  el('mixerTab').onclick=()=>{show(true);activate()}
  apply(false)
  return {syncAudio,show}
}
