import {MathUtils} from 'three'

const {clamp,lerp,damp,smoothstep}=MathUtils
const rad=Math.PI/180

// Aim on the deck. Span is the vertical field at the focus distance.
export function createCameraRig(){
  let x=5,z=11,pitch=23,span=8,age=0
  return function frame(camera,aspect,g,dt){
    if(!g.paused)age+=dt
    const portrait=1-smoothstep(aspect,.62,1.28)
    const idle=g.phase==='ready'||g.phase==='over'
    const lane=g.phase==='launch'
    // Once the ball disappears inside the Moon, pan toward the return chute.
    const hidden=g.phase==='tube'&&g.transit>=.8
    const ballX=hidden?8.14:g.x*10,ballZ=hidden?11.5:g.y*10
    const lower=smoothstep(ballZ,9,14)
    const pull=g.charging?g.pull:0
    const intro=idle&&!g.charging?1-smoothstep(age,0,1.7):0
    const aimX=idle?5.38+2.35*pull:
      lane?5+clamp((ballX-5)*.47,-2,2):
      4.5+(ballX-4.5)*lerp(.41,.12,lower)
    // Lead the descent early so both flippers are visible before contact.
    const lead=lane?-1.4:g.phase==='live'?clamp(g.vy*.78,-1.6,2.3):0
    const aimZ=idle?13.04+2.53*pull-2.12*intro-portrait*(2.9-1.9*pull):
      clamp(ballZ+lead,3.35,13.78)
    const tilt=idle?32-9*intro+12*pull:lane?58:63-16*lower
    const height=idle?8.35-1.55*pull:lane?8.7:7.55+.7*lower
    const width=idle?lerp(13.35-3.85*pull,11.45,portrait):10.9
    const desiredSpan=Math.max(height,width/aspect)
    const speed=idle?6:lane?13:9
    if(!g.paused){
      x=damp(x,aimX,speed*.75,dt)
      z=damp(z,aimZ,speed,dt)
      pitch=damp(pitch,lerp(tilt,71,portrait),7,dt)
      span=damp(span,desiredSpan,8,dt)
    }
    // Constrain the ball inside the playable screen, even after a fast rebound.
    const sin=Math.sin(pitch*rad),cos=Math.cos(pitch*rad)
    const tan=Math.tan(camera.fov*rad/2)
    const distance=span/(2*tan)
    const y=.28+(g.phase==='tube'?1.2*g.transit:0)
    if(g.phase!=='over'&&!hidden){
      const limit=.66*tan
      const near=(limit*(distance-y*sin)+y*cos)/(sin+limit*cos)
      const far=(limit*(distance-y*sin)-y*cos)/Math.max(.05,sin-limit*cos)
      z=clamp(z,ballZ-near,ballZ+Math.max(.1,far))
      const margin=.87*aspect*tan*(distance-y*sin-(ballZ-z)*cos)
      x=clamp(x,ballX-margin,ballX+margin)
    }
    camera.position.set(x,distance*sin,z+distance*cos)
    camera.lookAt(x,0,z)
  }
}
