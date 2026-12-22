// Generate the mechanical transients and musical cues locally after a gesture.
export function createSound(){
  let ctx,master,noise,roll,filter,muted=false
  function unlock(){
    if(!window.AudioContext)return
    if(!ctx){
      ctx=new AudioContext()
      master=ctx.createGain()
      master.gain.value=muted?0:.58
      master.connect(ctx.destination)
      noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
      const samples=noise.getChannelData(0)
      for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
      const source=ctx.createBufferSource()
      source.buffer=noise
      source.loop=true
      filter=ctx.createBiquadFilter()
      filter.type='lowpass'
      roll=ctx.createGain()
      roll.gain.value=0
      source.connect(filter).connect(roll).connect(master)
      source.start()
    }
    if(ctx.state==='suspended')ctx.resume()
  }
  function note(from,to,length,level,delay=0,type='sine'){
    const start=ctx.currentTime+delay
    const env=ctx.createGain()
    env.gain.setValueAtTime(0,start)
    env.gain.linearRampToValueAtTime(level,start+.003)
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
    if(!ctx||muted)return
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
        note(2300,510,.051,.13*n,0,'noise')
        note(410,224,.062,.063*n)
        break
      case 'bumper':{
        const pitch=[523,659,784,1047][n]
        note(160,66,.15,.31)
        note(pitch*.84,pitch,.24,.18)
        note(pitch*2,pitch*2,.19,.065,.025)
        break
      }
      case 'sling':note(345,93,.16,.23,0,'triangle');break
      case 'tube':note(205,1460,.66,.19);note(350,3700,.64,.2,0,'noise');break
      case 'jackpot':case 'drain':
        ;(kind==='drain'?[392,294,196]:[523,659,784,1047,1319,1568]).forEach((f,i)=>note(f,f,.39,.17,i*.09,'triangle'))
        break
    }
  }
  return {unlock,play,
    mute(){
      muted=!muted
      if(master)master.gain.setTargetAtTime(muted?0:.58,ctx.currentTime,.012)
      return muted
    },
    update(g){
      if(!ctx)return
      const speed=g.paused?0:g.phase==='live'?Math.hypot(g.vx,g.vy):g.phase==='launch'?g.speed:0
      roll.gain.setTargetAtTime(Math.min(speed*.055,.22),ctx.currentTime,.04)
      filter.frequency.setTargetAtTime(125+speed*144,ctx.currentTime,.06)
    },
    dispose(){ctx?.close()}
  }
}
