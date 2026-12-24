import {tunnelPoint} from './tunnel.js'
import R from '@dimforge/rapier2d-compat'
export const ready=R.init()
export const bumpers=[[.296,.608],[.492,.608],[.394,.79],[.265,.35]]
// Shared inner rail in table coordinates. The launch runs outside it.
const railRadius=.388
export const backRail=Array.from({length:51},(_,i)=>[
  .5+railRadius*Math.cos(i*Math.PI/50),.5-railRadius*Math.sin(i*Math.PI/50)
])
export const walls=[[[0,.5],[0,1.38],[.247,1.54]],[[.888,.5],[.888,1.38],[.641,1.54]]]
for(const x of [0,.888]){
  const d=x?-1:1
  walls.push([[x+d*.14,1.15],[x+d*.14,1.325],[x+d*.275,1.41],[x+d*.14,1.15]])
}
export const bat={length:.146,heel:.029,tip:.016}
export function flipper(i,a){
  const x=i?.641:.247
  return [[x,1.54],[x+(i?-1:1)*bat.length*Math.cos(a),1.54+bat.length*Math.sin(a)]]
}
const extraBallScores=[5000,10000]
export function nextExtraBall(score){
  return extraBallScores.find(target=>target>score)
}
export function createGame(sound=()=>{}){
  const g={wakes:0,score:0,lives:3,ballNumber:1,banked:0,extra:false,keys:[false,false],angles:[.42,.42],paused:false}
  const world=new R.World({x:0,y:3.35})
  const dt=1/240
  world.timestep=dt
  const queue=new R.EventQueue(true)
  const targets=new Map()
  // Inset the contact surface by the thickness of the raised rail.
  const arch=backRail.map(([x,y])=>[x,y].map(v=>.5+(v-.5)*(1-.012/railRadius)))
  // Close the launch exit behind the ball once it clears the rail tip.
  arch.push([0,.5])
  const rail=world.createCollider(R.ColliderDesc.polyline(new Float32Array(arch.flat())).setFriction(0).setRestitution(.7))
  walls.forEach((path,i)=>path.slice(1).forEach(([u,v],j)=>{
    const [x,y]=path[j]
    const sling=i>1&&j===2
    const col=world.createCollider(R.ColliderDesc.capsule(Math.hypot(u-x,v-y)/2,.009)
      .setTranslation((x+u)/2,(y+v)/2).setRotation(Math.atan2(v-y,u-x)+Math.PI/2)
      .setFriction(0).setRestitution(sling ? .82 : .48))
    if(sling)targets.set(col.handle,i+2)
  }))
  bumpers.concat([[.652,.29]]).forEach(([x,y],i)=>{
    const col=world.createCollider(R.ColliderDesc.ball([.061,.061,.061,.07,.109][i])
      .setTranslation(x,y).setRestitution(i===4?.7:1).setFriction(0))
    if(i<4)targets.set(col.handle,i)
  })
  const body=world.createRigidBody(R.RigidBodyDesc.dynamic().setCcdEnabled(true))
  world.createCollider(R.ColliderDesc.ball(.027).setFriction(0).setActiveEvents(R.ActiveEvents.COLLISION_EVENTS),body)
  g.dispose=()=>{queue.free();world.free()}
  g.awards=[]
  function award(points){
    const earned=extraBallScores.filter(target=>g.score<target&&target<=g.score+points).length
    g.score+=points
    g.lives+=earned
    g.banked+=earned
    g.awards.push({points,x:g.x,y:g.y,age:0})
  }
  g.sling=[0,0]
  g.flash=[0,0,0,0]
  let t=0,acc=0,stroke=0,railDelay=0
  function serve(){
    Object.assign(g,{pull:0,charging:false,drag:null,x:.944,y:1.45,vx:0,vy:0,phase:g.lives?'ready':'over',lights:0,mult:1})
  }
  serve()
  g.begin=()=>{
    if(g.phase!=='ready'||g.paused||g.charging)return false
    g.charging=true
    sound('spring',0)
    return true
  }
  g.cancel=()=>{
    if(g.phase==='ready'){g.charging=false;g.drag=null;g.pull=0;g.y=1.45}
  }
  g.release=()=>{
    if(!g.charging||g.paused)return
    // A tap gives a playable serve. A deliberate short drag can fall back.
    g.launch(g.drag===null?Math.max(.35,g.pull):g.drag)
  }
  g.launch=(power=.35)=>{
    if(g.phase!=='ready'||g.paused)return
    stroke=g.pull=power
    g.charging=false
    g.drag=null
    g.y=1.45+.1*stroke
    g.speed=3+(stroke-.35)*1.65
    g.phase='launch'
    t=0
    sound('launch',power)
  }
  function hit(x,y,r,bounce,kick=0){
    const dx=g.x-x,dy=g.y-y,l=Math.hypot(dx,dy)||.00001
    if(l>=r+.027)return false
    const nx=dx/l,ny=dy/l
    g.x=x+nx*(r+.027);g.y=y+ny*(r+.027)
    const v=g.vx*nx+g.vy*ny
    if(v>=0&&!kick)return false
    const force=Math.max(kick-v,-v*(1+bounce))
    g.vx+=nx*force;g.vy+=ny*force
    return true
  }
  function hitFlipper([a,b],[x,y],kick){
    // Find the closest surface along the taper, including the rounded ends.
    const dx=(x-a)/bat.length,dy=(y-b)/bat.length
    const along=(g.x-a)*dx+(g.y-b)*dy
    const across=Math.abs((g.y-b)*dx-(g.x-a)*dy)
    const slope=(bat.heel-bat.tip)/bat.length
    const distance=along-across*slope/Math.sqrt(1-slope*slope)
    const f=Math.min(1,Math.max(0,distance/bat.length))
    const radius=bat.heel+(bat.tip-bat.heel)*f
    if(hit(a+(x-a)*f,b+(y-b)*f,radius,.48,kick*(.35+.65*f)))sound("rail",1.4)
  }

  function tick(){
    for(const event of g.awards)event.age+=dt
    while(g.awards[0]?.age>=.68)g.awards.shift()
    const rising=g.angles.map((a,i)=>{
      if(g.keys[i]&&a===.42)sound("flip")
      if(!g.keys[i]&&a===-.58)sound("release")
      g.angles[i]=g.keys[i]?Math.max(-.58,a-14*dt):Math.min(.42,a+9*dt)
      return g.angles[i]<a
    })
    t+=dt
    railDelay-=dt
    if(g.charging){
      const before=g.pull
      g.pull=g.drag??Math.min(1,g.pull+dt/.92)
      if(Math.floor(before*11)!==Math.floor(g.pull*11))sound('spring',g.pull)
      g.y=1.45+.1*g.pull
    }
    g.sling.forEach((v,i)=>g.sling[i]=Math.max(0,v-dt))
    g.flash.forEach((v,i)=>g.flash[i]=Math.max(0,v-dt))
    if(g.phase==='between'){
      if(t>=1.8){
        g.extra=g.banked>0
        if(g.extra)g.banked--
        else g.ballNumber++
        serve()
      }
      return
    }
    if(g.phase==='launch'){
      // Drive the ball with the rubber tip until the rod reaches its stop.
      const contact=.15708*stroke/g.speed
      const elapsed=t-contact
      if(elapsed<0){
        g.pull=stroke*Math.cos(t/contact*Math.PI/2)
        g.y=1.45+.1*g.pull
        return
      }
      g.pull=-.085*stroke*Math.sin(elapsed*82)*Math.exp(-elapsed*21)
      const initial=1.45
      if(stroke<.17){
        const v=.65+stroke*10
        const rise=v*elapsed-1.675*elapsed*elapsed
        g.y=initial-rise
        if(g.y>=1.45&&elapsed>v/3.35){serve();sound('rail')}
        return
      }
      const s=elapsed*g.speed,a=Math.min(Math.PI,Math.max(0,(s-initial+.5)/.444))
      g.x=.5+.444*Math.cos(a);g.y=Math.max(.5,initial-s)-.444*Math.sin(a)
      if(a===Math.PI){rail.setEnabled(false);g.phase='live';g.pull=0;g.vx=1.25+(stroke-.35)*.82;g.vy=.63+(stroke-.35)*.55}
      return
    }
    if(g.phase==='tube'){
      const f=Math.min(1,t/.6)
      g.transit=f
      const [x,h,z]=tunnelPoint(f)
      const entry=Math.max(0,1-f/.15)**2
      g.x=x/10+g.entryX*entry
      g.y=z/10+g.entryY*entry
      g.height=h-(h-.28)*entry
      if(t>.85)Object.assign(g,{phase:'live',x:.814,y:1.15,vx:-.12,vy:1.1})
      return
    }
    if(g.phase!=='live')return
    // Guided paths and the powered flippers share the ball with Rapier.
    const scale=Math.max(1,Math.hypot(g.vx,g.vy)/3.4)
    body.setTranslation({x:g.x,y:g.y},true)
    const incoming={x:g.vx/scale,y:g.vy/scale}
    body.setLinvel(incoming,true)
    if(!rail.isEnabled()&&g.y>.54)rail.setEnabled(true)
    world.step(queue)
    const pos=body.translation(),vel=body.linvel()
    Object.assign(g,{x:pos.x,y:pos.y,vx:vel.x,vy:vel.y})
    queue.drainCollisionEvents((a,b,start)=>{
      const i=targets.get(a)??targets.get(b)
      if(!start)return
      if(i===undefined){
        if(railDelay<=0){sound('rail',Math.min(1.5,Math.hypot(g.vx,g.vy)));railDelay=.06}
        return
      }
      if(i>=4){
        const side=i-4
        const [[x,y],,[u,v]]=walls[side+2]
        const length=Math.hypot(u-x,v-y)
        const tx=(u-x)/length,ty=(v-y)/length
        const nx=side?-ty:ty,ny=-Math.abs(tx)
        const impact=-(incoming.x*nx+incoming.y*ny)
        // Only the taut inner face fires. Keep some motion along the rubber.
        if(g.sling[side]>.06||impact<.08||(g.x-x)*nx+(g.y-y)*ny<0)return
        const slide=.52*(incoming.x*tx+incoming.y*ty)
        const kick=Math.min(3.2,2.62+.26*impact)
        const limit=Math.max(1,Math.hypot(kick,slide)/3.4)
        g.vx=(nx*kick+tx*slide)/limit
        g.vy=(ny*kick+ty*slide)/limit
        g.sling[side]=.16
        award(10)
        sound('sling')
        return
      }
      if(g.flash[i]>.16)return
      sound("bumper",i)
      g.flash[i]=.24
      award(i===3?250:100)
      if(i===3)g.mult=2
      else if(!(g.lights&(1<<i))){
        g.lights|=1<<i
        if(g.lights===7)g.wakes++
      }
      const [x,y]=bumpers[i],angle=Math.atan2(g.y-y,g.x-x)
      // Powered pop bumpers launch radially. The planet keeps its softer response.
      const speed=Math.max(i===3?1.52:2.65,Math.hypot(g.vx,g.vy))
      g.vx=speed*Math.cos(angle);g.vy=speed*Math.sin(angle)
    })
    g.angles.forEach((a,i)=>{
      const [p,q]=flipper(i,a)
      hitFlipper(p,q,rising[i]&&g.y<1.59?3.6:0)
    })
    if(g.vy<0&&Math.hypot(g.x-.704,g.y-.79)<.078){
      sound('tube');g.phase='tube';t=0;g.transit=0
      g.entryX=g.x-.704;g.entryY=g.y-.79;g.height=.28
      if(g.lights===7){sound("jackpot");award(5000*g.mult);g.lights=0;g.mult=1}
    }
    if(g.y>1.76){
      g.lives--
      sound('drain')
      g.keys.fill(false)
      g.awards.length=0
      serve()
      g.phase=g.lives?'between':'over'
      t=0
    }
  }
  g.advance=seconds=>{
    if(g.paused)return
    acc+=Math.min(seconds,.1)
    while(acc>=dt){tick();acc-=dt}
  }
  return g
}
