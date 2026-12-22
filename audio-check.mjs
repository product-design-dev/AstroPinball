import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'

const browser=await chromium.launch({channel:'chrome'})
try {
  const page=await browser.newPage()
  await page.goto(process.env.GAME_URL||'http://127.0.0.1:5173/src/game/audio.js')
  const result=await page.evaluate(async()=>{
    const {createSound}=await import('/src/game/audio.js')
    async function render(burst){
      const context=new OfflineAudioContext(1,48000,48000)
      window.AudioContext=function(){return context}
      const sound=createSound()
      sound.unlock()
      sound.update({phase:'live',vx:3.4,vy:0})
      if(burst){
        for(let i=0;i<24;i++)sound.play('rail',1.4)
        for(let i=0;i<4;i++)sound.play('bumper',i)
        sound.play('flip')
        sound.play('flip')
        sound.play('sling')
      }
      const data=(await context.startRendering()).getChannelData(0)
      return {
        peak:data.reduce((max,v)=>Math.max(max,Math.abs(v)),0),
        clipped:data.reduce((n,v)=>n+Number(Math.abs(v)>=1),0),
        rms:Math.sqrt(data.reduce((sum,v)=>sum+v*v,0)/data.length)
      }
    }
    return {burst:await render(true),rolling:await render(false)}
  })
  console.log(result)
  assert.ok(result.burst.peak<.95&&result.burst.peak>.05)
  assert.ok(result.rolling.rms>0&&result.rolling.rms<.006)
} finally {await browser.close()}
