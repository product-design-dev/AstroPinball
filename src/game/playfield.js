import * as T from 'three'
import {bumpers,walls} from './physics.js'

import {dotRadius,paintFinish,paintSocket,strokeLampTrack,haloWidth} from './finishes.js'
import {haloAlien} from './haloMark.js'
import {themes} from './themes.js'

const tau=Math.PI*2

export function createPlayfield(root,c,theme=themes[0]){
  const inlays=paintFinish(c,theme)
  const lamps=[]
  // Coordinates are in table units, shared by the painted sockets and their lenses.
  function lamp(x,y,color,kind,index){
    lamps.push({x,y,r:dotRadius,color,kind,index})
    paintSocket(c,x,y,color)
  }
  c.save()
  c.lineJoin=c.lineCap='round'

  // Index each row from the flipper up, keeping the pitch through the bend.
  const pitch=.327,sideInset=.71,guideInset=.78
  for(const [,corner,pivot] of walls.slice(0,2)){
    const dx=pivot[0]-corner[0],dy=pivot[1]-corner[1]
    const length=Math.hypot(dx,dy)
    // Put one dot at the intersection of the two parallel inset lines.
    const x=corner[0]*10+Math.sign(dx)*sideInset
    const cornerY=corner[1]*10+(sideInset*dy-guideInset*length)/Math.abs(dx)
    const row=[]
    for(let i=4;i>0;i--){
      row.push([x+i*pitch*dx/length,cornerY+i*pitch*dy/length])
    }
    for(let i=0;i<=12;i++)row.push([x,cornerY-i*pitch])
    c.beginPath()
    for(const [u,v] of row)c.lineTo(u,v)
    strokeLampTrack(c)
    row.forEach(([u,v],i)=>lamp(u,v,1,'side',i))
  }
  for(let i=0;i<17;i++)lamp(9.44,13.9-i*.51,0,'launch',i)
  for(let i=0;i<26;i++){
    const a=i*Math.PI/25
    lamp(5+4.44*Math.cos(a),5-4.44*Math.sin(a),0,'launch',18+i)
  }
  // Guide the shot only when the tunnel is open.
  if(theme.id!=='cosmic-circuit')for(let i=0;i<5;i++){
    lamps.push({x:6.84-i*.17,y:8.79+i*.22,r:dotRadius,color:1,kind:'tube',index:i})
  }
  c.restore()
  const updateLamps=installLights(root,lamps.concat(inlays),theme)
  const radius=.86
  const geometry=new T.RingGeometry(radius-haloWidth/2,radius+haloWidth/2,96)
  geometry.rotateX(-Math.PI/2)
  const rings=new T.InstancedMesh(geometry,new T.MeshBasicMaterial({toneMapped:false,transparent:true,depthWrite:false}),bumpers.length)
  const [pink,lavender]=theme.ink.map(color=>new T.Color(color))
  const tint=new T.Color()
  bumpers.forEach(([x,z],i)=>{
    rings.setMatrixAt(i,new T.Matrix4().makeTranslation(x*10,.006,z*10))
    rings.setColorAt(i,lavender)
  })
  rings.instanceColor.setUsage(T.DynamicDrawUsage)
  rings.renderOrder=1 // Keep the lit trim above the transparent contact shadows.
  root.add(rings)
  return (g,time,started)=>{
    updateLamps(g,time,started)
    g.flash.forEach((remaining,i)=>{
      const flash=T.MathUtils.smoothstep(remaining,0,.16)
      rings.setColorAt(i,tint.lerpColors(lavender,pink,flash))
    })
    rings.instanceColor.needsUpdate=true
  }
}

