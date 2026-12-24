import {traceStar} from './circuit'
import {createMoonDisplay} from './moonDisplay'
import {createPlayfield} from './playfield'
import {createMoonBall} from './moonBall'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {lunarGround,lookout} from './lunar.js'
import {createAlien,createGreeter,createMoon,createPlanet} from './aliens.js'
import {tunnelPoint} from './tunnel.js'
import * as T from 'three'
import {backRail,walls,bumpers,bat} from './physics'

const blue=0x425ada,navy=0x17124e,gold=0xffaa25,white=0xfffaff
const pi=Math.PI
export function buildWorld(theme){
  const accent=0xff3979,ice=theme.rail
  const root=new T.Group(),materials=new Map()
  const sphere=new T.SphereGeometry(1,24,16)
  function group(p,x,y,z){
    const o=new T.Group()
    p.add(o);o.position.set(x,y,z);return o
  }
  function mat(color,lit=false){
    const key=color+':'+lit
    if(!materials.has(key))materials.set(key,lit?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.34}))
    return materials.get(key)
  }
  function mesh(p,geo,m,x,y,z){
    const o=new T.Mesh(geo,m)
    o.position.set(x,y,z);p.add(o);return o
  }
  function orb(p,x,y,z,r,col,h=r,w=r,lit=false){
    const o=mesh(p,sphere,mat(col,lit),x,y,z)
    o.scale.set(r,h,w);return o
  }
  function drum(p,x,y,z,r,h,col,lit=false){
    return mesh(p,new T.CylinderGeometry(r,r,h,40),mat(col,lit),x,y,z)
  }
  function ring(p,x,y,z,r,t,col,lit=true){
    const o=mesh(p,new T.TorusGeometry(r,t,8,60),mat(col,lit),x,y,z)
    o.rotation.x=pi/2;return o
  }
  function pipe(p,pts,r,col,lit=false){
    const path=new T.CatmullRomCurve3(pts.map(v=>new T.Vector3(...v)))
    return mesh(p,new T.TubeGeometry(path,Math.max(10,pts.length*2),r,10),mat(col,lit),0,0,0)
  }
  function slab(points,h,col,base=0){
    const shape=new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)))
    const geom=new T.ExtrudeGeometry(shape,{depth:h,bevelThickness:.045,bevelSize:.04,bevelSegments:3})
    geom.rotateX(-pi/2)
    return mesh(root,geom,mat(col),0,base,0)
  }
  // A radial alpha texture gives the small models soft contact shadows.
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=96
  const c=canvas.getContext('2d'),grad=c.createRadialGradient(48,48,0,48,48,48)
  grad.addColorStop(0,'#090334ee');grad.addColorStop(.63,'#08043f9a');grad.addColorStop(1,'#09033400')
  c.fillStyle=grad;c.fillRect(0,0,96,96)
  // Decode the painted shadow colors before blending to avoid blue halos.
  const shadowMap=new T.CanvasTexture(canvas)
  shadowMap.colorSpace=T.SRGBColorSpace
  const shadowMat=new T.MeshBasicMaterial({map:shadowMap,opacity:.68,transparent:true,depthWrite:false})
  function shade(x,z,r){
    const o=mesh(root,new T.PlaneGeometry(r*2,r*2),shadowMat,x,.016,z)
    o.rotation.x=-pi/2;return o
  }
  const arch=r=>Array.from({length:51},(_,i)=>[5+r*Math.cos(i*pi/50),5-r*Math.sin(i*pi/50)])
  const outline=[[10,17.2],...arch(5),[0,17.2]]
  const deck=slab(outline,.8,0x153d99,-.85)
  const surface=document.createElement('canvas')
  surface.width=1024;surface.height=1792
  const paint=surface.getContext('2d')
  paint.scale(102.4,102.4)
  const updateLights=createPlayfield(root,paint,theme)
  const display=theme.id==='cosmic-circuit'?createMoonDisplay(root):null
  const glow=new T.Color(theme.glow??ice).getStyle()
  function pool(x,z,r,color){
    const grad=paint.createRadialGradient(x,z,0,x,z,r)
    grad.addColorStop(0,color);grad.addColorStop(1,'transparent')
    paint.save()
    paint.globalAlpha=.58
    paint.fillStyle=grad;paint.fillRect(x-r,z-r,2*r,2*r)
    paint.restore()
  }
  // Bake the reflected light and contact shadow into the lacquer once.
  const innerRadius=10*backRail[0][0]-5
  paint.save()
  paint.lineCap='round'
  paint.beginPath()
  for(const r of [5,innerRadius]){
    paint.moveTo(5+r,17.2)
    paint.arc(5,5,r,0,-pi,true)
    if(r===5)paint.lineTo(0,17.2)
  }
  for(const [,a,b] of walls.slice(0,2)){
    paint.moveTo(a[0]*10,a[1]*10)
    paint.lineTo(b[0]*10,b[1]*10)
  }
  paint.strokeStyle='#070b30'
  paint.lineWidth=.23
  paint.shadowColor='#030329ee'
  paint.shadowBlur=65
  paint.stroke()
  paint.shadowBlur=31
  paint.stroke()
  paint.globalCompositeOperation='lighter'
  paint.globalAlpha=.6
  paint.strokeStyle=glow
  paint.lineWidth=.20
  paint.shadowColor=glow
  paint.shadowBlur=34
  paint.stroke()
  paint.shadowBlur=13
  paint.stroke()
  paint.restore()
  for(const [u,v] of bumpers)pool(u*10,v*10,1.48,glow)
  pool(7.04,7.9,1.2,'#ff17bb')

  for(const x of [2.47,6.41])pool(x,15.4,1.45,'#db359c99')
  const deckMap=new T.CanvasTexture(surface)
  deckMap.anisotropy=8
  deckMap.colorSpace=T.SRGBColorSpace
  const {position,uv}=deck.geometry.attributes
  for(let i=0;i<position.count;i++)uv.setXY(i,position.getX(i)/10,1-position.getZ(i)/17.5)
  const lacquer={map:deckMap,roughness:.86,metalness:.12}
  deck.material=theme.specularIntensity==null
    ? new T.MeshStandardMaterial(lacquer)
    : new T.MeshPhysicalMaterial({...lacquer,specularIntensity:theme.specularIntensity})
  // A continuous U-shaped extrusion keeps the rails straight through the lanes
  // and concentric with the ball path through the launch bend.
  const alloy=new T.MeshStandardMaterial({color:0x91a3d9,roughness:.4,metalness:.46})
  const railBlue=mat(0x263579)
  const lightStrip=mat(theme.rail,true)
  const channel=mat(0x151850)
  function railLayer(radius,end,width,base,top,round,finish){
    const path=new T.Shape()
    const r=width/2-round
    path.moveTo(5+radius+r,-17.05)
    // A first absarc ignores moveTo, so draw the straight outer edge explicitly.
    path.lineTo(5+radius+r,-5)
    path.absarc(5,-5,radius+r,0,pi,false)
    path.lineTo(5-radius-r,-end)
    path.absarc(5-radius,-end,r,pi,2*pi,false)
    path.absarc(5,-5,radius-r,pi,0,true)
    path.lineTo(5+radius-r,-17.05)
    path.closePath()
    const geo=new T.ExtrudeGeometry(path,{depth:top-base-round*2,curveSegments:48,
      bevelThickness:round,bevelSize:round,bevelSegments:3})
    geo.rotateX(-pi/2)
    mesh(root,geo,finish,0,base+round,0)
  }
  function clampRail(x,z,angle,junction=false){
    // Keep the rounded shoulder above the .381-high light strip.
    const mount=group(root,x,.036,z)
    mount.rotation.y=angle
    mesh(mount,new RoundedBoxGeometry(junction ? .4 : .34,.18,junction ? .39 : .25,3,.047),railBlue,0,.2925,0)
    drum(mount,0,.383,0,.077,.012,navy)
    drum(mount,0,.392,0,.054,.015,alloy)
    mesh(mount,new T.BoxGeometry(.066,.005,.013),channel,0,.4,0).rotation.y=.48
  }
  for(const radius of [5,innerRadius]){
    const end=radius===5?17.05:5
    railLayer(radius,end,.29,-.039,.145,.033,channel)
    railLayer(radius,end,.242,.104,.278,.034,railBlue)
    railLayer(radius,end,.279,.234,.345,.038,alloy)
    railLayer(radius,end,.137,.338,.363,.009,channel)
    railLayer(radius,end,.071,.357,.381,.009,lightStrip)
    for(const a of [0,pi/3,2*pi/3,pi]){
      clampRail(5+radius*Math.cos(a),5-radius*Math.sin(a),a)
    }
    clampRail(5+radius,9.55,0)
    if(radius===5)clampRail(0,9.55,0)
  }
  let relief,reliefFinish
  if(theme.id==='cosmic-circuit'){
    const emblem=new T.Shape()
    traceStar(emblem,.39,.43,.078,.084)
    relief=new T.ExtrudeGeometry(emblem,{
      depth:.012,bevelSize:.024,bevelThickness:.014,bevelSegments:4,curveSegments:20
    })
    relief.rotateX(-pi/2)
    reliefFinish=new T.MeshStandardMaterial({color:0x362854,roughness:.51,metalness:.15})
  }
  const slings=[]
  for(const [i,pts] of walls.entries()){
    const p=pts.map(([x,z])=>[x*10,z*10])
    if(i>=2){
      const side=i===2?1:-1
      const x0=i===2?0:8.88
      // Wrap each layer around the three posts with tangent circular corners.
      const posts=[[1.51,12.07],[1.53,13.13],[2.34,13.61]]
      const normals=posts.map(([x,z],j)=>{
        const [u,v]=posts[(j+1)%3]
        return Math.atan2(u-x,z-v)
      })
      function outline(radius){
        const points=[]
        posts.forEach(([x,z],j)=>{
          const start=normals[(j+2)%3]
          const sweep=(start-normals[j]+2*pi)%(2*pi)
          for(let k=0;k<=20;k++){
            const a=start-sweep*k/20
            points.push([x0+side*(x+radius*Math.cos(a)),z+radius*Math.sin(a)])
          }
          // Subdivide the active face so the rubber can flex on impact.
          if(j===2)for(let k=1;k<16;k++){
            points.push([x0+side*(x+(posts[0][0]-x)*k/16+radius*Math.cos(normals[j])),
              z+(posts[0][1]-z)*k/16+radius*Math.sin(normals[j])])
          }
        })
        return points
      }
      // Bake one soft contact shadow along the entire rubber footprint.
      const footprint=outline(.208)
      paint.save()
      paint.beginPath()
      for(const [x,z] of footprint)paint.lineTo(x,z)
      paint.closePath()
      paint.fillStyle='#100b22'
      paint.shadowColor='#07041bb0'
      paint.shadowBlur=18
      paint.fill()
      paint.restore()
      const rubber=slab(footprint,.105,navy,.092)
      const edge=slab(outline(.211),.012,ice,.205)
      edge.material=mat(ice,true)
      slab(outline(.174),.075,navy,.262)
      const cap=slab(outline(.161),.066,accent,.375)
      for(const band of [rubber,edge]){
        const geom=band.geometry
        const bent=geom.attributes.position.clone()
        const nx=Math.cos(normals[2]),nz=Math.sin(normals[2])
        const length=Math.hypot(.83,1.54)
        for(let k=0;k<bent.count;k++){
          const dx=side*(bent.getX(k)-x0)-posts[0][0]
          const dz=bent.getZ(k)-posts[0][1]
          const t=(dz*nx-dx*nz)/length
          if(dx*nx+dz*nz<.19||t<=0||t>=1)continue
          const bow=.2*Math.sin(pi*t)
          bent.setX(k,bent.getX(k)+side*nx*bow)
          bent.setZ(k,bent.getZ(k)+nz*bow)
        }
        geom.morphAttributes.position=[bent]
        band.updateMorphTargets()
      }
      cap.material=cap.material.clone()
      cap.material.emissive.setHex(0xff5279)
      cap.material.emissiveIntensity=0
      slings.push({cap,lamps:[],bands:[rubber,edge]})
      for(const [u,z] of posts){
        const x=x0+side*u
        drum(root,x,.487,z,.082,.053,navy)
        drum(root,x,.52,z,.045,.02,0x99cdff)
      }
      for(const [u,z] of [[1.69,12.71],[1.96,13.19]]){
        const x=x0+side*u
        drum(root,x,.49,z,.127,.05,blue)
        slings[i-2].lamps.push(orb(root,x,.517,z,.098,white,.065,.098,true))
      }
    }else{
      const side=i===0?1:-1,x=i===0?0:8.88
      // Slope the trim beneath the heel while keeping the outside rail flush.
      const apron=group(root,x,0,0)
      apron.rotation.z=-side*.046
      // Offset the guide toward the apron to leave the impact face on the wall.
      const [[ax,az],[bx,bz]]=p.slice(1)
      const length=Math.hypot(bx-ax,bz-az)
      const guide=group(root,(ax+bx)/2,0,(az+bz)/2)
      guide.rotation.y=-Math.atan2(bz-az,bx-ax)
      const heelRadius=bat.heel*10
      const guideOffset=.109
      function guideLayer(width,height,depth,y,r,finish){
        // Cut a circular seat into the end of each rail layer.
        const profile=new T.Shape()
        const start=-width/2,half=depth/2-r
        const radius=heelRadius+r+.006
        profile.moveTo(start,-half)
        for(let k=0;k<=32;k++){
          const v=half*(2*k/32-1)
          const cut=Math.sqrt(radius**2-(v+side*guideOffset)**2)
          profile.lineTo(length/2-cut,v)
        }
        profile.lineTo(start,half)
        profile.closePath()
        const geo=new T.ExtrudeGeometry(profile,{depth:height-2*r,
          bevelThickness:r,bevelSize:r,bevelSegments:4})
        geo.rotateX(Math.PI/2)
        mesh(guide,geo,finish,0,y+height/2-r,side*guideOffset)
      }
      guideLayer(length,.166,.398,.073,.052,channel)
      guideLayer(length,.15,.38,.19,.038,railBlue)
      guideLayer(length,.231,.398,.229,.041,alloy)
      guideLayer(length-.086,.025,.137,.351,.012,channel)
      guideLayer(length-.115,.024,.071,.369,.011,lightStrip)
      // Center the wider bracket where the offset guide crosses the side rail.
      clampRail(ax,az+guideOffset*length/Math.abs(bx-ax),0,true)
      // Blend the two alloy shoulders with an arc tangent to both rails.
      const angle=Math.atan2(bz-az,Math.abs(bx-ax))
      const radius=.21
      const centerX=.1015+radius
      const centerZ=az+centerX*Math.tan(angle)+(guideOffset+.158+radius)/Math.cos(angle)
      const corner=new T.Shape()
      corner.moveTo(.07,az+.21)
      corner.lineTo(.07,centerZ)
      corner.absarc(centerX,centerZ,radius,Math.PI,1.5*Math.PI+angle,false)
      corner.lineTo(centerX+radius*Math.sin(angle),centerZ-radius*Math.cos(angle)-.04)
      corner.closePath()
      const shoulder=new T.ExtrudeGeometry(corner,{
        depth:.06,bevelSize:.038,bevelThickness:.038,bevelSegments:4
      })
      shoulder.rotateX(Math.PI/2)
      mesh(root,shoulder,alloy,x,.306,0).scale.x=side
      // One mirrored outline keeps the face, gasket and rolled rim concentric.
      function apronOutline(inset,underRails=false){
        const panel=new T.Shape()
        // Offset each arc about a fixed center so the reveal stays even.
        const left=.09,bottom=16.875
        const outer=.32,inner=.235
        const edgeZ=u=>14.16+u*Math.tan(angle)
        const centerZ=(u,r)=>edgeZ(u)+r/Math.cos(angle)
        const tangent=angle-Math.PI/2
        if(underRails){
          const run=Math.abs(bx-ax)
          const overlapEdge=az+(guideOffset+.14)*length/run
          const guideZ=u=>overlapEdge+u*Math.tan(angle)
          panel.moveTo(left+inset,guideZ(left+inset))
          const heel=run-heelRadius*1.18
          panel.lineTo(heel,guideZ(heel))
          const rimZ=u=>edgeZ(u)+inset/Math.cos(angle)
          panel.bezierCurveTo(heel+.13,guideZ(heel+.13),
            run-.17,rimZ(run-.17),run,rimZ(run))
        }else{
          panel.absarc(left+outer,centerZ(left+outer,outer),outer-inset,
            Math.PI,tangent,false)
        }
        // Follow the front bar in projection despite the panel tilt.
        const pitch=.041
        const normal=Math.PI/2-Math.atan(pitch)
        const footZ=(u,r)=>bottom-pitch*u-r*Math.hypot(1,pitch)
        const tip=(footZ(0,inner)-centerZ(0,inner))/(Math.tan(angle)+pitch)
        panel.absarc(tip,footZ(tip,inner),inner-inset,tangent,normal,false)
        panel.absarc(left+outer,footZ(left+outer,outer),outer-inset,normal,Math.PI,false)
        panel.closePath()
        return panel
      }
      function apronLayer(inset,top,depth,finish,cutout=0){
        const panel=apronOutline(inset,finish===railBlue || finish===alloy)
        if(cutout)panel.holes.push(apronOutline(cutout))
        const geometry=new T.ExtrudeGeometry(panel,{
          depth,bevelThickness:.012,bevelSize:.012,bevelSegments:4
        })
        geometry.rotateX(pi/2)
        mesh(apron,geometry,finish,0,top,0).scale.x=side
        return geometry
      }
      apronLayer(0,.207,.2,railBlue)
      apronLayer(.022,.266,.052,alloy,.086)
      apronLayer(.086,.235,.022,channel,.139)
      const face=apronLayer(.14,.241,.027,new T.MeshStandardMaterial({
        vertexColors:true,roughness:.44
      }))
      const vertices=face.attributes.position
      const tint=new T.BufferAttribute(new Float32Array(vertices.count*3),3)
      const [indigo,midnight]=(theme.panels??[0x273e82,0x101842]).map(hex=>new T.Color(hex))
      const color=new T.Color()
      for(let j=0;j<vertices.count;j++){
        const t=T.MathUtils.clamp((vertices.getZ(j)-14.64)/2.2,0,1)
        color.copy(indigo).lerp(midnight,t)
        tint.setXYZ(j,color.r,color.g,color.b)
      }
      face.setAttribute('color',tint)
      if(relief){
        for(const [u,z,size] of [[1.08,16.02,1],[1.69,16.31,.36],[.61,15.63,.28]]){
          const part=mesh(apron,relief,reliefFinish,side*u,.26,z)
          part.scale.set(size,1,size)
        }
      }
      // Recessed fasteners echo the hardware on the lockdown bar.
      for(const [u,z] of [[.44,14.875],[.44,16.56],[2.82,16.45]]){
        const cx=side*u
        drum(apron,cx,.255,z,.076,.014,navy)
        drum(apron,cx,.264,z,.052,.012,alloy)
        mesh(apron,new RoundedBoxGeometry(.064,.006,.014,2,.003),mat(navy),cx,.271,z).rotation.y=side*.55
      }
    }
  }
  // Enamel pivot medallions with a single rolled silver edge.
  const bezel=new T.MeshStandardMaterial({color:0xd4eaff,metalness:.42,roughness:.22})
  const enamel=new T.MeshStandardMaterial({color:0x16278e,roughness:.21})
  const star=new T.Shape()
  traceStar(star,.11,.116,.024,.025)
  const inlay=new T.ExtrudeGeometry(star,{depth:.003,bevelSize:.005,bevelThickness:.002,bevelSegments:2})
  inlay.rotateX(-pi/2)
  function pivotCap(o){
    drum(o,0,.287,0,.181,.015,0x423073)
    mesh(o,new T.TorusGeometry(.155,.022,12,48),bezel,0,.301,0).rotation.x=pi/2
    mesh(o,new T.CylinderGeometry(.139,.142,.022,48),enamel,0,.301,0)
    mesh(o,inlay,mat(0xffd452,true),0,.314,0)
  }
  const paddles=[0,1].map(i=>{
    // Clear the apron rim while keeping the contact shadow on the deck.
    const pivotHeight=.30
    const o=group(root,i?6.41:2.47,pivotHeight,15.4)
    const mountHeight=pivotHeight-.15
    drum(root,o.position.x,mountHeight/2,o.position.z,bat.heel*10*.9,mountHeight,navy)
    const length=bat.length*10
    const end=i?-length:length
    const angle=Math.acos((bat.heel-bat.tip)/bat.length)
    // Join the two end arcs at their common tangents.
    function layer(inset,base,depth,bevel,color){
      const heel=bat.heel*10-inset-bevel
      const tip=bat.tip*10-inset-bevel
      const shape=new T.Shape()
      shape.absarc(0,0,heel,angle,2*pi-angle,false)
      shape.absarc(length,0,tip,-angle,angle,false)
      shape.closePath()
      const geo=new T.ExtrudeGeometry(shape,{depth,bevelSize:bevel,bevelThickness:bevel,bevelSegments:4})
      geo.rotateX(-pi/2)
      if(i)geo.rotateY(pi)
      mesh(o,geo,mat(color),0,base,0)
    }
    layer(.036,-.129,.385,.025,white)
    layer(0,-.074,.195,.026,accent)
    pivotCap(o)
    const under=shade(0,0,.48)
    o.add(under)
    under.position.set(end*.5,.024-pivotHeight,0)
    under.scale.x=2.33
    return o
  })
  // The front of the helix follows the striker. Its rear seat stays fixed.
  // Clear the cabinet with the full grip radius, including spring rebound.
  const shaftY=.38
  const striker=group(root,9.44,shaftY,14.86)
  const steel=new T.MeshStandardMaterial({color:0xd2e0ff,metalness:.72,roughness:.28})
  // Player end: the lockdown bar stops at the shooter lane.
  const cabinet=group(root,0,0,17.2)
  function trim(x,y,z,w,h,d,r,finish){
    return mesh(cabinet,new RoundedBoxGeometry(w,h,d,3,r),
      finish.isMaterial?finish:mat(finish),x,y,z)
  }
  const brushed=new T.MeshStandardMaterial({color:0x9eade2,metalness:.48,roughness:.39})
  trim(5,-.265,.08,10.38,.52,.52,.105,railBlue)
  trim(5,-.285,.338,10.04,.31,.04,.018,navy)
  trim(5,-.09,.335,10.06,.035,.04,.016,lightStrip)
  trim(4.44,.091,.028,9.26,.38,.64,.115,navy)
  const apron=theme.apron?alloy.clone():alloy
  if(theme.apron)apron.color.setHex(theme.apron)
  trim(4.44,.211,.025,9.28,.235,.64,.105,apron)
  for(const x of [0,8.88,10]){
    trim(x,.14,-.023,.4,.536,.76,.105,railBlue)
    drum(cabinet,x,.413,-.02,.086,.022,navy)
    drum(cabinet,x,.428,-.02,.059,.019,white)
    trim(x,.439,-.02,.078,.006,.018,.003,navy)
  }
  // Repeat the flipper medallion on the lockdown bar.
  const crest=group(cabinet,4.44,-.012,.025)
  crest.scale.setScalar(1.18)
  pivotCap(crest)
  trim(9.44,-.095,-.19,.82,.18,.42,.066,navy)
  trim(4.44,.002,-.411,1.55,.024,.32,.012,0x080524)
  function collar(parent,z,r,length,finish,round=.018){
    const h=length/2
    const profile=new T.Path()
    profile.moveTo(0,-h)
    profile.lineTo(r-round,-h)
    profile.quadraticCurveTo(r,-h,r,-h+round)
    profile.lineTo(r,h-round)
    profile.quadraticCurveTo(r,h,r-round,h)
    profile.lineTo(0,h)
    const geo=new T.LatheGeometry(profile.getPoints(6),48)
    geo.rotateX(pi/2)
    mesh(parent,geo,finish.isMaterial?finish:mat(finish),0,0,z)
  }
  collar(striker,-.02,.247,.18,navy,.043)
  collar(striker,.1,.275,.108,steel,.032)
  collar(striker,.18,.252,.074,accent,.025)
  collar(striker,1.205,.077,2.22,steel)
  // Revolve a curved grip around the plunger shaft. The white insert sits
  // just inside the rolled lip so the seam stays clean at grazing angles.
  function turnedGrip(profile,color){
    const geo=new T.LatheGeometry(profile.getPoints(12),64)
    geo.rotateX(pi/2)
    mesh(striker,geo,mat(color),0,0,0)
  }
  collar(striker,2.18,.126,.14,navy)
  collar(striker,2.206,.148,.046,steel)
  const grip=new T.Path()
  grip.moveTo(0,2.22)
  grip.lineTo(.13,2.22)
  grip.bezierCurveTo(.21,2.22,.245,2.26,.282,2.26)
  grip.quadraticCurveTo(.35,2.26,.35,2.328)
  grip.lineTo(.35,2.462)
  grip.quadraticCurveTo(.35,2.53,.282,2.53)
  grip.lineTo(.253,2.53)
  grip.quadraticCurveTo(.244,2.53,.244,2.52)
  grip.lineTo(0,2.52)
  turnedGrip(grip,accent)
  const insert=new T.Path()
  insert.moveTo(.245,2.52)
  insert.quadraticCurveTo(.245,2.548,.216,2.548)
  insert.quadraticCurveTo(.108,2.556,0,2.556)
  turnedGrip(insert,white)
  const socket=group(root,9.44,shaftY,16.81)
  collar(socket,-.112,.256,.058,steel)
  collar(socket,0,.302,.18,blue,.046)
  collar(socket,.085,.242,.048,steel)
  collar(socket,.109,.156,.047,navy)
  const coil=group(root,9.44,shaftY,15.07)
  const turns=Array.from({length:145},(_,j)=>{
    const a=j*Math.PI/9
    return new T.Vector3(.184*Math.cos(a),.184*Math.sin(a),1.63*j/144)
  })
  // Compress the spacing between turns without flattening the wire itself.
  const spring=new T.TubeGeometry(new T.CatmullRomCurve3(turns),288,.036,12)
  const compressed=spring.attributes.position.clone()
  for(let k=0;k<compressed.count;k++){
    const t=Math.floor(k/(spring.parameters.radialSegments+1))/spring.parameters.tubularSegments
    compressed.setZ(k,compressed.getZ(k)-t)
  }
  spring.morphAttributes.position=[compressed]
  const wire=mesh(coil,spring,steel,0,0,0)
  const gauge=Array.from({length:10},(_,i)=>
    pipe(root,[[9.05,.05,14.55+i*.23],[9.155,.05,14.55+i*.23]],.033,blue))
  // Turn the skirt and molded cap once and reuse them on all three bumpers.
  const skirtProfile=new T.Path()
  skirtProfile.moveTo(.29,.032)
  skirtProfile.lineTo(.644,.032)
  skirtProfile.quadraticCurveTo(.714,.038,.714,.08)
  skirtProfile.quadraticCurveTo(.714,.102,.644,.112)
  skirtProfile.bezierCurveTo(.51,.124,.434,.215,.365,.215)
  skirtProfile.lineTo(.29,.215)
  const skirtGeo=new T.LatheGeometry(skirtProfile.getPoints(8),64)
  const capProfile=new T.Path()
  capProfile.moveTo(0,.568)
  capProfile.lineTo(.568,.568)
  capProfile.quadraticCurveTo(.673,.568,.673,.647)
  capProfile.bezierCurveTo(.673,.765,.54,.82,.409,.82)
  capProfile.lineTo(0,.82)
  const capGeo=new T.LatheGeometry(capProfile.getPoints(10),64)
  const chrome=new T.MeshStandardMaterial({color:0x8496c2,metalness:.92,roughness:.16,envMapIntensity:.75})
  const strikeGeo=new T.TorusGeometry(.552,.062,12,64)
  const aliens=bumpers.slice(0,3).map(([u,v],i)=>{
    const x=u*10,z=v*10
    shade(x,z,1.1)
    const o=group(root,x,0,z)
    const skirt=mesh(o,skirtGeo,mat(0xb0a2ed),0,0,0)
    drum(o,0,.33,0,.345,.47,navy)
    const lens=drum(o,0,.335,0,.354,.225,0xff87db,true)
    // Only the strike ring and its guide rods move when the coil fires.
    const strike=group(o,0,.458,0)
    mesh(strike,strikeGeo,chrome,0,0,0).rotation.x=pi/2
    for(const side of [-1,1]){
      mesh(strike,new T.CylinderGeometry(.041,.041,.425,16),chrome,side*.55,-.21,0)
    }
    ring(o,0,.56,0,.517,.042,navy,false)
    mesh(o,capGeo,mat(accent),0,0,0)
    const halo=ring(o,0,.688,0,.652,.027,0xffc6e6)
    ring(o,0,.812,0,.42,.022,white,false)
    drum(o,0,.824,0,.392,.018,0xb12787)
    for(const side of [-1,1]){
      mesh(o,new T.CylinderGeometry(.041,.049,.028,12),chrome,side*.518,.79,0)
    }
    const seatShadow=mesh(o,new T.PlaneGeometry(.77,.77),shadowMat,0,.835,0)
    seatShadow.rotation.x=-pi/2
    const alien=createAlien(i)
    o.add(alien.root)
    return {seatShadow,alien,halo,lens,strike,skirt}
  })
  shade(2.65,3.5,1.15)
  const planet=createPlanet()
  planet.root.position.set(2.65,1.19,3.5)
  root.add(planet.root)
  shade(6.52,3,1.67)
  const moon=createMoon()
  root.add(moon.root)
  moon.root.position.set(6.52,1.18,2.9)
  moon.root.rotation.x=-.22
  const tunnelParts=root.children.length
  // A clear bore with stronger reflections along the silhouette.
  const path=new T.CatmullRomCurve3(Array.from({length:91},(_,i)=>
    new T.Vector3(...tunnelPoint(i/100))))
  const glass=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`
      varying vec3 n;
      varying vec3 view;
      varying float travel;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        travel=uv.x;
        n=normalMatrix*normal;
        view=-p.xyz;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 n;
      varying vec3 view;
      varying float travel;
      void main(){
        vec3 normal=normalize(n);
        vec3 eye=normalize(view);
        float rim=pow(1.-abs(dot(normal,eye)),2.);
        vec3 reflected=reflect(-eye,normal);
        float softbox=pow(max(0.,dot(reflected,normalize(vec3(-.55,.82,.18)))),22.);
        float ribbon=pow(1.-abs(reflected.x+.42)*.65,48.);
        float edge=pow(1.-abs(reflected.x-.67)*.55,24.);
        float shine=(softbox*.56+ribbon*.62+edge*.28)*(gl_FrontFacing?1.:.3);
        vec3 color=mix(vec3(.11,.36,.86),vec3(.83,.77,1.),rim);
        color=mix(color,vec3(.96,.98,1.),min(1.,shine*2.));
        gl_FragColor=vec4(color,(.08+.54*rim+shine)*(1.-smoothstep(.84,1.,travel)));
        #include <colorspace_fragment>
      }`
  })
  mesh(root,new T.TubeGeometry(path,96,.463,48),glass,0,0,0).renderOrder=2
  const signal=new T.MeshStandardMaterial({color:0xff469d,emissive:0xff197c,emissiveIntensity:.36,roughness:.32})
  const up=new T.Vector3(0,1,0)
  function stripe(angle,radius,width,color){
    const pts=Array.from({length:81},(_,i)=>{
      const t=i/80
      const tangent=path.getTangentAt(t)
      const side=new T.Vector3().crossVectors(tangent,up).normalize()
      const top=new T.Vector3().crossVectors(side,tangent)
      return path.getPointAt(t).addScaledVector(side,radius*Math.cos(angle))
        .addScaledVector(top,radius*Math.sin(angle)).toArray()
    })
    // Taper the trim into the shadow inside the moon.
    const rail=pipe(root,pts,width,color,true)
    const {position,uv}=rail.geometry.attributes
    const centerline=rail.geometry.parameters.path
    const vertex=new T.Vector3()
    for(let i=0;i<position.count;i++){
      const t=uv.getX(i)
      if(t<.84)continue
      vertex.fromBufferAttribute(position,i).lerp(centerline.getPointAt(t),T.MathUtils.smoothstep(t,.84,.97))
      position.setXYZ(i,vertex.x,vertex.y,vertex.z)
    }
    return rail
  }
  for(const sign of [-1,1]){
    const angle=sign===1?-.18:pi+.18
    stripe(angle,.457,.044,navy).material=brushed
    stripe(angle,.48,.028,accent).material=signal
    stripe(angle+sign*.099,.467,.007,0xffd6fb)
  }
  function gasket(t,r,w,finish){
    const pos=path.getPointAt(t)
    const part=ring(root,pos.x,pos.y,pos.z,r,w,navy,false)
    part.material=finish
    part.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),path.getTangentAt(t))
    return part
  }
  // Revolved sections give the inlet a rolled outer shell and a recessed bore.
  const inlet=path.getPointAt(0)
  function inletSection(profile,finish){
    const section=new T.LatheGeometry(profile.getPoints(6),80)
    section.rotateX(pi/2)
    mesh(root,section,finish,inlet.x,inlet.y,inlet.z)
  }
  const shell=new T.Path()
  shell.moveTo(.446,-.28)
  shell.lineTo(.495,-.28)
  shell.quadraticCurveTo(.59,-.26,.59,-.135)
  shell.lineTo(.59,-.035)
  shell.quadraticCurveTo(.59,.055,.51,.055)
  shell.lineTo(.445,.055)
  shell.lineTo(.446,-.28)
  inletSection(shell,mat(0x4547ae))
  const lining=new T.Path()
  lining.moveTo(.45,.064)
  lining.quadraticCurveTo(.386,.064,.386,-.008)
  lining.lineTo(.386,-.16)
  lining.quadraticCurveTo(.386,-.24,.45,-.28)
  lining.lineTo(.45,.064)
  inletSection(lining,mat(0x20174e))
  // Keep the face trim coaxial with the housing, independent of the curve tangent.
  function lip(r,w,z,finish){
    mesh(root,new T.TorusGeometry(r,w,24,96),finish,inlet.x,inlet.y,inlet.z+z)
  }
  lip(.506,.047,.05,brushed)
  lip(.436,.035,.064,signal)
  lip(.429,.012,.095,mat(0xffceef,true))
  gasket(.047,.526,.021,steel)
  gasket(.06,.476,.023,brushed)
  for(const t of [.34,.65]){
    gasket(t,.464,.023,steel)
    gasket(t+.005,.468,.01,mat(0xe7dcff,true))
  }
  // Rake the open end upward so the bore reads from the overhead camera.
  // Apply the same cut to glass, trim and gaskets, leaving the centerline intact.
  const v=new T.Vector3()
  for(const part of root.children.slice(tunnelParts)){
    part.updateMatrix()
    const inverse=part.matrix.clone().invert()
    const positions=part.geometry.attributes.position
    for(let i=0;i<positions.count;i++){
      v.fromBufferAttribute(positions,i).applyMatrix4(part.matrix)
      const weight=T.MathUtils.smoothstep(v.z,6.73,7.6)
      v.z-=.65*(v.y-.52)*weight
      // Sink the lower arc into the deck, opening the sill for the ramp.
      const foot=weight*(1-T.MathUtils.smoothstep(v.y,.04,.55))
      v.x+=(v.x-inlet.x)*.24*foot
      v.y-=.34*foot
      v.applyMatrix4(inverse)
      positions.setXYZ(i,v.x,v.y,v.z)
    }
    part.geometry.computeVertexNormals()
    part.geometry.computeBoundingSphere()
  }
  // A shallow scoop with a flush leading edge and raised guide rails.
  function scoopPoint(u,t){
    const width=.36+.18*t*t+.085*(1-T.MathUtils.smoothstep(t,.35,.63))
    const y=.002+(1-t)*(.145+.085*u**4)
    return [inlet.x+u*width,y,7.68+t*.84]
  }
  const scoop=new T.PlaneGeometry(1,1,32,24)
  const surfacePoints=scoop.attributes.position
  for(let i=0;i<surfacePoints.count;i++){
    surfacePoints.setXYZ(i,...scoopPoint(2*surfacePoints.getX(i),.5-surfacePoints.getY(i)))
  }
  scoop.computeVertexNormals()
  const rampColors=new T.BufferAttribute(new Float32Array(surfacePoints.count*4),4)
  for(let i=0;i<surfacePoints.count;i++){
    const t=1-scoop.attributes.uv.getY(i)
    rampColors.setXYZW(i,1,1,1,T.MathUtils.smoothstep(t,0,.45))
  }
  scoop.setAttribute('color',rampColors)
  mesh(root,scoop,new T.MeshStandardMaterial({color:0x29358a,vertexColors:true,transparent:true,roughness:.4}),0,0,0)
  if(theme.id!=='cosmic-circuit'){
    const arrow=[[-.14,.85],[0,.73],[.14,.85]].map(([x,t])=>{
      const [,y,z]=scoopPoint(0,t)
      return [inlet.x+x,y+.006,z]
    })
    pipe(root,arrow,.016,ice,true)
    for(const tip of [arrow[0],arrow[2]])orb(root,...tip,.016,ice,.016,.016,true)
  }
  for(const side of [-1,1]){
    const guide=Array.from({length:21},(_,i)=>scoopPoint(side,.32+.68*i/20))
    pipe(root,guide,.046,navy)
    pipe(root,guide.map(([x,y,z])=>[x,y+.026,z]),.032,0xcddaff)
    const [x,y,z]=guide[20]
    orb(root,x,y,z,.046,navy)
    orb(root,x,y+.026,z,.032,0xcddaff)
  }
  for(let i=0;i<5;i++){
    const [x,,z]=tunnelPoint(.04+i*.14)
    shade(x,z,.85)
  }
  // The greeter sits outside the live rail.
  const greeter=createGreeter()
  const stage=group(root,lookout.x,lookout.y,lookout.z)
  stage.rotation.y=-.63
  stage.add(greeter.root)
  const footprint=mesh(stage,new T.PlaneGeometry(1.12,.74),shadowMat,0,.006,0)
  footprint.rotation.x=-pi/2
  const landscape=lunarGround()
  root.add(landscape)
  // Studio reflection bands keep the chrome readable from above.
  const env=document.createElement('canvas');env.width=256;env.height=128
  const ctx=env.getContext('2d'),bands=ctx.createLinearGradient(0,0,0,128)
  ;['#12163b','#7195ff','#fff','#684abd','#ff9de8','#14164d','#fefeff','#719aff','#fff'].forEach((col,i)=>bands.addColorStop(i/8,col))
  ctx.fillStyle=bands;ctx.fillRect(0,0,256,128)
  const reflection=new T.CanvasTexture(env)
  reflection.mapping=T.EquirectangularReflectionMapping
  reflection.colorSpace=T.SRGBColorSpace
  const {ball,move:moveBall}=createMoonBall(reflection)
  root.add(ball)
  for(let i=0;i<12;i++){
    ctx.fillStyle=i%2?'#ffffff':'#182966'
    ctx.fillRect(i*22,34+i%4*4,8,19)
  }
  reflection.needsUpdate=true
  // Reuse the cabinet reflection at a low intensity for a broad satin sheen.
  if(theme.id==='cosmic-circuit'){
    deck.material.roughness=.51
    deck.material.metalness=.06
    deck.material.specularIntensity=.36
    deck.material.envMap=reflection
    deck.material.envMapIntensity=.19
  }
  alloy.envMap=reflection
  brushed.envMap=reflection
  steel.envMap=reflection
  chrome.envMap=reflection
  const shadow=shade(0,0,.445)
  const locator=ring(root,0,0,0,.338,.021,white)
  const floor=mesh(root,new T.PlaneGeometry(100,100),mat(0x29276f),0,-4.5,0)
  floor.rotation.x=-pi/2
  const stars=new T.BufferGeometry()
  stars.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:950},(_,i)=>[Math.sin(i*541)*32,Math.sin(i*293)*16,-12-Math.abs(Math.sin(i))*16]).flat(),3))
  root.add(new T.Points(stars,new T.PointsMaterial({size:.062,color:0xeee6ff})))
  let moonLights=0
  let greetingGame,greetingStart,lastWave
  function update(g,time,camera,started=true){
    updateLights(g,time,started)
    display?.update(g,time)
    if(!started||g!==greetingGame){
      greetingGame=g
      greetingStart=time
      lastWave=time
    }
    // Wait for a quiet moment, even if the wave is overdue.
    const quiet=(g.phase==='ready'&&!g.charging)||
      (g.phase==='live'&&g.y<.85&&Math.hypot(g.vx,g.vy)<1.6)
    if(started&&!g.paused&&quiet&&time-lastWave>=24)lastWave=time
    const progress=Math.min(1,(time-lastWave)/1.15)
    const wrist=progress<1 ? .18*Math.sin(2*pi*progress)*Math.sin(pi*progress)**2:0
    greeter.animate(time-greetingStart,g.pull,wrist)
    footprint.position.x=greeter.root.position.x
    striker.position.z=14.86+g.pull
    coil.position.z=15.07+g.pull
    wire.morphTargetInfluences[0]=g.pull
    gauge.forEach((tick,i)=>tick.material=mat(g.pull*10>i?(i>7?accent:ice):blue,true))
    moveBall(g.x*10,g.phase==='tube'?g.height:.28,g.y*10,g.phase==='ready'&&!g.pull)
    // Let a drained ball disappear under the apron before the physics reset.
    if(g.phase==='live')ball.position.y-=.64*T.MathUtils.smoothstep(g.y,1.646,1.69)
    ball.visible=g.phase!=='between'&&g.phase!=='over'&&(g.phase!=='tube'||g.transit<.8)
    locator.position.set(ball.position.x,.054,ball.position.z)
    locator.visible=ball.visible&&g.phase!=='tube'&&ball.position.y>0
    shadow.visible=ball.visible&&ball.position.y>0;shadow.position.set(g.x*10,.018,g.y*10)
    slings.forEach(({cap,lamps,bands},i)=>{
      const age=.16-g.sling[i]
      const pulse=g.sling[i]/.16
      cap.material.emissiveIntensity=1.65*pulse*pulse
      lamps.forEach(lamp=>lamp.material=mat(pulse>.22?gold:white,true))
      const snap=pulse*Math.cos(age*56)*Math.exp(-age*15)
      bands.forEach(band=>band.morphTargetInfluences[0]=snap)
    })
    paddles.forEach((o,i)=>o.rotation.y=(i?1:-1)*g.angles[i])
    aliens.forEach(({seatShadow,alien,halo,lens,strike,skirt},i)=>{
      const active=g.lights&(1<<i)
      const age=.24-g.flash[i]
      const snap=Math.min(1,age/.03)*(1-T.MathUtils.smoothstep(age,.045,.12))
      const hit=Math.sin(g.flash[i]*pi/.24)
      // Brief overshoot as the spring lifts the strike ring back to its stop.
      const release=T.MathUtils.clamp((age-.105)/.135,0,1)
      const rebound=.052*Math.sin(2*pi*release)*(1-release)**2
      strike.position.y=.458-.173*snap+rebound
      skirt.scale.y=1-.24*snap
      halo.material=mat(age<.095?white:active?ice:0xffc6e6,true)
      lens.material=mat(age<.095?white:active?ice:0xff87db,true)
      seatShadow.scale.setScalar(1-.28*hit)
      const [u,v]=bumpers[i]
      const view=camera?.position
      const elevation=view&&i===2 ? Math.atan2(view.y-1.24,Math.hypot(view.x-u*10,view.z-v*10)) : undefined
      alien.animate(time,hit,(g.x-u)*10,elevation)
    })
    // A jackpot clears the lights on entry. Hold the expression until the ball returns.
    if(g.phase!=='tube')moonLights=g.lights
    moon.animate(time,moonLights,camera)
    signal.emissiveIntensity=moonLights===7 ? 1.35+.75*Math.sin(time*4) : .36
    const planetView=camera?.position
    const tilt=planetView ? Math.atan2(planetView.y-1.19,Math.hypot(planetView.x-2.65,planetView.z-3.5)) : 0
    planet.animate(time,g.flash[3],g.x*10-2.65,g.mult,tilt)
  }
  function dispose(){
    const resources=new Set(materials.values())
    root.traverse(o=>{
      if(o.isInstancedMesh)resources.add(o)
      if(o.geometry)resources.add(o.geometry)
      if(o.material)resources.add(o.material)
    })
    resources.forEach(r=>r.dispose())
    landscape.traverse(o=>o.material?.map?.dispose())
    display?.dispose()
    deckMap.dispose();reflection.dispose();shadowMat.map.dispose()
  }
  return {root,update,dispose}
}
