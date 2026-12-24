import {paintMoon} from './game/moonDisplay'
import {haloCenter} from './game/haloMark'
import {themes} from './game/themes'
import {paintFinish} from './game/finishes'

export function mountPicker(progress,onSelect){
  if(themes.length<2)return
  const tray=document.querySelector('#swatches')
  const label=document.querySelector('#themeName')
  const hint=document.querySelector('#themeHint')
  function describe(t){
    label.textContent=t.name
    hint.textContent=progress.available(t)?(t===progress.selected?'Selected':'Choose theme'):progress.goal(t)
  }
  const buttons=themes.map(t=>{
    const b=document.createElement('button')
    b.type='button'
    const canvas=document.createElement('canvas')
    canvas.width=200;canvas.height=176
    const c=canvas.getContext('2d')
    c.translate(100,88);c.scale(32,32);c.translate(-4.44,-11.8)
    paintFinish(c,t)
    if(t.id==='cosmic-circuit'){
      c.translate(haloCenter.x,haloCenter.y);c.scale(1.3,1.3)
      paintMoon(c)
    }
    b.append(canvas,t.name)
    b.onfocus=b.onmouseenter=()=>describe(t)
    b.onclick=()=>{
      if(progress.choose(t)){
        onSelect(t)
        refresh()
      }
      describe(t)
    }
    return b
  })
  function refresh(){
    buttons.forEach((b,i)=>{
      const t=themes[i],locked=!progress.available(t)
      b.setAttribute('aria-label',t.name+(locked?' · '+progress.goal(t):''))
      b.setAttribute('aria-disabled',String(locked))
      b.setAttribute('aria-pressed',String(t===progress.selected))
    })
    describe(progress.selected)
  }
  tray.replaceChildren(...buttons)
  tray.onmouseleave=()=>describe(progress.selected)
  tray.onfocusout=()=>describe(progress.selected)
  refresh()
  return refresh
}