// One instanced draw for the bright cores and their soft spill on the lacquer.
function installLights(root,lamps,theme){
  // Additive lenses need saturated colors even when several effects overlap.
  const palette=['#863aff','#ff389d','#a439ff','#ff2280'].map(c=>new T.Color(c))
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec2 offset;
      varying vec3 lightColor;
      void main(){
        offset=uv*2.-1.;
        lightColor=instanceColor;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 offset;
      varying vec3 lightColor;
      void main(){
        float r=length(offset);
        float lens=1.-smoothstep(.125,.18,r);
        float halo=pow(max(0.,1.-r),3.);
        gl_FragColor=vec4(lightColor*(.77*lens+.57*halo),1.);
      }`
  })
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(),material,lamps.length)
  const transform=new T.Object3D()
  transform.rotation.x=-Math.PI/2
  lamps.forEach(({x,y,r},i)=>{
    transform.position.set(x,.006,y);transform.scale.setScalar(9*r)
    transform.updateMatrix();mesh.setMatrixAt(i,transform.matrix)
    mesh.setColorAt(i,palette[0])
  })
  mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  root.add(mesh)
  const tint=new T.Color()
  const hits=bumpers.map(()=>-Infinity)
  let game,score=0,show=-Infinity,level=0,previousPhase
  const peak=t=>Math.max(0,1-Math.abs(t))**2
  const chase=t=>(.5+.5*Math.cos(t))**6
  return function update(g,time,started){
    if(game!==g||g.score<score){
      game=g;score=0;show=-Infinity;hits.fill(-Infinity);previousPhase=null
    }
    const jackpot=g.phase==='tube'&&previousPhase!=='tube'&&g.score-score>=5000
    if(Math.floor(g.score/1000)>Math.floor(score/1000)){
      const next=score<25000&&g.score>=25000?4:score<10000&&g.score>=10000?3:
        jackpot||score<5000&&g.score>=5000?2:1
      if(next>=level||time-show>level*.85){show=time;level=next}
    }
    score=g.score;previousPhase=g.phase
    g.flash.forEach((v,i)=>{if(v>0)hits[i]=time+v-.24})
    const age=time-show
    const celebrating=age<level*.85
    const idle=!started||g.phase==='ready'||g.phase==='over'
    lamps.forEach(({x,y,color,kind,index},i)=>{
      const arrow=kind==='tube'&&theme.id==='cosmic-circuit'
      let brightness=.08,hue=color
      if(idle)brightness+=.62*chase(y*.81+time*2.35)
      if(kind==='mission')brightness=(g.lights&(1<<index)) ? 1.1 : .12
      if(kind==='orbit'){
        brightness+=chase(index*tau/32-time*(g.mult===2?3:1.1))*(g.mult===2?.94:.4)
        if(g.mult===2)hue=2
        if((theme.id==='halo'||theme.id==='cosmic-circuit') && (g.lights & (1<<haloAlien(index)))){
          brightness+=.55
          hue=3
        }
      }
      if(kind==='launch'){
        if(g.charging&&index<g.pull*17){brightness=1;hue=index>12?1:2}
        if(g.phase==='launch')brightness+=peak(Math.hypot(x-g.x*10,y-g.y*10)/2.5)
      }
      if(kind==='tube'){
        const open=g.lights===7||g.phase==='tube'
        const phase=time*6+index*(arrow?tau/3:1)
        brightness=open ? (arrow ? .34*chase(phase)**.5 : chase(phase)) : 0
      }
      for(let j=0;j<hits.length;j++){
        const elapsed=time-hits[j]
        if(elapsed>1.1)continue
        const [u,v]=bumpers[j]
        brightness+=peak((Math.hypot(x-u*10,y-v*10)-elapsed*9)/1.65)*(1-elapsed*.64)
      }
      tint.copy(palette[hue])
      if(kind==='tube'&&g.phase==='tube'&&!arrow)tint.copy(palette[3])
      if(celebrating){
        const distance=Math.hypot(x-4.44,y-12.36)
        const angle=Math.atan2(y-12.36,x-4.44)
        const phase=level===3?angle*2:distance*1.1
        const wave=kind==='side'
          ? peak((index-(age%.85)*30)/4)
          : level===1?peak((phase-age*7)/2):chase(phase-age*7)
        const fade=Math.min(1,(level*.85-age)*4)
        brightness+=wave*fade
        if(level>=2){
          const huePosition=(level===2?distance:angle*4/tau+2)+age*1.6
          const step=Math.floor(huePosition)
          tint.lerp(palette[step%4],fade)
          tint.lerp(palette[(step+1)%4],(huePosition-step)*fade)
        }
        tint.lerp(palette[3],wave*fade)
        if(level===4)brightness+=fade*chase(angle*3+age*6)
      }
      const limit=arrow ? .34 : 1.15
      if(arrow)tint.copy(palette[1])
      mesh.setColorAt(i,tint.multiplyScalar(Math.min(limit,brightness)))
    })
    mesh.instanceColor.needsUpdate=true
  }
}
