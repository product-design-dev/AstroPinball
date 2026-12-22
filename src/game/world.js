import {tunnelPoint} from './tunnel.js'
import * as T from 'three'
import {backRail,walls,bumpers,bat} from './physics'

const pink=0xff469d,blue=0x425ada,ice=0x42faff,navy=0x17124e,purple=0x9987ff,gold=0xffaa25,white=0xfffaff
const pi=Math.PI
export function buildWorld(){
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
  const shadowMat=new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false})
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
  const base=paint.createLinearGradient(0,0,0,1792)
  base.addColorStop(0,'#080844');base.addColorStop(.38,'#007bc3');base.addColorStop(.75,'#11569b');base.addColorStop(1,'#0a2051')
  paint.fillStyle=base;paint.fillRect(0,0,1024,1792)
  paint.scale(102.4,102.4)
  function pool(x,z,r,color){
    const grad=paint.createRadialGradient(x,z,0,x,z,r)
    grad.addColorStop(0,color);grad.addColorStop(1,'transparent')
    paint.fillStyle=grad;paint.fillRect(x-r,z-r,2*r,2*r)
  }
  for(let i=1;i<380;i++){
    paint.fillStyle=i%4?'#dfeaff77':'#aaffffbb'
    paint.beginPath();paint.arc((i*3.82)%10,(i*i*.374)%17.2,.004+.009*(i%3),0,2*pi);paint.fill()
  }
  for(const x of [.015,8.88,10]){
    paint.shadowBlur=28;paint.shadowColor='#1ccaff'
    paint.fillStyle='#2198ef';paint.fillRect(x-.05,5,.1,12.2)
    paint.shadowBlur=0
    for(let i=0;i<28;i++){
      paint.fillStyle='#9bfaff88';paint.fillRect(x+.24,.4*i+5.2,.04,.18)
    }
  }
  for(const [u,v] of bumpers){
    const x=u*10,z=v*10
    pool(x,z,1.48,'#00faff')
    paint.strokeStyle='#7bffff';paint.lineWidth=.05
    for(let i=0;i<40;i++){
      paint.beginPath();paint.arc(x,z,.748,i*pi/20,(i+.69)*pi/20);paint.stroke()
    }
  }
  pool(7.04,7.9,1.2,'#ff17bb')
  pool(4.44,12.36,2.3,'#008cfa')
  for(const x of [2.47,6.41])pool(x,15.4,1.7,'#f830b7')
  // Printed orbital guides and inset lamps on the lacquered deck.
  function arc(x,z,r,start,end,w,color){
    paint.strokeStyle=color;paint.lineWidth=w
    paint.beginPath();paint.arc(x,z,r,start,end);paint.stroke()
  }
  for(const d of [-1,1]){
    paint.save()
    paint.translate(4.44,0);paint.scale(d,1)
    for(const r of [2,2.13,2.58])arc(0,12.36,r,-1.17,.96,.025,'#08155c77')
    for(let i=0;i<9;i++){
      const a=-1.04+i*.22,x=2.35*Math.cos(a),z=12.36+2.35*Math.sin(a)
      arc(x,z,.102,0,2*pi,.016,'#65cdfa')
      arc(x,z,.037,0,2*pi,.054,i%3?'#318fdc':'#ffcc51')
    }
    for(let i=0;i<17;i++){
      const a=i*.111-1.36
      arc(0,16.28,.78,pi+a,pi+a+.056,.16,'#41e4ff')
    }
    for(const x of [3.44,3.84]){
      paint.fillStyle='#6dfeff99';paint.fillRect(x,9.2,.021,4.06)
    }
    for(let i=0;i<9;i++){
      const z=9.6+i*.433
      arc(3.65,z,.105,0,2*pi,.022,'#a2fbff')
      arc(3.65,z,.052,0,2*pi,.045,i%3?'#00caff':'#ffd84e')
    }
    paint.restore()
  }
  for(let i=0;i<6;i++){
    const x=6.76-i*.29,z=8.57+i*.61
    pool(x,z,.32,'#ff72bf')
    arc(x,z,.112,0,2*pi,.028,'#ffcee9')
  }
  for(const [x,z,label] of [[7.04,8.79,'MOON'],[2.65,4.69,'2×'],[4.44,14.44,'A S T R O']]){
    paint.textAlign='center';paint.font='800 .21px Orbitron,system-ui'
    paint.fillStyle='#b0eeff';paint.fillText(label,x,z)
  }
  const deckMap=new T.CanvasTexture(surface)
  deckMap.anisotropy=8
  deckMap.colorSpace=T.SRGBColorSpace
  const {position,uv}=deck.geometry.attributes
  for(let i=0;i<position.count;i++)uv.setXY(i,position.getX(i)/10,1-position.getZ(i)/17.5)
  deck.material=new T.MeshStandardMaterial({map:deckMap,roughness:.58})
  for(const x of [0,8.88]){
    const side=x? -1:1
    for(const [u,z] of [[.14,11.5],[.14,13.25],[.275,14.1]]){
      shade(x+side*u*10,z,.57)
    }
  }
  for(const pts of [outline,[[8.88,17.2],...backRail.map(([x,y])=>[10*x,10*y])]]){
    for(const [h,r,color,lit] of [[.04,.17,blue,false],[.2,.116,0xb69dff,false],[.305,.038,ice,true]]){
      pipe(root,pts.map(([x,z])=>[x,h,z]),r,color,lit)
    }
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
      const rubber=slab(outline(.208),.105,navy,.092)
      const edge=slab(outline(.211),.012,ice,.205)
      edge.material=mat(ice,true)
      slab(outline(.174),.075,navy,.262)
      const cap=slab(outline(.161),.066,pink,.375)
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
      const guide=[[.03,13.83],[2.44,15.4],[2.29,15.63],[.02,14.29]].map(([u,z])=>[x+side*u,z])
      slab(guide,.19,white)
      slab(guide,.045,0x127cce,.23)
      pipe(root,[[x,.31,14.23],[x+side*2.28,.31,15.59]],.026,gold,true)
      for(let j=1;j<p.length;j++){
        const seg=p.slice(j-1,j+1)
        pipe(root,seg.map(([x,z])=>[x,.15,z]),.114,blue)
        pipe(root,seg.map(([x,z])=>[x,.27,z]),.039,white,true)
      }
    }
  }
  for(const r of [1.32,1.41,1.7])ring(root,4.44,.003,12.36,r,.014,0x368ade)
  for(let i=0;i<36;i++){
    const a=i*pi/18
    drum(root,4.44+1.55*Math.cos(a),.005,12.36+1.55*Math.sin(a),.043,.01,i%3?0x449ded:ice,true)
  }
  drum(root,4.44,.002,12.36,1.26,.01,0x232365)
  const logo=group(root,4.44,.04,12.36)
  orb(logo,0,0,0,.56,gold,.04)
  // Tuck the far half of the orbit behind the planet on the badge.
  const orbit=ring(logo,0,.012,0,.92,.062,pink)
  orbit.scale.set(1,.32,.1)
  orbit.rotation.x-=.12
  logo.rotation.y=.38
  const lights=[]
  for(let i=0;i<3;i++){
    const z=9.3+i*.51
    lights.push(pipe(root,[[3.96,.025,z+.23],[4.44,.025,z],[4.92,.025,z+.23]],.052,ice,true))
  }
  // Enamel pivot medallions with a single rolled silver edge.
  const bezel=new T.MeshStandardMaterial({color:0xd4eaff,metalness:.42,roughness:.22})
  const enamel=new T.MeshStandardMaterial({color:0x16278e,roughness:.21})
  const star=new T.Shape()
  star.moveTo(0,.116)
  star.quadraticCurveTo(.024,.025,.11,0)
  star.quadraticCurveTo(.024,-.025,0,-.116)
  star.quadraticCurveTo(-.024,-.025,-.11,0)
  star.quadraticCurveTo(-.024,.025,0,.116)
  const inlay=new T.ExtrudeGeometry(star,{depth:.003,bevelSize:.005,bevelThickness:.002,bevelSegments:2})
  inlay.rotateX(-pi/2)
  function pivotCap(o){
    drum(o,0,.287,0,.181,.015,0x423073)
    mesh(o,new T.TorusGeometry(.155,.022,12,48),bezel,0,.301,0).rotation.x=pi/2
    mesh(o,new T.CylinderGeometry(.139,.142,.022,48),enamel,0,.301,0)
    mesh(o,inlay,mat(0xffd452,true),0,.314,0)
  }
  const paddles=[0,1].map(i=>{
    const o=group(root,i?6.41:2.47,.22,15.4)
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
    layer(0,-.074,.195,.026,pink)
    pivotCap(o)
    const under=shade(0,0,.48)
    o.add(under)
    under.position.set(end*.5,-.196,0)
    under.scale.x=2.33
    return o
  })
  // The front of the helix follows the striker. Its rear seat stays fixed.
  const striker=group(root,9.44,.28,14.86)
  const steel=new T.MeshStandardMaterial({color:0xd2e0ff,metalness:.72,roughness:.28})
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
  collar(striker,.18,.252,.074,pink,.025)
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
  turnedGrip(grip,pink)
  const insert=new T.Path()
  insert.moveTo(.245,2.52)
  insert.quadraticCurveTo(.245,2.548,.216,2.548)
  insert.quadraticCurveTo(.108,2.556,0,2.556)
  turnedGrip(insert,white)
  const socket=group(root,9.44,.28,16.81)
  collar(socket,-.112,.256,.058,steel)
  collar(socket,0,.302,.18,blue,.046)
  collar(socket,.085,.242,.048,steel)
  collar(socket,.109,.156,.047,navy)
  const coil=group(root,9.44,.28,15.07)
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
  function eye(p,x,y,z,r){
    orb(p,x,y,z,r,white)
    orb(p,x,y+.035,z+r*.72,r*.73,0x1769cc)
    orb(p,x,y+.045,z+r*1.18,r*.51,navy)
    orb(p,x-r*.22,y+r*.35,z+r*1.61,r*.17,white,r*.17,r*.17,true)
  }
  function antenna(p,x,y,col){
    pipe(p,[[x*.45,y,0],[x,y+.28,0]],.025,col)
    orb(p,x,y+.28,0,.069,col,.069,.069,true)
  }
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
    ring(root,x,.025,z,.83,.025,ice)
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
    mesh(o,capGeo,mat(pink),0,0,0)
    const halo=ring(o,0,.688,0,.652,.027,0xffc6e6)
    ring(o,0,.812,0,.42,.022,white,false)
    drum(o,0,.824,0,.392,.018,0xb12787)
    for(const side of [-1,1]){
      mesh(o,new T.CylinderGeometry(.041,.049,.028,12),chrome,side*.518,.79,0)
    }
    const head=group(o,0,1.17,0)
    head.rotation.x=-.46
    const col=[0xff88c7,0x9692ff,gold][i]
    orb(head,0,0,0,.345,col,i===1?.43:.31)
    for(const d of [-1,1]){
      orb(head,d*.2,-.25,.08,.11,col,.14,.13)
      if(i!==2){eye(head,d*.117,.083,.265,.105);antenna(head,d*.205,.23,i?pink:gold)}
    }
    if(i===0){
      pipe(head,[[0,-.07,.21],[0,-.02,.57]],.092,pink)
      ring(head,0,-.02,.57,.101,.033,0xff90cb,false).rotation.x=0
      orb(head,0,-.02,.571,.079,navy,.079,.012)
    }else if(i===1)antenna(head,0,.35,pink)
    else{
      eye(head,0,.045,.27,.174)
      pipe(head,[[0,.27,0],[-.076,.36,0],[.08,.45,0],[0,.56,0]],.023,gold)
      orb(head,0,.59,0,.084,0xfffcaa,.084,.084,true)
    }
    return {head,halo,lens,strike,skirt}
  })
  shade(2.65,3.5,1.15)
  const planet=group(root,2.65,.82,3.5)
  orb(planet,0,0,0,.72,gold)
  const belt=ring(planet,0,0,0,1.04,.066,pink)
  belt.rotation.y=.37
  for(const d of [-1,1])eye(planet,d*.19,.29,.58,.122)
  pipe(planet,[[-.17,.09,.696],[0,.025,.72],[.17,.09,.696]],.019,navy)
  shade(6.52,3,1.67)
  const moon=group(root,6.52,1.18,2.9)
  moon.rotation.x=-.47
  orb(moon,0,0,0,1.24,0xb3a5ff)
  for(const [x,y,r] of [[-.78,.59,.16],[.55,.89,.12],[.93,-.24,.22],[-.85,-.44,.12]]){
    const z=Math.sqrt(1.53-x*x-y*y)
    orb(moon,x,y,z,r,0x8972d4,r,.075)
  }
  const eyes=[-1,1].map(d=>{
    const o=group(moon,d*.379,.345,1.091)
    eye(o,0,0,0,.24);return o
  })
  orb(moon,0,-.31,1.154,.54,0x080322,.49,.13)
  const tunnelParts=root.children.length
  // A clear bore with stronger reflections along the silhouette.
  const path=new T.CatmullRomCurve3(Array.from({length:81},(_,i)=>
    new T.Vector3(...tunnelPoint(i/100))))
  const glass=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`
      varying vec3 n;
      varying vec3 view;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        n=normalMatrix*normal;
        view=-p.xyz;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 n;
      varying vec3 view;
      void main(){
        vec3 normal=normalize(n);
        vec3 eye=normalize(view);
        float rim=pow(1.-abs(dot(normal,eye)),2.);
        float shine=pow(max(0.,dot(reflect(-eye,normal),normalize(vec3(-.55,.82,.18)))),16.);
        vec3 color=mix(vec3(.16,.48,.94),vec3(.78,.98,1.),rim+shine);
        gl_FragColor=vec4(color,.105+.58*rim+.48*shine);
        #include <colorspace_fragment>
      }`
  })
  mesh(root,new T.TubeGeometry(path,96,.463,48),glass,0,0,0).renderOrder=2
  const strips=[]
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
    return pipe(root,pts,width,color,true)
  }
  for(const sign of [-1,1]){
    const angle=sign===1?-.18:pi+.18
    stripe(angle,.457,.049,0x7436a9)
    strips.push(stripe(angle,.483,.032,pink))
    stripe(angle+sign*.13,.465,.011,0xffd6fb)
  }
  stripe(2.17,.462,.019,white)
  stripe(2.32,.462,.007,0xc8fcff)
  // Each gasket lies in the local cross section, perpendicular to travel.
  function gasket(t,r,w,color,lit=false){
    const pos=path.getPointAt(t)
    const part=ring(root,pos.x,pos.y,pos.z,r,w,color,lit)
    part.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),path.getTangentAt(t))
    return part
  }
  gasket(.027,.47,.083,navy)
  gasket(.015,.47,.074,pink)
  gasket(0,.469,.04,0xffc4ec,true)
  gasket(.047,.468,.023,ice,true)
  for(const t of [.34,.65]){
    gasket(t,.467,.018,0x92dfff)
    gasket(t+.006,.466,.009,white,true)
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
      const weight=T.MathUtils.smoothstep(v.z,6.83,7.76)
      v.z-=.65*(v.y-.52)*weight
      v.applyMatrix4(inverse)
      positions.setXYZ(i,v.x,v.y,v.z)
    }
    part.geometry.computeVertexNormals()
    part.geometry.computeBoundingSphere()
  }
  for(let i=0;i<5;i++){
    const [x,,z]=tunnelPoint(.04+i*.14)
    shade(x,z,.69)
  }
  // The launch crew and their runway lights sit outside the live rail.
  const platform=group(root,11.48,0,14.85)
  drum(platform,0,.19,0,1.21,1.45,blue)
  ring(platform,0,.91,0,1.16,.063,ice)
  drum(platform,0,.97,0,1.14,.12,navy)
  ring(platform,0,1.04,0,.89,.022,pink)
  const pilot=group(platform,0,1.05,0)
  pilot.rotation.y=-.61
  for(const side of [-1,1]){
    orb(pilot,side*.21,.094,.15,.164,pink,.11,.25)
    antenna(pilot,side*.33,1.01,ice)
  }
  orb(pilot,0,.55,0,.51,gold,.515,.49)
  eye(pilot,0,.72,.373,.262)
  pipe(pilot,[[-.11,.39,.46],[0,.34,.48],[.11,.39,.46]],.021,navy)
  const arm=group(pilot,-.39,.48,0)
  pipe(arm,[[0,0,0],[-.28,.12,0],[-.32,.45,0]],.081,gold)
  orb(arm,-.32,.46,0,.13,pink)
  const runway=Array.from({length:7},(_,i)=>{
    const z=13.07-i*.54
    drum(root,10.51,.15,z,.15,1.33,blue)
    ring(root,10.51,.78,z,.148,.026,white)
    return orb(root,10.51,.83,z,.139,ice,.12,.139,true)
  })
  // Lunar banks flank the live lanes.
  for(let i=0;i<26;i++){
    const side=i%2?1:-1,z=Math.floor(i/2)*2.2-8
    const x=5+side*(8.35+Math.sin(i*7)*1.22)
    const h=2.4+Math.sin(i*2)*.84
    orb(root,x,-2.1,z,3.1,i%3?0x7877df:0x9191ef,h,3.7)
    if(i%3===0){
      ring(root,x,h-2.15,z,.59,.096,0x9e9bf3,false)
      orb(root,x,h-2.07,z,.56,0x5954be,.06)
    }else if(i%3===1){
      for(const d of [-1,0,1]){
        const y=h-1.29-.31*Math.abs(d)
        pipe(root,[[x,h-2.4,z],[x+d*.33,y,z]],.036,0xf7adff)
        orb(root,x+d*.33,y,z,.091,0xffdeff,.091,.091,true)
      }
    }
  }
  for(let i=0;i<12;i++)orb(root,-11+i*3,-2,-6-i%3,4,0x626bd5,4+i%3,4)
  for(const [x,z] of [[-2,2],[12,4],[-5,11],[13,12],[1,-3],[10,-3]]){
    const top=2.5
    pipe(root,[[x,-1,z],[x+.26,1,z],[x,top,z]],.151,0xff8752)
    for(let j=0;j<8;j++){
      const a=j*pi/4
      const leaf=group(root,x,top,z);leaf.rotation.y=a
      orb(leaf,.61,0,0,.79,pink,.165,.244).rotation.z=-.37
    }
  }
  const chute=[[-7,0,7],[-4,1,3],[-3,3,-2],[0,3.6,-4],[6,2.8,-5],[12,1,-1],[14,0,6]]
  for(const [h,r,col] of [[0,.69,0x2776ff],[.18,.56,0x38c8ff]])pipe(root,chute.map(([x,y,z])=>[x,y+h,z]),r,col)
  orb(root,-1.82,-.85,8.8,1.72,0x8c84ef,2.02,1.85)
  const traveler=group(root,-1.82,1.16,8.8)
  traveler.rotation.y=.31
  for(const d of [-1,1]){
    for(let j=0;j<8;j++)drum(traveler,d*.29,j*.19,0,.126,.193,j%2?gold:pink)
    for(let j=-1;j<=1;j++)orb(traveler,d*.29+.118*j,0,.13,.1,gold,.105,.32).rotation.y=j*.41
    const h=d<0?3.94:3.44
    pipe(traveler,[[0,2.23,0],[d*.24,2.78,0],[d*.48,h,0]],.139,purple)
    orb(traveler,d*.48,h,0,.31,purple);eye(traveler,d*.48,h,.18,.225)
  }
  orb(traveler,0,1.89,-.43,.75,gold,.69,.56)
  orb(traveler,0,1.92,0,.57,purple,.76,.52)
  for(const d of [-1,1])pipe(traveler,[[d*.47,2.1,0],[d*.67,1.8,.2],[d*.41,2.04,.44]],.112,purple)
  const ball=orb(root,0,0,0,.274,white)
  // Studio reflection bands keep the chrome readable from above.
  const env=document.createElement('canvas');env.width=256;env.height=128
  const ctx=env.getContext('2d'),bands=ctx.createLinearGradient(0,0,0,128)
  ;['#12163b','#7195ff','#fff','#684abd','#ff9de8','#14164d','#fefeff','#719aff','#fff'].forEach((col,i)=>bands.addColorStop(i/8,col))
  ctx.fillStyle=bands;ctx.fillRect(0,0,256,128)
  const reflection=new T.CanvasTexture(env)
  reflection.mapping=T.EquirectangularReflectionMapping
  reflection.colorSpace=T.SRGBColorSpace
  ball.material=new T.MeshStandardMaterial({metalness:.92,roughness:.09,envMap:reflection,envMapIntensity:1.6})
  for(let i=0;i<12;i++){
    ctx.fillStyle=i%2?'#ffffff':'#182966'
    ctx.fillRect(i*22,34+i%4*4,8,19)
  }
  reflection.needsUpdate=true
  steel.envMap=reflection
  chrome.envMap=reflection
  const shadow=shade(0,0,.445)
  const locator=ring(root,0,0,0,.338,.021,white)
  const floor=mesh(root,new T.PlaneGeometry(100,100),mat(0x29276f),0,-4.5,0)
  floor.rotation.x=-pi/2
  const stars=new T.BufferGeometry()
  stars.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:950},(_,i)=>[Math.sin(i*541)*32,Math.sin(i*293)*16,-12-Math.abs(Math.sin(i))*16]).flat(),3))
  root.add(new T.Points(stars,new T.PointsMaterial({size:.062,color:0xc6eeff})))
  function update(g,time){
    pilot.scale.y=1+.04*Math.sin(time*4)+.115*g.pull
    arm.rotation.z=.24+.39*Math.sin(time*5)
    runway.forEach((light,i)=>{
      const lit=g.phase==='launch'||g.pull*7>i
      light.material=mat(lit?gold:ice,true)
    })
    striker.position.z=14.86+g.pull
    coil.position.z=15.07+g.pull
    wire.morphTargetInfluences[0]=g.pull
    gauge.forEach((tick,i)=>tick.material=mat(g.pull*10>i?(i>7?pink:ice):blue,true))
    ball.position.set(g.x*10,g.phase==='tube'?g.height:.28,g.y*10)
    ball.visible=g.phase!=='between'&&g.phase!=='over'&&(g.phase!=='tube'||g.transit<.8)
    locator.position.set(ball.position.x,.054,ball.position.z)
    locator.visible=ball.visible&&g.phase!=='tube'
    shadow.visible=ball.visible;shadow.position.set(g.x*10,.018,g.y*10)
    slings.forEach(({cap,lamps,bands},i)=>{
      const age=.16-g.sling[i]
      const pulse=g.sling[i]/.16
      cap.material.emissiveIntensity=1.65*pulse*pulse
      lamps.forEach(lamp=>lamp.material=mat(pulse>.22?gold:white,true))
      const snap=pulse*Math.cos(age*56)*Math.exp(-age*15)
      bands.forEach(band=>band.morphTargetInfluences[0]=snap)
    })
    paddles.forEach((o,i)=>o.rotation.y=(i?1:-1)*g.angles[i])
    aliens.forEach(({head,halo,lens,strike,skirt},i)=>{
      const active=g.lights&(1<<i)
      lights[i].material=mat(active?gold:0x4487cf,true)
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
      head.position.y=1.17+.016*Math.sin(time*3+i)+hit*(.13+i*.072)
      head.rotation.y=.21*Math.sin(time*2+i)+hit*(i-1)
    })
    eyes.forEach(o=>o.scale.y=g.lights===7?1:.4)
    strips.forEach(o=>o.material=mat(g.lights===7&&Math.sin(time*10)>0?white:pink,true))
    planet.rotation.y=.34*Math.sin(time)+.6*g.flash[3]
    belt.material=mat(g.mult===2?ice:pink,true)
    traveler.rotation.z=.043*Math.sin(time*2)
  }
  function dispose(){
    const resources=new Set(materials.values())
    root.traverse(o=>{if(o.geometry)resources.add(o.geometry);if(o.material)resources.add(o.material)})
    resources.forEach(r=>r.dispose())
    deckMap.dispose();reflection.dispose();shadowMat.map.dispose()
  }
  return {root,update,dispose}
}
