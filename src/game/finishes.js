import {paintStars,paintTunnelArrows} from './circuit.js'
import {haloCenter} from './haloMark.js'
const tau=Math.PI*2

export const dotRadius=.077
export const haloWidth=.046
const haloGap=.235

// The side rows and Halo share one recessed strip behind their sockets.
export function strokeLampTrack(c){
  // Feather in deck units so the picker and playfield scale together.
  c.save()
  c.strokeStyle='#241638'
  for(const width of [.34,.315,.29,.265,.24]){
    c.lineWidth=width
    c.globalAlpha=.24
    c.stroke()
  }
  c.restore()
}

// Shared blue bezel, recessed lens and catchlight for all round inserts.
export function paintSocket(c,x,y,color){
  const r=dotRadius
  function circle(x,y,r,fill,edge,width=.018){
    c.beginPath();c.arc(x,y,r,0,tau)
    if(fill){c.fillStyle=fill;c.fill()}
    if(edge){c.lineWidth=width;c.strokeStyle=edge;c.stroke()}
  }
  circle(x,y,r*1.18,'#090d38','#5477c8',.014)
  circle(x,y,r*.8,['#dd498e','#ba3986','#977acc','#6551b7'][color])
  circle(x-r*.19,y-r*.29,r*.2,'#ff81ca99')
}

// Draw the same inlays for the picker and the table. Return light positions
// in table coordinates so the animated lenses always follow the artwork.
export function paintFinish(c,theme){
  const lights=[]
  const [pink,lilac]=theme.ink
  const base=c.createLinearGradient(0,3,0,17)
  theme.base.forEach((color,i)=>base.addColorStop(i/(theme.base.length-1),color))
  c.fillStyle=base;c.fillRect(0,0,10,17.5)
  if(theme.id==='cosmic-circuit'){
    // Feather violet light across the center, leaving dark lanes at the rails.
    const {x,y}=haloCenter
    c.save()
    c.translate(x,y)
    c.scale(1,1.52)
    const wash=c.createRadialGradient(0,0,0,0,0,5.2)
    wash.addColorStop(0,'#452b7a9c')
    wash.addColorStop(.49,'#37247787')
    wash.addColorStop(1,'#24164700')
    c.fillStyle=wash
    c.fillRect(-5.2,-5.2,10.4,10.4)
    c.restore()
    paintStars(c)
  }
  c.save()
  c.lineCap='round'
  function stroke(width,color){
    c.lineWidth=width;c.strokeStyle=color;c.stroke()
  }
  function bulb(x,y,kind,index){
    lights.push({x,y,r:dotRadius,color:1,kind,index})
    paintSocket(c,x,y,1)
  }
  function indicators(y){
    for(let i=0;i<3;i++)bulb(4.44+(i-1)*.46,y,'mission',i)
  }
  if(theme.id==='halo'||theme.id==='cosmic-circuit'){
    if(theme.id==='cosmic-circuit')paintTunnelArrows(c,theme,lights)
    const {x,y}=haloCenter,radius=1.69

    c.beginPath();c.arc(x,y,radius,0,tau)
    strokeLampTrack(c)
    for(const r of [radius-haloGap,radius+haloGap]){
      c.beginPath();c.arc(x,y,r,0,tau)
      stroke(haloWidth,lilac)
    }
    for(let i=0;i<32;i++){
      const a=i*tau/32
      bulb(x+radius*Math.cos(a),y+radius*Math.sin(a),'orbit',i)
    }
  }else if(theme.id==='orbit'){
    const tilt=-.66,y=11.75
    for(const [rx,ry,w,color] of [[2.47,1.54,.032,lilac],[2.28,1.36,.06,lilac],[2.06,1.15,.055,pink]]){
      c.beginPath();c.ellipse(4.44,y,rx,ry,tilt,0,tau);stroke(w,color)
    }
    // The three satellites double as the alien progress indicators.
    for(let i=0;i<3;i++){
      const a=4.03+i*tau/3
      const u=2.28*Math.cos(a),v=1.36*Math.sin(a)
      bulb(4.44+u*Math.cos(tilt)-v*Math.sin(tilt),y+u*Math.sin(tilt)+v*Math.cos(tilt),'mission',i)
    }
  }else if(theme.id==='loop'){
    const y=12.13,r=1.83
    for(const d of [-.18,0,.18]){
      const radius=r+d
      c.beginPath()
      for(const side of [-1,1]){
        c.moveTo(4.44+side*radius,y)
        c.lineTo(4.44+side*radius,7.9)
        c.quadraticCurveTo(4.44+side*radius,6.08,4.44+side*.75,6.08)
      }
      if(d){
        c.moveTo(4.44+radius,y)
        c.arc(4.44,y,radius,0,Math.PI)
      }
      stroke(d?.047:.083,d?lilac:pink)
    }
    for(let i=0;i<9;i++){
      const step=Math.PI/9,a=(i+.5)*step
      c.beginPath();c.arc(4.44,y,r,a-step*.34,a+step*.34)
      stroke(.135,'#b52677');stroke(.092,pink);stroke(.035,'#ffb4dd')
      for(let j=-2;j<=2;j++){
        const angle=a+j*.045
        lights.push({x:4.44+r*Math.cos(angle),y:y+r*Math.sin(angle),r:.06,color:1,kind:'orbit',index:i*32/9})
      }
    }
    indicators(11.3)
  }
  c.restore()
  return lights
}
