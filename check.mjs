import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
  const p=await browser.newPage({viewport:{width:1024,height:720},hasTouch:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error') errors.push(m.text().slice(0,160))})
  await p.addInitScript(()=>{
    const connect=AudioNode.prototype.connect
    AudioNode.prototype.connect=function(node,...rest){
      if(node===this.context.destination){
        const meter=this.context.createAnalyser()
        connect.call(this,meter)
        const samples=new Float32Array(meter.fftSize)
        window.peak=0
        setInterval(()=>{
          meter.getFloatTimeDomainData(samples)
          window.peak=Math.max(window.peak,...samples)
        },15)
      }
      return connect.call(this,node,...rest)
    }
  })
  await p.goto(process.env.GAME_URL || 'http://127.0.0.1:5173')
  await p.waitForFunction(()=>document.querySelector('#stats').innerText.includes('Balls'))
  const scored=()=>p.waitForFunction(()=>Number(document.querySelector('strong').textContent)>0)
  await p.mouse.move(780,480)
  await p.mouse.down()
  await p.mouse.move(780,523)
  await p.waitForFunction(()=>document.querySelector('nav button:nth-child(2)').textContent==='Release 50%')
  await p.mouse.up()
  await p.waitForFunction(()=>document.querySelector('nav button:nth-child(2)').textContent==='Pause')
  await p.keyboard.press('r')
  await p.keyboard.down('Space')
  await p.getByText('Release 100%',{exact:true}).first().waitFor({state:'attached'})
  await p.screenshot({path:'plunger-check.png'})
  await p.keyboard.up('Space')
  await p.waitForFunction(()=>window.peak>.001)
  await p.locator('#mute').tap()
  assert.equal(await p.locator('#mute').innerText(),'Sound off')
  await p.keyboard.press('m')
  await p.keyboard.press('r')
  await p.keyboard.press('Space')
  await scored()
  await p.keyboard.down('ArrowLeft')
  await p.waitForTimeout(200)
  await p.keyboard.press('KeyP')
  await p.getByText('Paused',{exact:true}).waitFor()
  await p.screenshot({path:'game-check.png'})
  await p.keyboard.up('ArrowLeft')
  await p.setViewportSize({width:390,height:844})
  await p.keyboard.press('r')
  await p.waitForFunction(()=>document.querySelector('strong').textContent==='0000000')
  assert.match(await p.locator('#stats').innerText(),/Balls 3.*0\/3/)
  await p.waitForTimeout(1600)
  await p.screenshot({path:'mobile-check.png'})
  await p.locator('nav').getByText('Launch').tap()
  await scored()
  await p.locator('nav').getByText('Pause').tap()
  await p.getByText('Paused',{exact:true}).waitFor()
  assert.deepEqual(errors,[])
  console.log('Desktop launch, score, pause, restart and phone-sized touch launch, score and pause passed.')
}finally{await browser.close()}
