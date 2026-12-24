import test from 'node:test'
import assert from 'node:assert/strict'
import {themes,themeProgress} from './src/game/themes.js'
import {createGame,ready} from './src/game/physics.js'
await ready

function memory(){
  const data=new Map()
  return {getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value)}
}
const ids=list=>list.map(t=>t.id)
test('only Cosmic Circuit is active and previous selections survive scoring',()=>{
  const storage=memory()
  assert.deepEqual(ids(themes),['cosmic-circuit'])
  assert.equal(themeProgress(storage).selected.id,'cosmic-circuit')
  for(const selected of ['halo','orbit','loop']){
    storage.setItem('astro-pinball-themes',JSON.stringify({selected,wakes:4}))
    const progress=themeProgress(storage)
    assert.equal(progress.selected.id,'cosmic-circuit')
    progress.record(500,1)
    assert.deepEqual(JSON.parse(storage.getItem('astro-pinball-themes')),{selected,wakes:5,score:500})
  }
})
// Exercise the unlock rules independently of the current all-access lineup.
const gated=storage=>themeProgress(storage,[themes[0],{id:'bronze',score:10000},{id:'wake',wakes:5},{id:'silver',score:25000}])
test('score goals use one game, honor prior bests, and unlock once',()=>{
  const storage=memory()
  let p=gated(storage)
  assert.deepEqual(p.record(9999,0),[])
  assert.deepEqual(p.record(9999,0),[])
  assert.deepEqual(ids(p.record(10000,0)),['bronze'])
  p=gated(storage)
  assert.deepEqual(p.record(24999,0),[])
  assert.deepEqual(ids(p.record(25000,0)),['silver'])
  assert.deepEqual(p.record(25000,0),[])
  const old=memory()
  old.setItem('astro-pinball-best','27000')
  assert.ok(gated(old).available({score:25000}))
})
test('A wake reward unlocks on the fifth wake across sessions',()=>{
  const storage=memory()
  assert.deepEqual(gated(storage).record(0,4),[])
  assert.deepEqual(ids(gated(storage).record(0,1)),['wake'])
  assert.deepEqual(gated(storage).record(0,1),[])
})
test('the third alien wakes the Moon only once while fully lit',()=>{
  for(const lights of [3,7]){
    const g=createGame()
    try{
      Object.assign(g,{phase:'live',lights,x:.394,y:.886,vx:0,vy:-.45})
      g.advance(.04)
      assert.equal(g.lights,7)
      assert.equal(g.wakes,lights===3?1:0)
    }finally{g.dispose()}
  }
})
test('storage restrictions still allow unlocks within a session',()=>{
  const p=gated()
  assert.deepEqual(ids(p.record(25000,5)),['bronze','wake','silver'])
})
