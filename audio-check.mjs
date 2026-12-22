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
      if(mode==='rolling'||mode==='silent')sound.muteMusic()
      if(mode!=='rolling'&&mode!=='burst')sound.mute()
      sound.update({phase:['over','intro','between'].includes(mode)?mode:'live',paused:mode==='paused',lights:['lit','burst'].includes(mode)?7:0,vx:3.4,vy:0})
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
    const output={}
    for(const mode of ['rolling','silent','intro','live','lit','paused','between','over','burst']){
      output[mode]=await render(mode)
    }
    return output
  })
  console.log(result)
  assert.ok(result.silent.rms<.0001)
  assert.ok(result.intro.rms>0&&result.live.rms>result.intro.rms)
  assert.ok(result.lit.rms>result.live.rms)
  assert.ok(result.paused.rms<result.live.rms*.5&&result.between.rms<result.live.rms*.5)
  assert.ok(result.over.rms>0)
  assert.ok(result.burst.peak<.95&&result.burst.peak>.05)
  assert.ok(result.rolling.rms>0&&result.rolling.rms<.006)
} finally {await browser.close()}
