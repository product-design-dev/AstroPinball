import {moonPose} from './src/game/moonDisplay.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createPlayfield} from './src/game/playfield.js'
import {allThemes as themes} from './src/game/themes.js'
import {paintFinish} from './src/game/finishes.js'
import {ready} from './src/game/physics.js'
await ready

function mockPaint(){
  // Only the lamp buffer is needed for these tests, no browser canvas.
  return new Proxy({createRadialGradient:()=>({addColorStop(){}}),createLinearGradient:()=>({addColorStop(){}})},{
    get:(obj,key)=>obj[key]??(()=>{})
  })
}

function table(theme){
  const root=new T.Group()
  const update=createPlayfield(root,mockPaint(),theme)
  const game={score:0,phase:'live',flash:[0,0,0,0],mult:1,lights:0}
  return (time,changes={})=>{
    update(Object.assign(game,changes),time,true)
    const values=root.children[0].instanceColor.array
    assert.ok(values.every(Number.isFinite))
    return values.slice()
  }
}

test('milestone shows animate, expire and clear on restart',()=>{
  for(const [score,duration] of [[1000,.85],[5000,1.7],[10000,2.55],[25000,3.4]]){
    const frame=table(),base=table()
    frame(0,{score})
    assert.notDeepEqual(frame(duration-.2),base(duration-.2))
    assert.deepEqual(frame(duration+.1),base(duration+.1))
    frame(5,{score:score+1000})
    assert.deepEqual(frame(5.2,{score:0}),base(5.2))
  }
})

test('hit pulse continues after the bumper stops flashing and pause holds the frame',()=>{
  const frame=table(),base=table()
  frame(0,{flash:[.24,0,0,0]})
  const wave=frame(.5,{flash:[0,0,0,0]})
  assert.notDeepEqual(wave,base(.5))
  assert.deepEqual(frame(.5,{paused:true}),wave)
  assert.deepEqual(frame(2,{paused:false}),base(2))
})

test('Halo shows alien progress on three arcs with the center clear',()=>{
  const halo=themes.find(t=>t.id==='halo')
  const lights=paintFinish(mockPaint(),halo)
  assert.equal(lights.length,32)
  assert.ok(lights.every(light=>light.kind==='orbit'))
  const frame=table(halo)
  const ring=lights=>frame(0,{lights}).slice(-96)
  const off=ring(0)
  const arcs=[ring(1),ring(2),ring(4)]
  for(let i=0;i<32;i++){
    const lit=arcs.map(arc=>arc[i*3]>off[i*3])
    assert.equal(lit.filter(Boolean).length,1)
    if(i===16)assert.ok(lit[0])
    if(i===0)assert.ok(lit[1])
    if(i===8)assert.ok(lit[2])
  }
})

for(const theme of themes.filter(t=>['orbit','loop'].includes(t.id)))test(theme.name+' lights a separate mission insert for each alien',()=>{
  const frame=table(theme)
  const indicators=lights=>frame(0,{lights}).slice(-9)
  const off=indicators(0)
  for(let i=0;i<3;i++){
    const lit=indicators(1<<i)
    for(let j=0;j<3;j++)assert.equal(lit[j*3]>off[j*3],i===j)
  }
})

test('milestone lights chase from both flippers toward the upper lanes',()=>{
  const frame=table()
  const rowLength=17
  for(const index of [0,4,16]){
    const colors=frame(index/30,{score:1000})
    for(const start of [0,rowLength]){
      const reds=Array.from({length:rowLength},(_,i)=>colors[3*(start+i)])
      assert.equal(reds.indexOf(Math.max(...reds)),index)
    }
  }
})

test('board dots stay saturated during alien hits, charging and milestones',()=>{
  for(const theme of themes){
    const frame=table(theme)
    for(const changes of [{phase:'ready',charging:true,pull:1},
      {phase:'live',lights:1,flash:[.24,0,0,0]},
      {phase:'tube',lights:7,mult:2,score:25000}]){
      for(const time of [0,.25,.75,1.5]){
        const rgb=frame(time,changes)
        for(let i=0;i<rgb.length;i+=3){
          assert.ok(rgb[i+1]<=.1*Math.max(rgb[i],rgb[i+2]))
        }
      }
    }
  }
})

test('each alien and planet ring flashes independently and returns to lavender',()=>{
  const root=new T.Group()
  const update=createPlayfield(root,mockPaint(),themes[0])
  const rings=root.children.find(o=>o.geometry.type==='RingGeometry')
  assert.equal(rings.count,4)
  const g={score:0,phase:'live',flash:[0,0,0,0],mult:1,lights:0}
  for(let hit=0;hit<=4;hit++){
    g.flash=g.flash.map((_,i)=>i===hit?.24:0)
    update(g,hit,true)
    for(let i=0;i<4;i++){
      const color=new T.Color()
      rings.getColorAt(i,color)
      assert.equal(color.getStyle(),new T.Color(themes[0].ink[i===hit?0:1]).getStyle())
    }
  }
})

