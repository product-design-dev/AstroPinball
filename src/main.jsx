import {themes,themeProgress} from './game/themes'
import {mountPicker} from './themePicker'
import {createRoot} from 'react-dom/client'
import {Component,useEffect,useMemo,useRef,useState} from 'react'
import {Canvas,useFrame} from '@react-three/fiber'
import {createSplashes} from './game/splashes'
import {createCameraRig} from './game/camera'
import {NoToneMapping} from 'three'
import {ready,createGame,nextExtraBall} from './game/physics'
import {buildWorld} from './game/world'

const $=s=>document.querySelector(s)
const canvas=$('#game')
const loading=$('#loading')
function loadFailed(message){
  $('#loadError span').textContent=message
  loading.hidden=false
  $('main').inert=true
  loading.classList.add('failed')
}
function GraphicsError(){
  useEffect(()=>loadFailed('Enable WebGL 2 and hardware acceleration to play.'),[])
  return null
}
class GameBoundary extends Component{
  state={failed:false}
  static getDerivedStateFromError(){return {failed:true}}
  render(){return this.state.failed?<GraphicsError/>:this.props.children}
}
import {createSound} from './game/audio'
let storage
try{storage=window.localStorage}catch{}
const progress=themeProgress(storage)
let g,audio,previewing=false
let countedWakes=0,earned=[],unlockTimer
function restart(){
  countedWakes=0
  earned=[]
  clearTimeout(unlockTimer)
  $('#unlock').hidden=true
  g?.dispose()
  g=createGame(audio.play)
}
function init(setTheme){
const helpCard=$('#helpCard')
const openHelp=$('#openHelp')
const tabs=Array.from(helpCard.querySelectorAll('[role=tab]'))
function selectHelpTab(selected){
  for(const tab of tabs){
    const active=tab===selected
    tab.tabIndex=active?0:-1
    tab.setAttribute('aria-selected',String(active))
    document.getElementById(tab.getAttribute('aria-controls')).setAttribute('aria-hidden',String(!active))
  }
}
for(const tab of tabs){
  tab.onclick=e=>{
    selectHelpTab(tab)
    if(e.detail)tab.blur()
  }
  tab.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return
    e.preventDefault()
    e.stopPropagation()
    const next=e.key==='Home'?tabs[0]:e.key==='End'?tabs[1]:tabs.find(t=>t!==tab)
    selectHelpTab(next)
    next.focus()
  }
}
function showHelp(visible){
  if(visible){
    selectHelpTab(tabs[0])
    helpCard.scrollTop=0
  }
  helpCard.hidden=!visible
  openHelp.setAttribute('aria-expanded',String(visible))
}
openHelp.onclick=e=>{
  showHelp(helpCard.hidden)
  if(e.detail)openHelp.blur()
}
$('#closeHelp').onclick=()=>showHelp(false)
const contact=$('.contact button')
const notice=$('.contact [role="status"]')
const promptText=notice.textContent
let copyTimer
contact.onclick=async()=>{
  clearTimeout(copyTimer)
  notice.classList.remove('copied')
  try{
    await navigator.clipboard.writeText(contact.textContent)
    notice.textContent='Copied!'
    notice.classList.add('copied')
  }catch{
    window.getSelection()?.selectAllChildren(contact)
    notice.textContent='Copy email manually'
  }
  copyTimer=setTimeout(()=>{
    notice.classList.remove('copied')
    notice.textContent=promptText
  },2000)
}
const panel=$('#themePanel')
const palette=$('#chooseTheme')
palette.hidden=$('#themes').hidden=themes.length<2
const refreshThemes=mountPicker(progress,t=>{
  if(panel.open)setTheme(t)
})
let resumeGame=false
if(!palette.hidden)palette.onclick=()=>{
  resumeGame=!g.paused&&g.phase!=='over'
  if(resumeGame)pause()
  refreshThemes()
  panel.showModal()
  $('#swatches [aria-pressed=true]').focus()
}
$('#closeThemes').onclick=()=>panel.close()
panel.onclick=e=>{
  if(e.target!==panel)return
  const rect=panel.getBoundingClientRect()
  if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)panel.close()
}
panel.onclose=()=>{
  if(resumeGame&&g.paused)pause()
  resumeGame=false
  palette.blur()
}
const buttons=[...document.querySelectorAll('footer button')]
const mute=$('#mute')
const music=$('#music')
const radio=$('#radio')
const track=$('#track')
const preview=$('#preview')
function station(){
  if(track.textContent!==audio.track.name)track.textContent=audio.track.name
}
station()
function skipSong(step){
  audio.skip(step)
  if(!$('#intro').hidden&&!previewing)preview.click()
  station()
}
for(const [id,step] of [['#prevSong',-1],['#nextSong',1]]){
  const button=$(id)
  button.disabled=false
  button.onclick=e=>{
    skipSong(step)
    if(e.detail)button.blur()
  }
}
previewing=false
preview.disabled=false
preview.onclick=()=>{
  audio.unlock()
  if(!previewing&&music.getAttribute('aria-pressed')==='true')toggleMusic()
  previewing=!previewing
  preview.textContent=previewing?'♫ Stop preview':'♫ Preview music'
}
function showMusicMute(muted){
  music.setAttribute('aria-label',muted?'Unmute music':'Mute music')
  music.setAttribute('aria-pressed',String(muted))
}
showMusicMute(audio.musicMuted)
function toggleMusic(){
  audio.unlock()
  showMusicMute(audio.muteMusic())
}
music.onclick=e=>{
  toggleMusic()
  if(e.detail)music.blur()
}
const start=$('#start')
start.disabled=false
start.textContent='Play'
function showBoard(){
  setTheme(progress.selected)
  panel.append($('#themes'))
  $('#intro').hidden=true
  preview.hidden=true
  track.replaceWith(music)
  music.append(track)
  mute.before(radio)
  $('#hud').hidden=false
  start.blur()
}
function begin(){
  audio.unlock()
  showBoard()
}
start.onclick=begin
// Retain the title screen for future level selection.
if(new URLSearchParams(location.search).get('intro')==='1')$('#intro').hidden=false
else showBoard()
$('#replay').onclick=restart
let best=0
try{best=Number(localStorage.getItem('astro-pinball-best'))||0}catch{}
function showResult(){
  const over=g.phase==='over'
  const ending=over||g.phase==='between'
  $('#hud').classList.toggle('finished',ending)
  $('#result').hidden=!ending
  if(!ending)return
  $('#result').classList.toggle('game-over',over)
  $('#result h2').textContent=over?'GAME OVER':g.banked?'EXTRA BALL':'BALL '+(g.ballNumber+1)+' OF 3'
  $('#round').textContent=over?'FINAL SCORE':'CURRENT SCORE'
  $('#total').textContent=g.score.toLocaleString('en-US')
  $('#total').classList.toggle('long-score',g.score>=1000000)
  $('#best').hidden=!over
  $('#replay').hidden=!over
  $('#earned').textContent=over&&earned.length?'Unlocked · '+earned.join(' · '):''
  if(over){
    const record=g.score>best
    $('#best').classList.toggle('record',record)
    if(record){
      best=g.score
      try{localStorage.setItem('astro-pinball-best',String(best))}catch{}
    }
    $('#best').textContent=(record?'New personal best!':'Personal best · '+best.toLocaleString('en-US'))

  }
}
function showMasterMute(muted){
  mute.setAttribute('aria-label',muted?'Unmute all audio':'Mute all audio')
  mute.setAttribute('aria-pressed',String(muted))
}
showMasterMute(audio.masterMuted)
mute.onclick=toggleMute
function toggleMute(){
  audio.unlock()
  showMasterMute(audio.mute())
}
function pause(){
  g.cancel()
  g.paused=!g.paused
  g.keys.fill(false)
}
function pointer(e,flip){
  showHelp(false)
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
  if(panel.open)return
  const down=e.type==='keydown'
  if(e.target.closest?.('#swatches, #chooseTheme, #radio, #help')&&['Enter','Space'].includes(e.code))return
  if(['BracketLeft','BracketRight'].includes(e.code)){
    if(down&&!e.repeat&&g.phase!=='over')skipSong(e.code==='BracketLeft'?-1:1)
    return
  }
  if(!$('#intro').hidden){
    if(!down||e.repeat||!['Space','Enter'].includes(e.code))return
    e.preventDefault()
    begin()
    if(e.code==='Enter')return
  }
  if(down&&!e.repeat)audio.unlock()
  if(down&&!e.repeat&&e.code==='KeyN')toggleMusic()
  if(g.phase==='between'||g.phase==='over'){
    if(down&&!e.repeat){
      if(e.code==='KeyM')toggleMute()
      if(e.code==='KeyR'||(g.phase==='over'&&['Space','Enter'].includes(e.code))){
        e.preventDefault()
        restart()
      }
    }
    return
  }
  const i=['ArrowLeft','ArrowRight','KeyA','KeyD'].indexOf(e.code)
  if(down&&(i>=0||e.code==='Space'||e.code==='Escape'))showHelp(false)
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
document.onvisibilitychange=()=>{
  if(document.hidden)audio.update({phase:'silent'})
}
window.onblur=()=>{
  if(panel.open&&g.phase!=='ready')resumeGame=false
  g.cancel()
  g.keys.fill(false)
  if(['live','launch','tube'].includes(g.phase))g.paused=true
  audio.update({phase:'silent'})
}
canvas.onpointerdown=e=>pointer(e,g.phase==='ready'?undefined:Number(e.clientX>innerWidth/2))
const scoreDisplay=$('header strong')
const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)')
let chase
let displayed=-1,target=0,from=0,changed=0
function updateScore(time){
  if(target!==g.score){
    if(g.score<target)chase?.cancel()
    else if(!reducedMotion.matches&&chase?.playState!=='running'){
      // Step between sockets so the bright bulbs stay aligned around the corners.
      chase=$('#score-chase').animate([
        {strokeDashoffset:'0',opacity:1,easing:'steps(40)'},
        {strokeDashoffset:'-40',opacity:1}
      ],{duration:780,composite:"add"})
    }
    from=g.score<target?g.score:Math.max(0,displayed)
    target=g.score
    changed=time
  }
  const remaining=reducedMotion.matches?0:Math.max(0,1-(time-changed)/.22)
  const value=target-Math.round((target-from)*remaining**3)
  if(value===displayed)return
  displayed=value
  const digits=String(value).padStart(7,'0')
  // Keep each digit in its own slot so narrow ones don't shift the score.
  if(scoreDisplay.childElementCount!==digits.length){
    scoreDisplay.replaceChildren(...Array.from(digits,()=>document.createElement('span')))
  }
  for(const [i,digit] of Array.from(digits).entries()){
    const slot=scoreDisplay.children[i]
    if(slot.textContent!==digit)slot.textContent=digit
  }
}
let previous=''
function hud(time){
  updateScore(time)
  station()
  const label=g.phase==='over'?'Play again':g.paused?'Resume':g.charging?'Release '+Math.round(g.pull*100)+'%':g.phase==='ready'?'Launch':''
  const stats=(g.extra?'Extra ball':'Ball '+g.ballNumber+'/3')+' • Aliens '+[1,2,4].filter(i=>g.lights&i).length+'/3 • '+g.mult+'×'
  const id=[stats,label,g.score,g.phase,g.banked].join("|")
  if(previous!==id){
    const unlocked=progress.record(g.score,g.wakes-countedWakes)
    countedWakes=g.wakes
    if(unlocked.length){
      const names=unlocked.map(t=>t.name)
      earned.push(...names)
      $('#unlock').textContent='Theme unlocked · '+names.join(' · ')
      $('#unlock').hidden=false
      clearTimeout(unlockTimer)
      unlockTimer=setTimeout(()=>$('#unlock').hidden=true,2800)
    }
    showResult()
    const next=nextExtraBall(g.score)
    $('#bonus').hidden=!g.banked&&(g.phase!=='ready'||!next)
    $('#bonus').textContent=g.banked?'Extra balls banked · '+g.banked:next?'Extra ball at '+next.toLocaleString('en-US'):''
    $('#stats').textContent=stats
    $('footer p').textContent=g.phase==='over'?'Game over':g.paused?'Paused':g.charging?'Release to shoot':g.lights===7?'Shoot the pink tube!':''
    buttons[0].textContent=buttons[2].textContent=label
    buttons[0].hidden=!label
    buttons[2].style.visibility=label?'visible':'hidden'
    previous=id
  }
}

  return hud
}
function Stage(){
  const [theme,setTheme]=useState(progress.selected)
  const world=useMemo(()=>buildWorld(theme),[theme])
  useEffect(()=>{
    const card=$('#helpCard')
    card.style.setProperty('--accent','#ff3979')
    card.style.setProperty('--rail','#'+theme.rail.toString(16).padStart(6,'0'))
  },[theme])
  useEffect(()=>()=>world.dispose(),[world])
  const hud=useRef(null)
  const time=useRef(0)
  const splashes=useMemo(()=>createSplashes($("#splashes")),[])
  const frame=useMemo(createCameraRig,[])
  useEffect(()=>{
    audio=createSound(storage)
    restart()
    hud.current=init(setTheme)
    // Center the 40 bulbs around the frame, including the curved corners.
    const lights=$('.score-lights')
    const alignLights=new ResizeObserver(()=>{
      const rect=lights.querySelector('.socket')
      const perimeter=rect.getTotalLength()
      if(!perimeter)return
      const topRun=rect.getBBox().width/2-parseFloat(getComputedStyle(rect).rx)
      lights.style.strokeDashoffset=String(.5-topRun*40/perimeter)
    })
    alignLights.observe(lights)
    const gestures=new AbortController()
    function tryPlayback(){
      if(!audio.running)audio.unlock()
      if(audio.running)gestures.abort()
    }
    for(const event of ['pointerdown','pointerup','click','keydown']){
      window.addEventListener(event,tryPlayback,{capture:true,signal:gestures.signal})
    }
    if($('#intro').hidden&&!audio.masterMuted&&!audio.musicMuted)tryPlayback()
    document.querySelectorAll('footer button').forEach(b=>b.disabled=false)
    return ()=>{
      alignLights.disconnect()
      gestures.abort()
      document.onvisibilitychange=null
      window.onkeydown=window.onkeyup=window.onblur=canvas.onpointerdown=null
      document.querySelectorAll('footer button').forEach(b=>{b.onclick=b.onpointerdown=b.onlostpointercapture=null})
      $('#prevSong').onclick=$('#nextSong').onclick=$('#music').onclick=$('#preview').onclick=$('#replay').onclick=$('#start').onclick=$('#mute').onclick=null
      audio.dispose()
      clearTimeout(unlockTimer)
      g.dispose()
      g=null
    }
  },[])
  useFrame(({camera,size},delta)=>{
    if(!g)return
    const dt=Math.min(delta,.1)
    g.advance(dt)
    audio.update(document.hidden?{phase:'silent'}:$('#intro').hidden?g:{phase:previewing?'intro':'silent'})
    if(!g.paused)time.current+=dt
    frame(camera,size.width/size.height,g,$("#intro").hidden?dt:0)
    world.update(g,time.current,camera,$("#intro").hidden)
    splashes(camera,size,g)
    hud.current(time.current)
    if(!loading.hidden){
      loading.hidden=true
      $('main').inert=false
    }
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
// The playfield lettering is painted once when the world is built.
const lettering=document.fonts.load('800 16px Orbitron').catch(()=>[])
Promise.all([ready,lettering]).then(()=>root.render(<GameBoundary><Canvas dpr={[1,1.5]} gl={{antialias:true,toneMapping:NoToneMapping}}
  camera={{position:[5,4.7,19.7],fov:43,near:.1,far:100}}>
  <Stage/>
</Canvas></GameBoundary>)).catch(()=>loadFailed('Could not load the physics engine.'))
if(import.meta.hot)import.meta.hot.dispose(()=>root.unmount())
