// Three synchronized 16-bar loops. Rendering each note once keeps the beat
// independent of the WebGL frame rate and avoids timers during play.
const rate=24000
export const tracks=[
  {name:'Moonrise',bpm:120},
  {name:'Neon Run',bpm:132},
  {name:'Drift',bpm:96}
]
export const rotationSeconds=240
const bars=16

const tau=Math.PI*2
const pitch=midi=>440*2**((midi-69)/12)

function arrange(ctx,index){
  const beat=60/tracks[index].bpm
  const length=Math.round(rate*beat*4*bars)
  const layers=Array.from({length:3},()=>ctx.createBuffer(1,length,rate))
  const [theme,groove,spark]=layers.map(b=>b.getChannelData(0))
  const cache=new Map()
  function put(track,at,voice,key,seconds,volume){
    const id=[voice,key,seconds].join('/')
    if(!cache.has(id)){
      const sample=new Float32Array(Math.round(seconds*rate))
      const hz=pitch(key)
      for(let i=0;i<sample.length;i++){
        const t=i/rate, u=i/sample.length, a=tau*hz*t
        const env=Math.min(1,t/(voice==='pad' ? .09 : .006))*(1-u)**3
        let wave
        switch(voice){
          case 'pad':wave=(Math.sin(a)+Math.sin(a*1.004))*.5;break
          case 'bell':wave=Math.sin(a+.42*(1-u)*Math.sin(2*a))+.16*Math.sin(3*a);break
          case 'pulse':wave=.68*Math.sin(a)+.21*Math.sin(3*a)+.11*Math.sin(5*a);break
          case 'keys':wave=Math.sin(a+.6*Math.sin(3*a)*Math.exp(-12*t))+.12*Math.sin(2*a);break
          case 'bass':wave=Math.sin(a)+.32*Math.sin(2*a)+.12*Math.sin(3*a);break
          case 'kick':wave=Math.sin(tau*(54*t+2.4*(1-Math.exp(-42*t))));break
          case 'tick':wave=Math.sin(a)*Math.sin(a*1.46)+.35*Math.sin(a*2.67);break
          case 'snap':wave=Math.sin(a)+.56*(Math.random()*2-1);break
        }
        sample[i]=wave*env
      }
      cache.set(id,sample)
    }
    const sample=cache.get(id),start=Math.round(at*beat*rate)
    // Wrap tails across the loop boundary.
    for(let i=0;i<sample.length;i++)track[(start+i)%length]+=sample[i]*volume
  }
  if(index!==0){
    const fast=index===1
    // Neon Run uses a driving octave bass. Drift leaves room for a swung
    // electric-piano response between the long chords.
    const changes=fast?
      [[45,57,60,64,71],[41,57,60,65,69],[48,55,60,64,67],[43,55,59,62,69]]:
      [[38,53,57,60,64],[43,53,59,62,69],[40,55,59,62,67],[45,55,60,64,69]]
    const hooks=fast?[
      [76,0,72,76,81,0,79,76],[72,0,69,0,72,76,0,77],
      [79,76,0,72,0,76,79,84],[83,0,79,74,0,71,74,0]
    ]:[
      [0,69,72,0,76,0,0,0],[0,0,71,0,69,67,0,62],
      [67,0,0,71,0,74,0,0],[72,0,69,0,0,0,64,0]
    ]
    for(let bar=0;bar<bars;bar++){
      const at=bar*4,[root,...chord]=changes[bar%4]
      const voice=fast?'pulse':'keys'
      chord.forEach((key,i)=>put(theme,at+.04*i,'pad',key,beat*5,.038))
      hooks[bar%4].forEach((key,i)=>{
        const t=at+i*.5+(i%2&&!fast?.09:0)
        if(key){
          const lead=bar%8>=4&&i%2?chord[i%4]+12:key
          put(theme,t,voice,lead,fast?.39:1.24,fast?.093:.079)
          put(theme,t+.75,voice,lead,.53,.018)
        }
        if(fast||i===0||i===3||i===5)put(groove,t,'bass',root+(i%2?12:0),fast?.24:.62,.105)
        if(i%2)put(groove,t,'tick',fast?92:84,.1,.029)
        put(spark,t,'bell',chord[(i+bar)%4]+12,.3,.062)
      })
      for(const b of fast?[0,1,2,3]:[0,2.5])put(groove,at+b,'kick',0,.27,.155)
      for(const b of fast?[1,3]:[2])put(groove,at+b,'snap',53,.14,.048)
    }
    return layers
  }
  // Fmaj7, Em7, Dm7, G6, with a second phrase resolving to C.
  const chords=[
    [41,57,60,64,67],[40,55,59,62,67],[38,53,57,60,64],[43,55,59,62,64],
    [41,57,60,64,67],[45,55,60,64,69],[43,55,59,62,65],[36,55,60,64,67]
  ]
  const melody=[
    [76,0,79,81,0,76,0,72],[0,74,76,0,71,0,0,0],
    [69,72,0,76,77,0,76,72],[74,0,0,71,0,67,0,0],
    [0,72,76,0,79,81,0,0],[84,0,81,79,0,76,0,72],
    [71,0,74,0,79,0,77,74],[76,0,0,72,0,0,0,0]
  ]
  for(let bar=0;bar<bars;bar++){
    const at=bar*4
    const [root,...chord]=chords[bar%8]
    chord.forEach((key,i)=>put(theme,at+i*.036,'pad',key,2.35,.032))
    melody[bar%8].forEach((key,i)=>{
      if(!key)return
      const time=at+i*.5+(i%2?.035:0)
      const note=bar>=8&&i===0?chord[2]+12:key
      put(theme,time,'bell',note,.66,.089)
      put(theme,time+.75,'bell',note,.45,.019)
    })
    for(const b of [0,1.5,2,3.5]){
      put(groove,at+b,'bass',root+(b===1.5?12:b===3.5?7:0),.44,.125)
    }
    for(const b of [0,2])put(groove,at+b,'kick',0,.29,.16)
    for(const b of [1,3])put(groove,at+b,'snap',55,.125,.052)
    for(let i=0;i<8;i++){
      if(i%2)put(groove,at+i*.5+.035,'tick',91,.092,.036)
      put(spark,at+i*.5,'bell',chord[[0,1,2,3,2,1,3,2][i]]+12,.24,.068)
    }
  }
  return layers
}

