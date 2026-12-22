// Three synchronized 16-bar loops. Rendering each note once keeps the beat
// independent of the WebGL frame rate and avoids timers during play.
const rate=24000
const beat=.5
const bars=16
const length=rate*beat*4*bars
const tau=Math.PI*2
const pitch=midi=>440*2**((midi-69)/12)

function arrange(ctx){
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

export function createMusic(ctx,output){
  const bus=ctx.createGain()
  bus.connect(output)
  const buffers=arrange(ctx)
  const start=ctx.currentTime+.025
  const layers=buffers.map(buffer=>{
    const source=ctx.createBufferSource(),gain=ctx.createGain()
    gain.gain.value=0
    source.buffer=buffer
    source.loop=true
    source.connect(gain).connect(bus)
    source.start(start)
    return gain.gain
  })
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
    mute(value){bus.gain.setTargetAtTime(value?0:1,ctx.currentTime,.012)},
    jackpot(){tune([72,76,79,84,88,91],.09)},
    update(g){
      const mode=g.paused?'pause':g.phase
      const lit=g.lights===7
      const state=mode+lit
      if(state===previous)return
      previous=state
      const quiet=mode==='pause'||mode==='between'
      const over=mode==='over'
      const targets=over||mode==='silent'?[0,0,0]:quiet?[.2,0,0]:mode==='intro'?[.85,0,0]:[.85,.78,lit?1:0]
      layers.forEach((gain,i)=>gain.setTargetAtTime(targets[i],ctx.currentTime,quiet||over ? .06 : .14))
      if(over)tune([79,76,74,67,72],.18)
    }
  }
}
