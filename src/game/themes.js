// A finish only changes presentation. Levels own their own geometry and rules.
export const themes=[
  {id:'retro',name:'Retro',layout:'sprint',base:['#162757','#122553','#090f32','#20163c'],
    stripes:['#ff3373','#ff8045','#ffd069','#fff3ce'],accent:0xff3979,rail:0x69eeff,trim:0x263579,tempo:1},
  {id:'pearl',name:'Pearl',layout:'pearl',base:['#737ac4','#c6c6ea','#999ad1','#7476bc'],
    accent:0x8769fb,rail:0xe6ffff,trim:0x49457e,tempo:.92},
  {id:'solar',name:'Solar',layout:'dial',base:['#582045','#6e263a','#34142b','#1a153c'],
    accent:0xff6528,rail:0xffda78,trim:0x642447,tempo:1.05},
  {id:'eclipse',name:'Eclipse',layout:'dial',base:['#112954','#06152e','#070f26','#151431'],
    accent:0x318ee8,rail:0x78fff5,trim:0x182451,tempo:.96,score:10000},
  {id:'bubblegum',name:'Bubblegum',layout:'pearl',base:['#9264bf','#ffc0db','#d189de','#9061cb'],
    accent:0xff3492,rail:0x7dfff2,trim:0x7d399d,tempo:1.08,wakes:5},
  {id:'synthwave',name:'Synthwave',layout:'sprint',base:['#340f66','#301067','#170735','#491365'],
    stripes:['#fa2bd6','#943dff','#36e6ff','#bdfff7'],accent:0xf72bd9,rail:0x30faff,trim:0x49158d,tempo:1.12,score:25000}
]

export function themeProgress(storage){
  const key='astro-pinball-themes'
  let data={},best=0
  try{
    best=Number(storage.getItem('astro-pinball-best'))||0
    data=JSON.parse(storage.getItem(key))||{}
  }catch{}
  let score=Math.max(best,Number(data.score)||0)
  let wakes=Number.isSafeInteger(data.wakes)?Math.max(0,data.wakes):0
  const available=t=>score>=(t.score||0)&&wakes>=(t.wakes||0)
  let selected=themes.find(t=>t.id===data.selected&&available(t))||themes[0]
  function save(){
    try{storage.setItem(key,JSON.stringify({score,wakes,selected:selected.id}))}catch{}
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
      const locked=themes.filter(t=>!available(t))
      score=Math.max(points,score)
      wakes+=newWakes
      const earned=locked.filter(available)
      if(newWakes||earned.length)save()
      return earned
    }
  }
}
