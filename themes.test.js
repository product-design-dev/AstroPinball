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
test('Retro starts selected and locked themes cannot replace a saved selection',()=>{
  const storage=memory()
  const progress=themeProgress(storage)
  assert.equal(progress.selected.id,'retro')
  assert.deepEqual(ids(themes.filter(progress.available)),['retro','pearl','solar'])
  assert.ok(progress.choose(themes.find(t=>t.id==='solar')))
  assert.equal(progress.choose(themes.find(t=>t.id==='eclipse')),false)
  assert.equal(themeProgress(storage).selected.id,'solar')
})
test('score goals use one game, honor prior bests, and unlock once',()=>{
  const storage=memory()
  let p=themeProgress(storage)
  assert.deepEqual(p.record(9999,0),[])
  assert.deepEqual(p.record(9999,0),[])
  assert.deepEqual(ids(p.record(10000,0)),['eclipse'])
  p=themeProgress(storage)
  assert.deepEqual(p.record(24999,0),[])
  assert.deepEqual(ids(p.record(25000,0)),['synthwave'])
  assert.deepEqual(p.record(25000,0),[])
  const old=memory()
  old.setItem('astro-pinball-best','27000')
  assert.ok(themeProgress(old).available(themes.find(t=>t.id==='synthwave')))
})
test('Bubblegum unlocks on the fifth wake across sessions',()=>{
  const storage=memory()
  assert.deepEqual(themeProgress(storage).record(0,4),[])
  assert.deepEqual(ids(themeProgress(storage).record(0,1)),['bubblegum'])
  assert.deepEqual(themeProgress(storage).record(0,1),[])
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
  const p=themeProgress()
  assert.deepEqual(ids(p.record(25000,5)),['eclipse','bubblegum','synthwave'])
})
