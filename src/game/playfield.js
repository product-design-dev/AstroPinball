import * as T from 'three'
import {bumpers} from './physics.js'

const tau=Math.PI*2
const cyan='#49faff',pink='#ff469d',gold='#ffd35b',violet='#a88aff'


export function createPlayfield(root,c,style='dial',theme){
  const lamps=[]
  function circle(x,y,r,fill,edge,width=.018){
    c.beginPath();c.arc(x,y,r,0,tau)
    if(fill){c.fillStyle=fill;c.fill()}
    if(edge){c.lineWidth=width;c.strokeStyle=edge;c.stroke()}
  }
  function stroke(points,width,color){
    c.beginPath()
    for(const [x,y] of points)c.lineTo(x,y)
    c.strokeStyle=color;c.lineWidth=width;c.stroke()
  }
  // Coordinates are in table units, shared by the painted sockets and their lenses.
  function lamp(x,y,r,color,kind,index){
    lamps.push({x,y,r,color,kind,index})
    circle(x,y,r*1.18,'#090d38','#5477c8',.014)
    circle(x,y,r*.8,['#1679ad','#ac327d','#cf7737','#6456b7'][color])
    circle(x-r*.19,y-r*.29,r*.2,'#ffffff99')
  }
  c.save()
  c.lineJoin=c.lineCap='round'
  const pearl=style==='pearl',sprint=style==='sprint'
  for(const s of [-1,1]){
    const x=4.44+s*3.65
    stroke([[x,9.45],[x,13.15]],.29,'#101536')
    for(let i=0;i<12;i++)lamp(x,13.1-i*.327,.077,i%4===0?3:0,'side',i)
  }
  for(let i=0;i<17;i++)lamp(9.44,13.9-i*.51,.089,0,'launch',i)
  for(let i=0;i<26;i++){
    const a=i*Math.PI/25
    lamp(5+4.44*Math.cos(a),5-4.44*Math.sin(a),.089,0,'launch',18+i)
  }
  for(let i=0;i<6;i++){
    const x=6.88-i*.212,y=8.8+i*.34
    const arrow=[[x-.16,y+.005],[x+.06,y-.1],[x+.07,y+.12]]
    stroke(arrow,.125,'#21124e')
    stroke(arrow,.067,'#ff8fce')
    lamps.push({x,y,r:.15,color:1,kind:'tube',index:i})
  }
  for(const [i,[u,v]] of bumpers.entries()){
    for(let j=0;j<16;j++){
      const a=j*tau/16
      lamp(u*10+.86*Math.cos(a),v*10+.86*Math.sin(a),.066,[1,3,2,2][i],'bumper',i)
    }
  }
  for(let i=0;i<32;i++){
    const angle=i*tau/32
    const x=pearl?(i<16?-.72:.72):1.65*Math.cos(angle)
    const y=pearl?((i<16?i:31-i)-7.5)*.176:1.65*Math.sin(angle)
    if(sprint){
      const turn=(i/31-.5)*2.53
      lamp(4.44+1.22*Math.sin(turn),12.36+1.22*Math.cos(turn),.041,2,'orbit',i)
    }
    else lamp(4.44+x,12.36+y,pearl?.055:.076,i%4?0:3,'orbit',i)
  }
  for(let i=0;i<3;i++){
    const y=pearl?9.88:sprint?11.55:12.84
    lamp(4.44+(i-1)*.36,y,.117,[1,3,2][i],'mission',i)
  }
  c.restore()
  return installLights(root,lamps,theme)
}

// One instanced draw for the bright cores and their soft spill on the lacquer.
function installLights(root,lamps,theme){
  const palette=[theme?.rail??cyan,theme?.accent??pink,theme?.stripes?.[2]??gold,violet].map(c=>new T.Color(c))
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
      let brightness=.08,hue=color
      if(idle)brightness+=.62*chase(y*.81+time*2.35)
      if(kind==='mission')brightness=(g.lights&(1<<index)) ? 1.1 : .05
      if(kind==='orbit'){
        brightness+=chase(index*tau/32-time*(theme?.tempo??1)*(g.mult===2?3:1.1))*(g.mult===2?.94:.4)
        if(g.mult===2)hue=2
      }
      if(kind==='bumper'&&(index===3?g.mult===2:g.lights&(1<<index)))brightness+=.56
      if(kind==='launch'){
        if(g.charging&&index<g.pull*17){brightness=1;hue=index>12?1:2}
        if(g.phase==='launch')brightness+=peak(Math.hypot(x-g.x*10,y-g.y*10)/2.5)
      }
      if(kind==='tube'&&(g.lights===7||g.phase==='tube'))brightness+=chase(index+time*6)
      for(let j=0;j<hits.length;j++){
        const elapsed=time-hits[j]
        if(elapsed>1.1)continue
        const [u,v]=bumpers[j]
        brightness+=peak((Math.hypot(x-u*10,y-v*10)-elapsed*9)/1.65)*(1-elapsed*.64)
      }
      tint.copy(palette[hue])
      if(celebrating){
        const distance=Math.hypot(x-4.44,y-12.36)
        const angle=Math.atan2(y-12.36,x-4.44)
        const phase=level===3?angle*2:distance*1.1
        const wave=level===1?peak((phase-age*7)/2):chase(phase-age*7)
        const fade=Math.min(1,(level*.85-age)*4)
        brightness+=wave*fade
        if(level>=2){
          const huePosition=(level===2?distance:angle*4/tau+2)+age*1.6
          const step=Math.floor(huePosition)
          tint.lerp(palette[step%4],fade)
          tint.lerp(palette[(step+1)%4],(huePosition-step)*fade)
        }
        if(level===4)brightness+=fade*chase(angle*3+age*6)
      }
      mesh.setColorAt(i,tint.multiplyScalar(Math.min(1.15,brightness)))
    })
    mesh.instanceColor.needsUpdate=true
  }
}
