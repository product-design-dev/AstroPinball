// Surface colors vary independently from the cast and interactive hardware.
export const allThemes=['Halo','Orbit','Loop','Cosmic Circuit'].map(name=>({
  id:name.toLowerCase().replace(' ','-'),name,...(name==='Halo'||name==='Cosmic Circuit'
    ? {rail:0x996aff,glow:0x9153ff,
       base:['#2a1b56','#211637','#140a30','#21123f'],specularIntensity:.22,
       panels:[0x33265c,0x1b103c],apron:0xad97df}
    : {rail:0xe6bbff,base:['#302363','#1d1549','#100c36','#221747']}),
  ink:['#ff509d','#ad8aff','#ffeaff']
}))

// Restore the picker by switching this export back to allThemes.
// export const themes=allThemes
export const themes=allThemes.filter(t=>t.id==='cosmic-circuit')

export function themeProgress(storage,catalog=themes){
  const key='astro-pinball-themes'
  let data={},best=0
  try{
    best=Number(storage.getItem('astro-pinball-best'))||0
    data=JSON.parse(storage.getItem(key))||{}
  }catch{}
  let score=Math.max(best,Number(data.score)||0)
  let wakes=Number.isSafeInteger(data.wakes)?Math.max(0,data.wakes):0
  const available=t=>score>=(t.score||0)&&wakes>=(t.wakes||0)
  let selected=catalog.find(t=>t.id===data.selected&&available(t))||catalog[0]
  function save(){
    try{storage.setItem(key,JSON.stringify({score,wakes,selected:catalog.length===1&&data.selected ? data.selected : selected.id}))}catch{}
  }
  return {
    get selected(){return selected},
    available,
    goal(t){
      return t.wakes?'Wake the Moon · '+wakes+' / '+t.wakes:
        'Score '+t.score.toLocaleString('en-US')+' in one game'
    },
    choose(theme){
      if(!available(theme))return false
      selected=theme
      save()
      return true
    },
    record(points,newWakes=0){
      const locked=catalog.filter(t=>!available(t))
      score=Math.max(points,score)
      wakes+=newWakes
      const earned=locked.filter(available)
      if(newWakes||earned.length)save()
      return earned
    }
  }
}
