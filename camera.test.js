import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from 'three'
import {createCameraRig} from './src/game/camera.js'
import {createGame,ready} from './src/game/physics.js'

await ready
for(const aspect of [16/9,4/3,390/844,21/9]){
  test('ball and return flippers stay framed at aspect '+aspect,()=>{
    const camera=new PerspectiveCamera(43,aspect,.1,100)
    const frame=createCameraRig()
    const g=createGame()
    const project=(x,y,z)=>new Vector3(x,y,z).project(camera)
    try{
      for(let i=0;i<120;i++)frame(camera,aspect,g,1/60)
      g.launch()
      let sawReturn=false
      for(let i=0;i<300;i++){
        g.advance(1/60)
        frame(camera,aspect,g,1/60)
        camera.updateMatrixWorld()
        const point=project(g.x*10,.28,g.y*10)
        assert.ok(Math.abs(point.x)<.9&&Math.abs(point.y)<.72)
        if(g.phase==='live'&&g.y>=1.37&&g.y<=1.57){
          sawReturn=true
          for(const x of [2.47,6.41]){
            const tip=project(x,.26,15.97)
            assert.ok(Math.abs(tip.x)<.94&&Math.abs(tip.y)<.9,JSON.stringify(tip))
          }
        }
      }
      assert.ok(sawReturn)
    }finally{g.dispose()}
  })
}
