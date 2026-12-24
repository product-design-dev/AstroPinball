import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'

const browser=await chromium.launch({channel:'chrome'})
try {
  const page=await browser.newPage()
  await page.goto(process.env.GAME_URL||'http://127.0.0.1:5173/src/game/audio.js')
  const result=await page.evaluate(async()=>{
    const {createSound}=await import('/src/game/audio.js')
    async function render(mode){
      const context=new OfflineAudioContext(1,mode==='lit'?33*48000:48000,48000)
      window.AudioContext=function(){return context}
      const sound=createSound()
      sound.unlock()
      if(mode==='rolling'||mode==='musicOff')sound.muteMusic()
      if(['silent','musicOff','restored'].includes(mode))sound.mute()
      if(mode==='silent'){
        sound.play('flip')
        sound.play('jackpot')
      }
      if(mode==='musicOff'||mode==='restored')sound.mute()
      sound.update({phase:['over','intro','between'].includes(mode)?mode:'live',paused:mode==='paused',lights:['lit','burst'].includes(mode)?7:0,vx:['rolling','burst','silent'].includes(mode)?3.4:0,vy:0})
      if(mode==='burst'){
        for(let i=0;i<24;i++)sound.play('rail',1.4)
        for(let i=0;i<4;i++)sound.play('bumper',i)
        sound.play('flip')
        sound.play('flip')
        sound.play('sling')
      }
      const data=(await context.startRendering()).getChannelData(0)
      // Measure mute after its short de-click fade. Compare modes over the same bar.
      const sample=data.subarray(mode==='silent'?9600:0,48000)
      if(mode==='lit'&&Math.abs(data[32*48000+1200]-data[32*48000+1199])>.02)throw Error('Loop discontinuity')
      return {
        peak:data.reduce((max,v)=>Math.max(max,Math.abs(v)),0),
        clipped:data.reduce((n,v)=>n+Number(Math.abs(v)>=1),0),
        rms:Math.sqrt(sample.reduce((sum,v)=>sum+v*v,0)/sample.length)
      }
    }
    // Play past the old four-minute cutoff, then exercise manual skips.
    const {createMusic}=await import('/src/game/music.js')
    const radio=new OfflineAudioContext(1,260*8000,8000)
    // Record the actual Web Audio source windows, including canceled skips.
    const windows=[]
    const createSource=radio.createBufferSource.bind(radio)
    radio.createBufferSource=()=>{
      const source=createSource()
      const window={end:Infinity}
      windows.push(window)
      const start=source.start.bind(source),stop=source.stop.bind(source)
      source.start=t=>{window.start=t;start(t)}
      source.stop=t=>{window.end=t;stop(t)}
      return source
    }
    const station=createMusic(radio,radio.destination)
    const live={phase:'live'}
    station.update(live)
    const stops=[120,128,247,248,252,254,254.16,254.32,254.48,254.96,256].map(t=>radio.suspend(t))
    const rendered=radio.startRendering()
    for(const [i,title] of ['Moonrise','Moonrise','Moonrise','Moonrise','Neon Run','Drift','Moonrise','Drift','Neon Run','Drift','Moonrise'].entries()){
      await stops[i]
      station.update(i===0?{...live,paused:true}:live)
      if(i===3&&windows.length!==3)throw Error('Moonrise restarted automatically')
      if(i>=4)station.change(i===7||i===8?-1:1)
      if(station.track.name!==title)throw Error('Unexpected track at '+radio.currentTime)
      await radio.resume()
    }
    const samples=(await rendered).getChannelData(0)
    let previousEnd=0
    for(let i=0;i<windows.length;i+=3){
      const {start,end}=windows[i]
      if(windows.slice(i,i+3).some(w=>w.start!==start||w.end!==end))throw Error('Layers out of sync')
      if(end<=start)continue
      if(start<previousEnd)throw Error('Two songs playing at '+start)
      if(previousEnd&&Math.abs(samples[Math.round(start*8000)])>.0001)throw Error('Transition did not reach silence at '+start)
      previousEnd=end
    }
    for(let t=247;t<260;t+=.125){
      const chunk=samples.subarray(t*8000,(t+.125)*8000)
      const peak=chunk.reduce((m,v)=>Math.max(m,Math.abs(v)),0)
      if(!(peak>.0001&&peak<1))throw Error('Invalid transition level at '+t)
    }
    // Isolate the game-over jingle from the fade-to-silence measurements.
    const replay=new OfflineAudioContext(1,8000,8000)
    const music=createMusic(replay,replay.destination)
    music.change(1)
    music.update({phase:'over'})
    music.update({phase:'ready'})
    if(music.track.name!=='Neon Run')throw Error('Replay reset the selected song')
    const output={}
    for(const mode of ['rolling','silent','musicOff','restored','intro','live','lit','paused','between','over','burst']){
      output[mode]=await render(mode)
    }
    return output
  })
  console.log(result)
  assert.ok(result.silent.rms<.0001)
  assert.ok(result.musicOff.rms<.0001&&result.restored.rms>.001)
  assert.ok(result.intro.rms>0&&result.live.rms>result.intro.rms)
  assert.ok(result.lit.rms>result.live.rms)
  assert.ok(result.paused.rms<result.live.rms*.5&&result.between.rms<result.live.rms*.5)
  assert.ok(result.over.rms>0)
  assert.ok(result.burst.peak<.95&&result.burst.peak>.05)
  assert.ok(result.rolling.rms>0&&result.rolling.rms<.006)
} finally {await browser.close()}
