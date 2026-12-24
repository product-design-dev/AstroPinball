const tau=2*Math.PI


export function paintFinish(c,theme){
  const style=theme.layout
  const pearl=style==='pearl',sprint=style==='sprint'
  const base=c.createLinearGradient(0,4,6,17)
  theme.base.forEach((color,i)=>base.addColorStop(i/3,color))
  c.fillStyle=base;c.fillRect(0,0,10,17.5)
  c.save()
  c.translate(4.44,12.36)
  function line(width,color){
    c.strokeStyle=color;c.lineWidth=width;c.stroke()
  }
  function arc(r,width,color,start=0,end=tau){
    c.beginPath();c.arc(0,0,r,start,end);line(width,color)
  }
  if(sprint){
    c.beginPath();c.rect(-4.44,-12.36,8.88,17.5);c.clip()
    // Continuous stripes turn around the center and head up the left lane.
    for(const [i,[offset,width]] of [[0,.38],[.37,.21],[.62,.15],[.81,.075]].entries()){
      const color=theme.stripes[i]
      const r=1.57+offset
      c.beginPath();c.moveTo(-r,-11);c.lineTo(-r,0)
      c.arc(0,0,r,Math.PI,.25*Math.PI,true)
      c.lineTo(5.4,2*r*Math.SQRT1_2-5.4)
      line(width,color)
    }
    // Fine parallel keylines and matching speed marks frame the wordmark.
    c.lineCap='round'
    for(const side of [-1,1]){
      for(let i=0;i<3;i++){
        const d=side*(3.13+i*.16)
        c.beginPath();c.moveTo(d,1.12);c.lineTo(d-side*.34,1.48)
        line(.055,theme.stripes[i])
      }
    }
    c.transform(1,0,-.23,1,0,0)
    c.textAlign='center';c.fillStyle='#fff3e1';c.font='900 .75px Orbitron,system-ui'
    c.fillText('ASTRO',0,.12,2.49)
    c.fillStyle=theme.stripes[2];c.font='800 .17px Orbitron,system-ui'
    c.fillText('P I N B A L L',0,.46)
  }else if(pearl){
    for(const s of [-1,1]){
      c.save();c.scale(s,1)
      for(const [i,color] of ['#e7e9ff','#797fc6','#555db0'].entries()){
        const d=i*.16
        c.beginPath();c.moveTo(4.5,-5.7+d)
        c.bezierCurveTo(3,-3.4+d,.7,-3.4+d,.7+d,-.55)
        c.bezierCurveTo(.7+d,1.4,2.65,1.75+d,4.5,1.75+d)
        line(i===1?.21:.058,color)
      }
      c.restore()
    }
    c.beginPath();c.roundRect(-.52,-1.81,1.04,3.62,.52)
    c.fillStyle='#272958';c.fill();line(.046,'#eeeeff')
    c.rotate(-Math.PI/2)
    c.font='900 .41px Orbitron,system-ui';c.fillStyle='#e8eeff';c.textAlign='center'
    c.fillText('A S T R O',0,.15,2.7)
  }else{
    const metal=c.createLinearGradient(-1.4,-1.4,1.4,1.4)
    ;['#536699','#e2e9ff','#434d78','#aab8d4','#38467b'].forEach((color,i)=>metal.addColorStop(i/4,color))
    for(const s of [-1,1]){
      c.save();c.scale(s,1)
      for(const x of [2.47,2.56]){
        c.beginPath();c.moveTo(x,-9);c.lineTo(x,-4)
        c.bezierCurveTo(x,-2.2,1.3,-2.05,1.3,-1.32)
        line(.019,'#6385b7')
      }
      c.restore()
    }
    arc(1.84,.038,metal);arc(1.47,.022,metal)
    arc(1.11,.19,'#040924');arc(1.21,.024,metal)
    for(let i=0;i<72;i++){
      const a=i*tau/72
      arc(i%6?1.34:1.325,i%6?.055:.109,metal,a,a+.017)
    }
    for(let i=0;i<3;i++){
      const a=i*tau/3
      arc(1.11,.053,(theme.id==='solar'?['#ff9d38','#fff3ac','#ff5365']:['#61efff','#ae9aff','#478eff'])[i],a+.07,a+tau/3-.07)
    }
    c.textAlign='center';c.fillStyle='#d6e2ff';c.font='900 .29px Orbitron,system-ui'
    c.fillText('A S T R O',0,.05,1.62)
  }
  c.restore()
}
