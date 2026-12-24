import {Vector3} from 'three'

// Project the original impact each frame so the score follows the moving table.
export function createSplashes(canvas){
  const ctx=canvas.getContext('2d')
  const point=new Vector3()
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const offsets=new WeakMap()
  let dirty=false
  return (camera,{width,height},game)=>{
    if(!dirty&&!game.awards.length)return
    const ratio=Math.min(2,devicePixelRatio)
    if(canvas.width!==Math.round(width*ratio)||canvas.height!==Math.round(height*ratio)){
      canvas.width=Math.round(width*ratio)
      canvas.height=Math.round(height*ratio)
    }
    ctx.setTransform(ratio,0,0,ratio,0,0)
    ctx.clearRect(0,0,width,height)
    dirty=game.awards.length>0
    if(!dirty)return
    camera.updateMatrixWorld()
    const scale=Math.max(.7,Math.min(1.35,width/1000,height/700))
    point.set(game.x*10,.28,game.y*10).project(camera)
    const ballX=(1+point.x)*width/2,ballY=(1-point.y)*height/2
    ctx.save()
    ctx.beginPath()
    ctx.rect(0,0,width,height)
    ctx.moveTo(ballX+24*scale,ballY)
    ctx.arc(ballX,ballY,24*scale,0,2*Math.PI)
    ctx.clip("evenodd")
    for(const event of game.awards){
      const {points,x,y,age}=event
      point.set(x*10,.38,y*10).project(camera)
      const cx=(1+point.x)*width/2,cy=(1-point.y)*height/2
      const color=points===10?'#e7dcff':points===100?'#ff85da':'#ffd447'
      const t=age/.68
      ctx.save()
      ctx.translate(cx,cy)
      ctx.scale(scale,scale)
      const rise=reduced.matches?39:32+16*t
      // Pick a direction only once so a passing ball cannot make the label jump.
      if(!offsets.has(event)){
        offsets.set(event,{vertical:cy<76+48*scale?1:-1,side:cx<ballX?-1:1})
      }
      const {vertical,side}=offsets.get(event)
      const dy=vertical*rise
      const dx=side*18
      const size=points>=5000?25:19
      ctx.font='700 '+size+'px Orbitron,system-ui'
      ctx.textAlign='center'
      ctx.textBaseline='middle'
      const label='+'+points.toLocaleString('en-US')
      const pad=(ctx.measureText(label).width/2+7)*scale
      ctx.translate((Math.max(pad,Math.min(width-pad,cx+dx*scale))-cx)/scale,dy)
      ctx.globalAlpha=Math.min(.94,1.65*(1-t))
      ctx.lineJoin='round'
      ctx.lineWidth=3
      ctx.strokeStyle='#160e48'
      ctx.strokeText(label,0,0)
      ctx.fillStyle=color
      ctx.fillText(label,0,0)
      ctx.restore()
    }
    ctx.restore()
  }
}
