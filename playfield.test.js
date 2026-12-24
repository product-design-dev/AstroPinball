import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createPlayfield} from './src/game/playfield.js'
import {ready} from './src/game/physics.js'
await ready

function table(){
  const root=new T.Group()
  // Only the lamp buffer is needed for these tests, no browser canvas.
  const paint=new Proxy({createRadialGradient:()=>({addColorStop(){}}),createLinearGradient:()=>({addColorStop(){}})},{
    get:(obj,key)=>obj[key]??(()=>{})
  })
  const update=createPlayfield(root,paint)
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

test('each alien lights a separate mission insert',()=>{
  const frame=table()
  const indicators=lights=>frame(0,{lights}).slice(-9)
  const off=indicators(0)
  for(let i=0;i<3;i++){
    const lit=indicators(1<<i)
    for(let j=0;j<3;j++)assert.equal(lit[j*3]>off[j*3],i===j)
  }
})
