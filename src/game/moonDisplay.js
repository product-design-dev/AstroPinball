import * as T from 'three'
import {haloCenter} from './haloMark.js'

const tau=Math.PI*2
const radius=1.30
// Each pose gives the eyelid openings, smile, surprise and celebration.
const asleep=[0,0,0,0,0],peek=[.68,0,.12,0,0],curious=[.88,.88,.26,0,0]
const awake=[1,1,1,0,0],surprise=[1,1,0,1,0],cheer=[0,0,1,0,1]

export function moonPose(){
  let game,phase,since=0,jackpotUntil=0,last=0
  const pose=asleep.slice()
  let gazeX=0,gazeY=0,nextBlink
  return (g,time)=>{
    if(game!==g){
      game=g;phase=null;last=time;jackpotUntil=0
      pose.splice(0,5,...asleep)
      gazeX=gazeY=0
      nextBlink=undefined
    }
    if(phase!==g.phase){
      phase=g.phase;since=time
      if(phase==='tube' && g.awards.some(a=>a.points>=5000))jackpotUntil=time+1.45
      if(phase==='between'||phase==='ready')jackpotUntil=0
    }
    // The center Moon remembers progress across balls, independently of the tunnel.
    const mood=g.score>=5000?awake:g.score>=2500?curious:g.score>=1000?peek:asleep
    let target=mood
    if(time<jackpotUntil)target=cheer
    if(phase==='between'||phase==='over'){
      if(mood===awake && time-since<.64)target=surprise
      else if(phase==='over')target=asleep
    }
    for(let i=0;i<pose.length;i++){
      pose[i]=T.MathUtils.damp(pose[i],target[i],14,time-last)
      if(Math.abs(target[i]-pose[i])<.005)pose[i]=target[i]
    }
    const watching=(target===curious || target===awake) && phase==='live'
    // Soften direction changes when the ball crosses the center of the face.
    const dx=watching && Number.isFinite(g.x)?g.x*10-haloCenter.x:0
    const dy=watching && Number.isFinite(g.y)?g.y*10-haloCenter.y:0
    const distance=Math.hypot(dx,dy,.85)
    gazeX=T.MathUtils.damp(gazeX,.092*dx/distance,16,time-last)
    gazeY=T.MathUtils.damp(gazeY,.08*dy/distance,16,time-last)
    last=time
    const frame=pose.slice()
    if(watching && target===awake){
      nextBlink??=time+3
      const t=time-nextBlink
      if(t>=.21)nextBlink=time+3+Math.random()*2
      else if(t>=0){
        const open=1-T.MathUtils.smoothstep(t,0,.08)+T.MathUtils.smoothstep(t,.10,.21)
        frame[0]*=open
        frame[1]*=open
      }
    }else nextBlink=undefined
    // Quantize to half a texture pixel to avoid redraws for tiny movements.
    frame.push(Math.round(gazeX*380)/380||0,Math.round(gazeY*380)/380||0)
    return frame
  }
}

// Normalized artwork shared with the theme picker.
export function paintMoon(c,[left,right,smile,shock,joy,gazeX=0,gazeY=0]=asleep){
  function oval(x,y,w,h,fill){
    c.beginPath();c.ellipse(x,y,w,h,0,0,tau)
    c.fillStyle=fill;c.fill()
  }
  function shade(x,y,r,light,dark){
    const gradient=c.createRadialGradient(x-r*.27,y-r*.43,0,x,y,r)
    gradient.addColorStop(0,light);gradient.addColorStop(1,dark)
    return gradient
  }
  c.save()
  c.lineCap='round'
  const ink='#302056'
  const body=shade(0,0,1,'#b2a2ef','#6651b2')
  body.addColorStop(.8,'#8972d0')
  oval(0,0,1,1,body)
  for(const [x,y,r] of [[-.52,-.67,.12],[-.32,-.76,.055],[.38,-.73,.14],
    [.55,-.57,.055],[-.83,-.17,.095],[.83,.04,.11],[-.61,.55,.13],[.51,.62,.09],[-.38,.74,.05]]){
    c.save()
    c.translate(x,y);c.rotate(Math.atan2(y,x))
    c.scale(.63,1)
    oval(0,0,r,r,'#dacfff55')
    oval(-.012,-.008,r*.94,r*.96,shade(0,r*.6,r*1.35,'#a997eb','#5841a6'))
    c.restore()
  }
  for(const side of [-1,1]){
    const x=side*.36,y=-.13,open=side<0?left:right
    oval(side*.57,.145,.104,.047,'#eb86be')
    oval(x,y,.224,.24,shade(x,y,.245,'#ad96ee','#6d51bb'))
    c.save()
    c.translate(x,y)
    if(open>.03){
      c.beginPath();c.ellipse(0,0,.205,.225,0,0,tau);c.clip()
      const lid=.225-.46*open
      c.beginPath();c.moveTo(-.23,lid)
      c.quadraticCurveTo(0,lid+.13*(1-open),.23,lid)
      c.lineTo(.23,.25);c.lineTo(-.23,.25);c.closePath();c.clip()
      oval(0,0,.205,.225,shade(0,0,.23,'#fff4ff','#d6bdea'))
      c.translate(gazeX,gazeY)
      // Ease the inward gaze on side glances to keep both pupils visible.
      c.translate(side*.03*Math.abs(gazeX)/.092,0)
      oval(-side*.035,.024,.128,.16,'#8260c9')
      oval(-side*.04,.016,.102,.131,ink)
      oval(-side*.04-.038,-.047,.033,.038,'#fffaff')
      oval(-side*.04+.043,.064,.014,.016,'#eee5ff')
    }
    c.restore()
    if(open<.3){
      c.strokeStyle=ink;c.lineWidth=.035*(1-open/.3)
      c.beginPath();c.moveTo(x-.165,y+.01)
      c.quadraticCurveTo(x,y+.15-.34*joy,x+.165,y+.01);c.stroke()
    }
  }
  const w=.135+smile*.148-shock*.035
  const top=.29-smile*.045-shock*.105
  const depth=.115+.44*smile+.19*shock
  c.beginPath();c.moveTo(-w,top)
  c.quadraticCurveTo(0,top+.1-.18*shock,w,top)
  c.bezierCurveTo(w*.98,top+depth,-w*.98,top+depth,-w,top)
  c.fillStyle=ink;c.fill()
  c.clip()
  c.globalAlpha=Math.min(1,smile*3)
  oval(0,top+depth*.79,w*.7,depth*.29,'#ff78aa')
  c.restore()
}

export function createMoonDisplay(root){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=384
  const c=canvas.getContext('2d')
  c.translate(192,192);c.scale(190,190)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  const material=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false})
  const plane=new T.Mesh(new T.PlaneGeometry(radius*2,radius*2),material)
  plane.rotation.x=-Math.PI/2
  plane.position.set(haloCenter.x,.004,haloCenter.y)
  plane.renderOrder=-2
  root.add(plane)
  const sample=moonPose()
  let previous=''
  return {
    update(g,time){
      const pose=sample(g,time)
      const key=pose.join(',')
      if(key===previous)return
      previous=key
      c.clearRect(-1.1,-1.1,2.2,2.2)
      paintMoon(c,pose)
      map.needsUpdate=true
    },
    dispose(){map.dispose()}
  }
}
