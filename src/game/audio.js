import {createMusic,tracks} from './music.js'
// Preferences are optional so audio also works with browser storage disabled.
export function createSound(storage){
  function saved(key){
    try{return storage?.getItem(key)==='true'}catch{return false}
  }
  function save(key,value){
    try{storage?.setItem(key,String(value))}catch{}
  }
  const musicKey='astro-pinball-music-muted',masterKey='astro-pinball-master-muted'
  let music,musicMuted=saved(musicKey),tempo=1
  let ctx,master,noise,roll,filter,muted=saved(masterKey)
  const last=new Map()
  const spacing={rail:.065,flip:.025,release:.025,sling:.065,bumper:.04,spring:.034}
  function unlock(){
    if(!window.AudioContext)return
    if(!ctx){
      ctx=new AudioContext()
      master=ctx.createGain()
      master.gain.value=muted?0:1
      // Leave ordinary hits unchanged and round off unusually loud sums.
      const limiter=ctx.createWaveShaper()
      limiter.curve=Float32Array.from({length:4097},(_,i)=>{
        const x=i/2048-1
        if(Math.abs(x)<=.55)return x
        return Math.sign(x)*(.55+.36*Math.tanh((Math.abs(x)-.55)/.36))
      })
      const mix=ctx.createGain()
      mix.gain.value=.58
      mix.connect(limiter).connect(ctx.destination)
      master.connect(mix)
      music=createMusic(ctx,master,muted||musicMuted)
      music.setTempo(tempo)
      noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
      const samples=noise.getChannelData(0)
      for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
      const source=ctx.createBufferSource()
      source.buffer=noise
      source.loop=true
      filter=ctx.createBiquadFilter()
      filter.type='lowpass'
      filter.Q.value=-5
      roll=ctx.createGain()
      roll.gain.value=0
      source.connect(filter).connect(roll).connect(master)
      source.start()
    }
    // A blocked autoplay request may stay pending until a user gesture.
    if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().catch(()=>{})
  }
  function note(from,to,length,level,delay=0,type='sine'){
    const start=ctx.currentTime+delay
    const env=ctx.createGain()
    env.gain.setValueAtTime(0,start)
    env.gain.linearRampToValueAtTime(type==='noise'?level*.58:level,start+.004)
    env.gain.exponentialRampToValueAtTime(.0001,start+length)
    env.connect(master)
    const hiss=type==='noise'
    const source=hiss?ctx.createBufferSource():ctx.createOscillator()
    const voice=hiss?ctx.createBiquadFilter():source
    if(hiss){
      source.buffer=noise
      voice.type='bandpass'
      source.connect(voice)
    }else source.type=type
    voice.frequency.setValueAtTime(from,start)
    voice.frequency.exponentialRampToValueAtTime(to,start+length)
    voice.connect(env)
    source.start(start)
    source.stop(start+length)
  }
  function play(kind,n=1){
    if(!ctx)return
    if(kind==='jackpot')return music.jackpot()
    if(muted)return
    // A single render frame can include many physics substeps on the same contact.
    if(spacing[kind]){
      const key=kind==='bumper'?'bumper'+n:kind
      if(ctx.currentTime-last.get(key)<spacing[kind])return
      last.set(key,ctx.currentTime)
    }
    switch(kind){
      case 'spring':
        note(850+700*n,520,.052,.14,0,'noise')
        note(340+280*n,320+280*n,.066,.037)
        break
      case 'launch':
        note(175,47,.23,.4)
        note(3100,290,.14,.34,0,'noise')
        note(630,172,.31,.13,.004,'triangle')
        note(220,80,.1,.12,.055)
        break
      case 'flip': case 'release':
        note(kind==='flip'?217:126,54,.095,.25)
        note(2800,700,.052,.25,0,'noise')
        break
      case 'rail':
        note(1400,390,.045,.075*n,0,'noise')
        note(410,224,.062,.063*n)
        break
      case 'bumper':{
        const pitch=[523,659,784,1047][n]
        note(160,66,.15,.31)
        note(pitch*.84,pitch,.24,.18)
        note(pitch*2,pitch*2,.19,.065,.025)
        break
      }
      case 'sling':
        note(193,64,.11,.25)
        note(428,116,.17,.17,.005,'triangle')
        note(1750,570,.045,.12,0,'noise')
        break
      case 'tube':note(205,1460,.66,.19);note(350,3700,.64,.2,0,'noise');break
      case 'drain':
        ;[392,294,196].forEach((f,i)=>note(f,f,.39,.17,i*.09,'triangle'))
        break
    }
  }
  return {unlock,play,
    get musicMuted(){return musicMuted},
    get masterMuted(){return muted},
    get running(){return ctx?.state==='running'},
    get track(){return music?.track??tracks[0]},
    skip(step){unlock();music?.change(step)},
    setTempo(value){tempo=value;music?.setTempo(value)},
    mute(){
      muted=!muted
      save(masterKey,muted)
      if(master)master.gain.setTargetAtTime(muted?0:1,ctx.currentTime,.012)
      music?.mute(muted||musicMuted)
      return muted
    },
    muteMusic(){
      musicMuted=!musicMuted
      save(musicKey,musicMuted)
      music?.mute(muted||musicMuted)
      return musicMuted
    },
    update(g){
      if(!ctx)return
      music.update(g)
      const speed=g.paused?0:g.phase==='live'?Math.hypot(g.vx,g.vy):g.phase==='launch'?g.speed:0
      roll.gain.setTargetAtTime(Math.min(speed*.021,.08),ctx.currentTime,.04)
      filter.frequency.setTargetAtTime(95+speed*72,ctx.currentTime,.06)
    },
    dispose(){ctx?.close()}
  }
}
