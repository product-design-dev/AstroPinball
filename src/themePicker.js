import {themes} from './game/themes'
import {paintFinish} from './game/finishes'

export function mountPicker(progress,onSelect){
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
    c.scale(38,38);c.translate(-1.81,-10.04)
    paintFinish(c,t)
    b.append(canvas)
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
