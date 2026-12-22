import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,ready} from './src/game/physics.js'
await ready

test('launch lights A across render rates',()=>{
  for(const fps of [30,60,120]){
    const g=createGame()
    g.launch()
    for(let i=0;i<fps;i++)g.advance(1/fps)
    assert.equal(g.score,100)
    assert.equal(g.lights,1)
  }
})
test('timed left flip sends the ball back up the table',()=>{
  const g=createGame()
  Object.assign(g,{phase:'live',x:.36,y:1.53,vx:0,vy:1})
  g.keys[0]=true
  g.advance(.1)
  assert.ok(g.vy < -2)
})
test('three drains end play',()=>{
  const g=createGame()
  for(let i=0;i<3;i++){
    g.launch()
    for(let j=0;j<65;j++)g.advance(.1)
    assert.equal(g.lives,2-i)
  }
  assert.equal(g.phase,'over')
})
test('lit tube pays once and returns the ball',()=>{
  const g=createGame()
  Object.assign(g,{phase:'live',lights:7,mult:2,x:.704,y:.84,vy:-1})
  for(let i=0;i<10;i++)g.advance(.1)
  assert.equal(g.score,10000)
  assert.equal(g.lights,0)
  assert.equal(g.mult,1)
  assert.equal(g.phase,'live')
})

test('simultaneous holds and pause freeze the flippers and the launch',()=>{
  const g=createGame()
  g.launch()
  g.keys.fill(true)
  g.advance(.1)
  assert.deepEqual(g.angles,[-.58,-.58])
  g.paused=true
  const y=g.y
  g.keys.fill(false)
  g.advance(.1)
  assert.equal(g.y,y)
  assert.deepEqual(g.angles,[-.58,-.58])
  g.paused=false
  g.advance(.1)
  assert.ok(g.y<y && g.angles[0]>0)
  g.dispose()
})

test('full pull compresses, releases and recoils once',()=>{
  const events=[]
  const g=createGame(kind=>events.push(kind))
  g.begin()
  for(let i=0;i<10;i++)g.advance(.1)
  assert.equal(g.pull,1)
  assert.ok(Math.abs(g.y-1.55)<.001)
  g.release()
  g.release()
  g.advance(.1)
  assert.ok(g.pull<.05 && g.y<1.2)
  assert.equal(events.filter(e=>e==='launch').length,1)
  assert.ok(events.includes('spring'))
  g.dispose()
})
test('weak drag rolls back and can be retried without consuming a ball',()=>{
  const g=createGame()
  g.begin()
  g.drag=.11
  g.advance(.1)
  g.release()
  g.advance(.1)
  assert.ok(g.y<1.45)
  for(let i=0;i<15;i++)g.advance(.1)
  assert.equal(g.phase,'ready')
  assert.equal(g.lives,3)
  assert.ok(g.begin())
  g.cancel()
  g.release()
  assert.equal(g.phase,'ready')
  g.dispose()
})

for(const side of [0,1]){
  test('slingshot '+side+' fires once across the table on a slow face hit',()=>{
    const sounds=[]
    const g=createGame(kind=>sounds.push(kind))
    try{
      const direction=side===0?1:-1
      Object.assign(g,{phase:'live',x:side?.628:.26,y:1.28,vx:-direction*.42,vy:0})
      g.advance(.05)
      assert.ok(g.vx*direction>2)
      assert.ok(g.vy<0)
      assert.ok(g.sling[side]>0)
      assert.equal(g.sling[1-side],0)
      assert.equal(sounds.filter(kind=>kind==='sling').length,1)
      assert.equal(g.score,10)
      assert.deepEqual(g.awards.map(a=>a.points),[10])
      g.advance(.1)
      g.advance(.05)
      assert.equal(g.sling[side],0)
    }finally{g.dispose()}
  })
}

test('alien score feedback pauses and expires independently of the score',()=>{
  const g=createGame()
  try{
    g.launch()
    for(let i=0;i<10;i++)g.advance(.1)
    assert.deepEqual(g.awards.map(a=>a.points),[100])
    const age=g.awards[0].age
    g.paused=true
    g.advance(.1)
    assert.equal(g.awards[0].age,age)
    g.paused=false
    for(let i=0;i<7;i++)g.advance(.1)
    assert.ok(!g.awards.some(a=>a.points===100))
    assert.ok(g.score>=100)
  }finally{g.dispose()}
})

