import {createRoot} from 'react-dom/client'
import {useEffect,useMemo,useRef} from 'react'
import {Canvas,useFrame} from '@react-three/fiber'
import {createSplashes} from './game/splashes'
import {createCameraRig} from './game/camera'
import {NoToneMapping} from 'three'
import {ready,createGame} from './game/physics'
import {buildWorld} from './game/world'

const $=s=>document.querySelector(s)
const canvas=$('#game')
import {createSound} from './game/audio'
let g,audio
function restart(){
  g?.dispose()
  g=createGame(audio.play)
}
function init(){
const buttons=[...document.querySelectorAll('footer button')]
const mute=$('#mute')
function toggleMute(){
  audio.unlock()
  const muted=audio.mute()
  mute.textContent=muted?'Sound off':'Sound on'
  mute.setAttribute('aria-pressed',String(muted))
}
mute.onclick=toggleMute
function pause(){
  g.cancel()
  g.paused=!g.paused
  g.keys.fill(false)
}
function pointer(e,flip){
  e.preventDefault()
  audio.unlock()
  if(g.phase==='over')return restart()
  if(g.paused)return pause()
  const el=e.currentTarget
  const launch=flip===undefined&&g.phase==='ready'
  if(launch){
    if(!g.begin())return
  }else if(flip===undefined)return pause()
  else g.keys[flip]=true
  const game=g,origin=e.clientY
  el.setPointerCapture(e.pointerId)
  function move(ev){
    if(ev.pointerId!==e.pointerId||!launch||!game.charging)return
    const delta=ev.clientY-origin
    if(delta>5||game.drag!==null)game.drag=Math.min(1,Math.max(0,delta/Math.max(22,Math.min(100,innerHeight*.12,(innerHeight-origin)*.8))))
  }
  function end(ev){
    if(ev.pointerId!==e.pointerId)return
    el.removeEventListener('pointermove',move)
    for(const name of ['pointerup','pointercancel','lostpointercapture'])el.removeEventListener(name,end)
    if(game!==g)return
    if(launch){
      if(ev.type==='pointerup')game.release()
      else game.cancel()
    }else g.keys[flip]=false
  }
  el.addEventListener('pointermove',move)
  for(const name of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(name,end)
}
buttons.forEach((b,i)=>b.onpointerdown=e=>pointer(e,i%2===0?undefined:i===1?0:1))
function key(e){
  const down=e.type==='keydown'
  if(down&&!e.repeat)audio.unlock()
  const i=['ArrowLeft','ArrowRight','KeyA','KeyD'].indexOf(e.code)
  if(i>=0)g.keys[i%2]=down
  if(e.code==='Space'){
    e.preventDefault()
    if(e.repeat)return
    if(!down)return g.release()
    if(g.phase==='over')restart()
    else if(g.paused)pause()
    else g.begin()
  }
  if(!down||e.repeat)return
  if(e.code==='KeyM')toggleMute()
  if(e.code==='KeyP'&&g.phase!=='over')pause()
  if(e.code==='KeyR')restart()
}
window.onkeydown=window.onkeyup=key
window.onblur=()=>{
  g.cancel()
  g.keys.fill(false)
  if(['live','launch','tube'].includes(g.phase))g.paused=true
  audio.update(g)
}
canvas.onpointerdown=e=>pointer(e,g.phase==='ready'?undefined:Number(e.clientX>innerWidth/2))
let previous=''
function hud(){
  const label=g.phase==='over'?'Play again':g.paused?'Resume':g.charging?'Release '+Math.round(g.pull*100)+'%':g.phase==='ready'?'Launch':'Pause'
  const stats='Balls '+g.lives+'　•　Aliens '+[1,2,4].filter(i=>g.lights&i).length+'/3　•　'+g.mult+'×'
  const id=stats+label+g.score
  if(previous!==id){
    $('strong').textContent=String(g.score).padStart(7,'0')
    $('#stats').textContent=stats
    $('footer p').textContent=g.phase==='over'?'Game over':g.paused?'Paused':g.charging?'Release to shoot':g.lights===7?'Shoot the pink tube!':'Light all three aliens'
    buttons[0].textContent=buttons[2].textContent=label
    previous=id
  }
}

  return hud
}
function Stage(){
  const world=useMemo(buildWorld,[])
  const hud=useRef(null)
  const time=useRef(0)
  const splashes=useMemo(()=>createSplashes($("#splashes")),[])
  const frame=useMemo(createCameraRig,[])
  useEffect(()=>{
    audio=createSound()
    restart()
    hud.current=init()
    document.querySelectorAll('footer button').forEach(b=>b.disabled=false)
    return ()=>{
      window.onkeydown=window.onkeyup=window.onblur=canvas.onpointerdown=null
      document.querySelectorAll('footer button').forEach(b=>{b.onclick=b.onpointerdown=b.onlostpointercapture=null})
      $('#mute').onclick=null
      audio.dispose()
      world.dispose()
      g.dispose()
      g=null
    }
  },[world])
  useFrame(({camera,size},delta)=>{
    if(!g)return
    const dt=Math.min(delta,.1)
    g.advance(dt)
    audio.update(g)
    if(!g.paused)time.current+=dt
    frame(camera,size.width/size.height,g,dt)
    world.update(g,time.current)
    splashes(camera,size,g)
    hud.current()
  })
  return <>
    <color attach="background" args={['#123998']}/>
    <fog attach="fog" args={['#3965d9',34,64]}/>
    <hemisphereLight args={['#fff5ff','#b48eff',1.85]}/>
    <directionalLight position={[-5,9,5]} intensity={2.1}/>
    <directionalLight position={[6,4,-6]} color="#ff88db" intensity={1.6}/>
    <primitive object={world.root}/>
  </>
}
const root=createRoot(canvas)
ready.then(()=>root.render(<Canvas dpr={[1,1.5]} gl={{antialias:true,toneMapping:NoToneMapping}}
  camera={{position:[5,4.7,19.7],fov:43,near:.1,far:100}}
  fallback={<p>WebGL 2 is required. Enable hardware acceleration to play.</p>}>
  <Stage/>
</Canvas>)).catch(()=>root.render(<p>Could not load the physics engine. Reload to try again.</p>))
if(import.meta.hot)import.meta.hot.dispose(()=>root.unmount())