export function createMusic(ctx,output,muted=false){
  const bus=ctx.createGain()
  bus.gain.value=muted?0:1
  bus.connect(output)
  const layers=Array.from({length:3},()=>{
    const gain=ctx.createGain()
    gain.gain.value=0
    gain.connect(bus)
    return gain
  })
  const cache=new Map()
  let index=0,tempo=1,current,playing=[]
  let elapsed=0,last=ctx.currentTime,running=false
  const steps=64
  // Equal-power fades keep the middle of a blend full. Hand off the rhythm
  // faster than the melody so two different drum tempos barely overlap.
  function fadeAngle(t,layer){
    const u=layer===1?Math.max(0,Math.min(1,(t-.36)/.28)):t
    return Math.PI/2*u*u*(3-2*u)
  }
  function schedule(part,start,duration,incoming){
    const {gain,layer}=part
    let level=0
    if(!incoming){
      // Reconstruct the exact ramp value at the handoff, even on rapid skips.
      const position=Math.max(0,Math.min(steps,(start-part.start)/part.duration*steps))
      const i=Math.min(steps-1,Math.floor(position))
      level=part.curve[i]+(part.curve[i+1]-part.curve[i])*(position-i)
      gain.cancelScheduledValues(start)
      gain.linearRampToValueAtTime(level,start)
    }else gain.setValueAtTime(0,start)
    const curve=new Float32Array(steps+1)
    curve[0]=level
    for(let i=1;i<=steps;i++){
      const angle=fadeAngle(i/steps,layer)
      curve[i]=incoming?Math.sin(angle):level*Math.cos(angle)
      gain.linearRampToValueAtTime(curve[i],start+duration*i/steps)
    }
    Object.assign(part,{start,duration,curve})
    if(!incoming){
      part.end=start+duration
      part.source.stop(part.end+.01)
    }
  }
  function change(step,duration=1.5){
    index=(index+step+tracks.length)%tracks.length
    if(!cache.has(index))cache.set(index,arrange(ctx,index))
    const start=ctx.currentTime+.025
    playing=playing.filter(part=>part.end>start)
    for(const part of playing)schedule(part,start,duration,false)
    current=cache.get(index).map((buffer,layer)=>{
      const source=ctx.createBufferSource(),mix=ctx.createGain()
      source.buffer=buffer
      source.playbackRate.value=tempo
      source.loop=true
      source.connect(mix).connect(layers[layer])
      const part={source,layer,gain:mix.gain,end:Infinity}
      schedule(part,start,duration,true)
      source.start(start)
      return part
    })
    playing.push(...current)
    elapsed=0
    last=ctx.currentTime
  }
  change(0,.01)
  function tune(notes,spacing){
    const now=ctx.currentTime
    notes.forEach((key,i)=>{
      const tone=ctx.createOscillator(),env=ctx.createGain()
      const at=now+i*spacing
      tone.frequency.value=pitch(key)
      env.gain.setValueAtTime(0,at)
      env.gain.linearRampToValueAtTime(.155,at+.012)
      env.gain.exponentialRampToValueAtTime(.0001,at+.73)
      tone.connect(env).connect(bus)
      tone.start(at)
      tone.stop(at+.74)
    })
  }
  let previous=''
  return {
    get track(){return tracks[index]},
    change,
    setTempo(value){
      tempo=value
      for(const {source} of current)source.playbackRate.setTargetAtTime(value,ctx.currentTime,.04)
    },
    mute(value){muted=value;bus.gain.setTargetAtTime(value?0:1,ctx.currentTime,.012)},
    jackpot(){tune([72,76,79,84,88,91],.09)},
    update(g){
      const mode=g.paused?'pause':g.phase
      const now=ctx.currentTime
      if(running&&!muted)elapsed+=now-last
      last=now
      running=!muted&&!['silent','over','pause'].includes(mode)
      if(running&&elapsed>=rotationSeconds)change(1,3.2)
      const lit=g.lights===7
      const state=mode+lit
      if(state===previous)return
      previous=state
      const quiet=mode==='pause'||mode==='between'
      const over=mode==='over'
      const targets=over||mode==='silent'?[0,0,0]:quiet?[.2,0,0]:mode==='intro'?[.85,0,0]:[.85,.78,lit?1:0]
      layers.forEach((gain,i)=>gain.gain.setTargetAtTime(targets[i],ctx.currentTime,quiet||over ? .06 : .14))
      if(over)tune([79,76,74,67,72],.18)
    }
  }
}
