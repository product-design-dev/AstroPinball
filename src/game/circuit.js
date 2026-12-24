import {tunnelPoint} from './tunnel.js'

// Place three illuminated inserts on the centerline of the tunnel scoop.
export function paintTunnelArrows(c,theme,lights){
  const [x,,z]=tunnelPoint(0)
  const half=.235,rise=.195
  c.save()
  c.lineJoin=c.lineCap='round'
  for(let j=0;j<3;j++){
    const y=z+.89+j*.44
    c.beginPath()
    c.moveTo(x-half,y+rise)
    c.lineTo(x,y)
    c.lineTo(x+half,y+rise)
    function stroke(width,color){
      c.lineWidth=width;c.strokeStyle=color;c.stroke()
    }
    stroke(.216,'#62539d')
    stroke(.18,'#160f37')
    const lens=c.createLinearGradient(0,y-.05,0,y+rise+.05)
    lens.addColorStop(0,'#ffabd9')
    lens.addColorStop(.48,theme.ink[0])
    lens.addColorStop(1,'#cb2e81')
    stroke(.115,lens)
    // Overlapping light samples keep each moving pulse continuous.
    for(let k=-6;k<=6;k++)lights.push({
      x:x+half*k/6,y:y+rise*Math.abs(k)/6,r:.06,color:1,kind:'tube',index:j
    })
  }
  c.restore()
}

// Canvas and Three.js shapes use the same four curved sides.
export function traceStar(path,w,h,cx,cy){
  path.moveTo(0,h)
  path.quadraticCurveTo(cx,cy,w,0)
  path.quadraticCurveTo(cx,-cy,0,-h)
  path.quadraticCurveTo(-cx,-cy,-w,0)
  path.quadraticCurveTo(-cx,cy,0,h)
}

export function paintStars(c){
  const white="#ffffffcc"
  const stars=[
    [1.57,7.63,.113],[1.94,7.38,.048],[2.39,9.31,.065],
    [1.46,10.32,.09],[2.06,10.68,.044],[5.74,8.45,.102],
    [5.41,8.12,.044],[7.35,10.37,.087],[6.89,10.74,.044],
    [3.14,13.88,.084],[5.93,14.02,.102],[5.61,14.24,.043],
    [1.26,8.48,.052,white],[3.09,9.63,.044,white],
    [5.52,9.34,.053,white],[7.43,11.26,.046,white],
    [2.84,14.16,.042,white],[5.13,13.99,.047,white]
  ]
  for(const [x,y,r,color] of stars){
    c.save()
    c.translate(x,y)
    c.beginPath()
    traceStar(c,r,r,r*.21,r*.24)
    c.fillStyle=color??(r>.1?'#cca9ffa8':'#bca2ff91')
    c.fill()
    c.restore()
  }
}