test('Cosmic Circuit keeps only the Halo and tunnel arrows as lighted inlays',()=>{
  const theme=themes.find(t=>t.id==='cosmic-circuit')
  const frame=table(theme)
  const idle=frame(0)
  const progress=frame(0,{lights:1})
  assert.notDeepEqual(progress.slice(-96),idle.slice(-96))
  const inlays=paintFinish(mockPaint(),theme)
  assert.equal(inlays.filter(l=>l.kind==='orbit').length,32)
  const arrows=inlays.filter(l=>l.kind==='tube')
  assert.deepEqual([...new Set(arrows.map(l=>l.index))],[0,1,2])
  assert.equal(inlays.length,32+arrows.length)
})

test('center Moon wakes by score and stays awake across jackpots and drains',()=>{
  const sample=moonPose()
  const g={phase:'live',score:0,lights:7,awards:[]}
  const sleep=sample(g,0)
  g.score=999
  assert.deepEqual(sample(g,1),sleep)
  g.phase='between'
  sample(g,2)
  assert.deepEqual(sample(g,2.4),sleep)
  g.phase='live'
  g.score=1000
  const peek=sample(g,3)
  assert.ok(peek[0]>0 && peek[1]===0)
  g.score=2499
  assert.equal(sample(g,4)[1],0)
  g.score=2500
  const curious=sample(g,5)
  assert.ok(curious[1]>0 && curious[1]<1)
  g.score=4999
  assert.deepEqual(sample(g,6),curious)
  g.score=5000
  assert.equal(sample(g,7)[2],1)
  Object.assign(g,{phase:'tube',score:10000,lights:0,awards:[{points:5000}]})
  sample(g,8)
  g.phase='live';g.awards=[]
  assert.equal(sample(g,9)[4],1)
  assert.equal(sample(g,10)[2],1)
  g.phase='between'
  sample(g,11)
  assert.ok(sample(g,11.4)[3]>.9)
  g.phase='ready'
  assert.equal(sample(g,12)[2],1)
  g.phase='over'
  sample(g,13)
  assert.deepEqual(sample(g,15),sleep)
})

test('Cosmic Circuit arrows chase from the bottom toward the tunnel when awake',()=>{
  const theme=themes.find(t=>t.id==='cosmic-circuit')
  const frame=table(theme)
  const inlays=paintFinish(mockPaint(),theme)
  const arrows=[0,1,2].map(i=>inlays.find(l=>l.kind==='tube'&&l.index===i))
  assert.ok(arrows.every(l=>l.x===arrows[0].x))
  assert.ok(arrows[0].y<arrows[1].y&&arrows[1].y<arrows[2].y)
  const levels=(time,lights)=>{
    const values=frame(time,{lights}).slice(-3*inlays.length)
    return arrows.map(l=>values[3*inlays.indexOf(l)])
  }
  assert.deepEqual(levels(0,0),[0,0,0])
  for(const i of [2,1,0]){
    const red=levels((3-i)*Math.PI/9,7)
    assert.equal(red.indexOf(Math.max(...red)),i)
  }
})

test('Moon follows the ball as soon as both eyes open',()=>{
  const sample=moonPose()
  const g={phase:'live',score:1000,x:.82,y:1.2,awards:[]}
  sample(g,0)
  assert.deepEqual(sample(g,1).slice(5),[0,0])
  g.score=2500
  assert.ok(sample(g,1.2)[5]>.08)
  g.x=.06
  assert.ok(sample(g,1.4)[5]<-.08)
})

test('awake Moon tracks smoothly, blinks and resets for a new game',()=>{
  const sample=moonPose()
  const g={phase:'live',score:2500,x:.82,y:.5,awards:[]}
  assert.deepEqual(sample(g,0).slice(5),[0,0])
  g.score=5000
  sample(g,1)
  const right=sample(g,2)
  assert.ok(right[5]>0 && right[6]<0)
  g.x=.1;g.y=1.5
  assert.ok(sample(g,2.01)[5]>0)
  const left=sample(g,3)
  assert.ok(left[5]<0 && left[6]>0)
  assert.deepEqual(sample(g,4.09).slice(0,3),[0,0,1])
  assert.deepEqual(sample(g,4.25).slice(0,3),[1,1,1])
  assert.deepEqual(sample({...g,phase:'ready',score:0},0),[0,0,0,0,0,0,0])
})