test('each alien fires outward on a gentle hit and only scores once',()=>{
  for(const [i,x,y,dx,dy] of [[0,.20,.608,1,0],[1,.588,.608,-1,0],[2,.394,.886,0,-1]]){
    const hits=[]
    const g=createGame((kind,id)=>{if(kind==='bumper')hits.push(id)})
    try{
      Object.assign(g,{phase:'live',x,y,vx:dx*.45,vy:dy*.45})
      g.advance(.04)
      assert.ok(-(g.vx*dx+g.vy*dy)>2.5)
      assert.deepEqual(hits,[i])
      assert.equal(g.score,100)
      assert.equal(g.lights,1<<i)
    }finally{g.dispose()}
  }
})

test('a full plunge can chain hits and still return to the flippers',()=>{
  const hits=[]
  const g=createGame((kind,id)=>{if(kind==='bumper')hits.push(id)})
  try{
    g.launch(1)
    for(let i=0;i<300;i++){
      g.advance(1/60)
      if(g.phase==='live'&&g.y>1.4)break
    }
    assert.ok(new Set(hits).size>=2)
    assert.equal(g.phase,'live')
    assert.ok(g.y>1.4)
  }finally{g.dispose()}
})

test('crossing a threshold on ball three earns another shot before game over',()=>{
  const g=createGame()
  try{
    Object.assign(g,{phase:'live',ballNumber:3,lives:1,score:4950,x:.20,y:.608,vx:.45,vy:0})
    g.advance(.04)
    assert.equal(g.score,5050)
    assert.equal(g.banked,1)
    assert.equal(g.lives,2)
    g.y=1.8
    g.advance(.02)
    assert.equal(g.phase,'between')
    g.launch()
    assert.equal(g.phase,'between')
    for(let i=0;i<19;i++)g.advance(.1)
    assert.equal(g.phase,'ready')
    assert.equal(g.extra,true)
    assert.equal(g.banked,0)
    assert.equal(g.ballNumber,3)
    assert.equal(g.score,5050)
    Object.assign(g,{phase:'live',y:1.8})
    g.advance(.02)
    assert.equal(g.phase,'over')
  }finally{g.dispose()}
})

test('double jackpot earns two bonus launches before the next numbered ball',()=>{
  const g=createGame()
  try{
    Object.assign(g,{phase:'live',lights:7,mult:2,x:.704,y:.84,vy:-1})
    g.advance(.04)
    assert.equal(g.banked,2)
    for(let i=0;i<3;i++){
      Object.assign(g,{phase:'live',y:1.8})
      for(let j=0;j<20;j++)g.advance(.1)
      assert.equal(g.extra,i<2)
      assert.equal(g.ballNumber,i<2?1:2)
      assert.equal(g.score,10000)
      assert.equal(g.lights,0)
    }
  }finally{g.dispose()}
})

test('fast return shots bounce inside the curved back rail and launch exit',()=>{
  for(const [x,y] of [[.4,.25],[.5,.25],[.58,.25],[.82,.415],[.06,.61]]){
    const g=createGame()
    try{
      Object.assign(g,{phase:'live',x,y,vx:0,vy:-3.4})
      let bounced=false
      for(let i=0;i<30;i++){
        g.advance(1/240)
        if(g.y<.5)assert.ok(Math.hypot(g.x-.5,g.y-.5)<.36,`escaped at ${g.x}, ${g.y}`)
        if(g.vy>0){bounced=true;break}
      }
      assert.ok(bounced,`no return from ${x}`)
    }finally{g.dispose()}
  }
})

test('launch exit closes after a normal serve',()=>{
  const g=createGame()
  try{
    g.launch()
    g.advance(.1)
    for(let i=0;i<240&&g.phase==='launch';i++)g.advance(1/240)
    assert.equal(g.phase,'live')
    g.advance(.08)
    Object.assign(g,{x:.056,y:.59,vx:0,vy:-3.4})
    g.advance(.04)
    assert.ok(g.y>.52&&g.vy>0)
  }finally{g.dispose()}
})

test('bonus launches cannot replenish the two awards or prevent game over',()=>{
  const g=createGame()
  try{
    for(const [ball,extra] of [[1,false],[1,true],[1,true],[2,false],[3,false]]){
      assert.equal(g.ballNumber,ball)
      assert.equal(g.extra,extra)
      Object.assign(g,{phase:'live',lights:7,mult:2,x:.704,y:.84,vx:0,vy:-1})
      g.advance(.04)
      Object.assign(g,{phase:'live',x:.444,y:1.8,vx:0,vy:0})
      for(let i=0;i<20;i++)g.advance(.1)
    }
    assert.equal(g.score,50000)
    assert.equal(g.banked,0)
    assert.equal(g.phase,'over')
  }finally{g.dispose()}
})
