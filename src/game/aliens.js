import {MarchingCubes} from 'three/addons/objects/MarchingCubes.js'
import * as T from 'three'

const ink=0x200e44
function characterParts(){
  const materials=new Map()
  const sphere=new T.SphereGeometry(1,32,22)
  function add(parent,geometry,color,x=0,y=0,z=0){
    if(!materials.has(color))materials.set(color,color==='light'
      ?new T.MeshBasicMaterial({color:0xfffafa})
      :new T.MeshStandardMaterial({color,roughness:color===ink ? .34 : .55}))
    const obj=new T.Mesh(geometry,materials.get(color))
    obj.position.set(x,y,z)
    parent.add(obj)
    return obj
  }
  function oval(parent,color,x,y,z,w,h=w,d=w){
    const obj=add(parent,sphere,color,x,y,z)
    obj.scale.set(w,h,d)
    return obj
  }
  function line(parent,color,r,points){
    const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
    return add(parent,new T.TubeGeometry(path,Math.max(20,points.length*2),r,12),color)
  }

  function makeEye(socket,x,y,z,r,rim,expressive=false,white=0xffc8ee){
    const eye=new T.Group()
    socket.add(eye)
    eye.position.set(x,y,z)
    eye.scale.setScalar(r)
    const iris=new T.Group()
    add(eye,new T.TorusGeometry(1,.084,16,64),rim)
    oval(eye,white,0,0,-.12,.98,.98,.72)
    // Rotate curved patches about the eyeball center so the pupil stays flush.
    const globe=new T.Group()
    eye.add(globe)
    globe.position.z=-.12
    globe.scale.set(.98,.98,.72)
    globe.add(iris)
    function patch(radius,angle,color){
      const cap=new T.SphereGeometry(radius,48,16,0,2*Math.PI,0,angle)
      cap.rotateX(Math.PI/2)
      return add(iris,cap,color)
    }
    if(expressive){
      patch(1.009,.77,0x4b308d)
      patch(1.016,.707,0x7563eb)
      patch(1.024,.555,0x211139)
      const glints=[oval(iris,'light',-.265,.325,.966,.163),oval(iris,'light',.297,-.177,.983,.069)]
      // Two shells roll over the globe, keeping the pupil round during blinks.
      const lids=[1,-1].map(side=>{
        const cap=new T.SphereGeometry(1.057,48,20,0,Math.PI*2,0,Math.PI/2)
        if(side<0)cap.rotateZ(Math.PI)
        return add(globe,cap,rim)
      })
      return {eye,iris,lids,glints}
    }
    patch(1.009,.595,0x7662ce)
    patch(1.017,.39,0x291443)
    oval(iris,'light',-.215,.247,.963,.123)
    oval(iris,'light',.225,.12,.998,.052)
    return {eye,iris,r,x}
  }
  return {add,oval,line,makeEye,materials}
}

// Local origin is the seat on the bumper. Faces point down-table (+Z).
export function createAlien(index){
  const root=new T.Group()
  const face=new T.Group()
  root.add(face)
  root.position.y=.833
  const pink=index===0,jelly=index===1
  face.position.y=jelly ? .409 : pink ? .369 : .383
  face.rotation.x=jelly ? -.105 : pink ? -.27 : -.15
  const skin=[0xff94c2,0x8d8aff,0xff9722][index]
  const shade=[0xce327a,0x7462dd,0xff641b][index]
  const accent=[0x6ef4f0,0xff85ca,0xff6639][index]
  const {add,oval,line,makeEye,materials}=characterParts()
  // Revolve the jelly bell from the tucked underside to the rounded crown.
  function jellyBell(){
    const profile=new T.Path()
    profile.moveTo(0,-.278)
    profile.bezierCurveTo(.24,-.278,.248,-.355,.346,-.355)
    profile.bezierCurveTo(.446,-.355,.454,-.281,.398,-.212)
    profile.bezierCurveTo(.287,-.075,.369,.388,0,.388)
    return new T.LatheGeometry(profile.getPoints(16),144)
  }
  const body=jelly ? jellyBell() : new T.SphereGeometry(1,64,40)
  const pos=body.attributes.position
  const colors=[]
  const low=new T.Color(shade),high=new T.Color(skin),light=new T.Color(0xffecd8)
  const c=new T.Color()
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
    if(jelly){
      // Gather the hem into soft lobes, fading the grooves into the dome.
      const hem=T.MathUtils.smoothstep(-y,.045,.34)
      const fold=(1+Math.cos(9*Math.atan2(x,z)))*.5
      const groove=hem*fold**2
      // Extend the rounded tips to the seat, cancelling the head tilt at the feet.
      const reach=hem*(1-fold**2)
      const width=1-.25*groove+.115*reach
      const bottom=(-face.position.y+Math.sin(face.rotation.x)*z*width)/Math.cos(face.rotation.x)
      pos.setXYZ(i,x*width,y+.056*groove+reach*(bottom+.355),z*width)
      c.copy(low).lerp(high,T.MathUtils.smoothstep(y,-.37,.14))
      c.lerp(light,.17*Math.max(0,y/.388)**3)
      c.multiplyScalar(1-.27*groove)
      colors.push(c.r,c.g,c.b)
      continue
    }
    const width=pink ? .39*(1-.115*y):.386*(1-.11*y)
    pos.setXYZ(i,x*width,y*(pink ? .334 : .319),z*width*.87)
    c.copy(low).lerp(high,T.MathUtils.smoothstep(y,-1,.18))
    c.lerp(light,.22*Math.max(0,y)**3)
    // Soft contact shading where the fins meet the body, and under the belly.
    const finDistance=(Math.abs(x)-.95)**2+(y+.1)**2+(z-.31)**2
    const underFin=pink ? 0 : Math.exp(-18*finDistance)
    c.multiplyScalar(1-.36*underFin-.25*Math.max(0,-y)**4)
    colors.push(c.r,c.g,c.b)
  }
  body.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  body.computeVertexNormals()
  const bodyMat=new T.MeshStandardMaterial({
    vertexColors:true,roughness:.46,
    emissive:[0xff337e,0x6145f4,0xff4711][index],emissiveIntensity:.18
  })
  face.add(new T.Mesh(body,bodyMat))

  const eyes=[]
  const gaze=new T.Group()
  if(index===2)face.add(gaze)
  let horn
  function eye(x,y,z,r){
    const part=makeEye(index===2 ? gaze : face,x,y,z,r,[0xff669e,0x8472ef,0xff8822][index])
    part.eye.rotation.y=x*(jelly ? 3.4 : 2.3)
    part.eye.rotation.x=pink ? -.31 : jelly ? -.45 : -.2
    part.iris.rotation.x=pink ? .32 : jelly ? .19 : .055
    eyes.push(part)
  }
  if(index===2){
    eye(0,.058,.309,.127)
    const mouth=new T.Group()
    gaze.add(mouth)
    mouth.position.set(0,-.143,.316)
    mouth.rotation.x=.41
    const lining=new T.Path()
    lining.moveTo(0,.002)
    lining.quadraticCurveTo(.029,.002,.035,.017)
    const lip=new T.Path()
    lip.moveTo(.032,.014)
    lip.bezierCurveTo(.035,.025,.046,.02,.05,-.016)
    for(const [profile,color] of [[lining,0x07050c],[lip,0xff7826]]){
      const surface=new T.LatheGeometry(profile.getPoints(16),48)
      surface.rotateX(Math.PI/2)
      add(mouth,surface,color).material.side=T.BackSide
    }
  }else if(jelly){
    for(const side of [-1,1])eye(side*.122,.166,.247,.093)
    const smile=new T.Shape()
    smile.moveTo(-.087,.033)
    smile.quadraticCurveTo(0,.01,.087,.033)
    smile.bezierCurveTo(.089,.002,.052,-.056,0,-.056)
    smile.bezierCurveTo(-.052,-.056,-.089,.002,-.087,.033)
    const mouth=new T.ShapeGeometry(smile,20)
    const points=mouth.attributes.position
    // Follow the bell's taper and round front.
    for(let i=0;i<points.count;i++){
      const r=.339-.21*points.getY(i)
      points.setZ(i,Math.sqrt(r*r-points.getX(i)**2))
    }
    mouth.computeVertexNormals()
    add(face,mouth,ink,0,.017,0)
    oval(face,0xff759e,0,-.016,.348,.046,.017,.006)
  }else for(const s of [-1,1])eye(s*.148,.073,.285,.116)

  for(const s of [-1,1]){
    if(index===2){
      for(const d of [-1,1]){
        const foot=[s*.235,.043,d*.204]
        line(root,0xff9020,.045,[[s*.124,.292,d*.109],[s*.196,.142,d*.174],foot])
        oval(root,0xff9020,...foot,.045)
      }
      oval(face,skin,s*.389,.012,.109,.117,.056,.059).rotation.z=s*.04
      oval(face,skin,s*.359,.107,.006,.12,.052,.052).rotation.z=s*.92
      continue
    }
    if(pink){
      oval(root,0xff6fa8,s*.171,.087,.138,.116,.089,.139).rotation.y=s*.33
      oval(face,0xff5889,s*.243,-.069,.264,.065,.024,.015).rotation.y=s*.72
      oval(face,0xffb6d3,s*.229,-.065,.287,.012)
      oval(face,skin,s*.355,-.081,.018,.075,.134,.102).rotation.z=s*.58
    }
  }

  if(index===2)materials.get(0xff9020).emissive.setHex(0x772306)

  if(pink){
    const bell=new T.Path()
    bell.moveTo(.103,0)
    bell.bezierCurveTo(.062,.062,.068,.088,.098,.124)
    bell.bezierCurveTo(.121,.166,.055,.189,.053,.144)
    bell.lineTo(.044,.114)
    horn=add(face,new T.LatheGeometry(bell.getPoints(14),48),0xff71a9,0,-.101,.295)
    horn.rotation.x=1.51
    oval(horn,0x8a2854,0,.139,0,.058,.009,.058)
    oval(horn,0x491937,0,.143,0,.042,.008,.042)
  }

  const crown=new T.Group()
  face.add(crown)
  crown.position.y=jelly ? .321 : .216
  if(index===2){
    // The short feeler ends in a fork. The taller one coils around a tilted axis.
    line(crown,skin,.018,[[-.093,.04,0],[-.139,.248,0],[-.189,.395,0]])
    line(crown,skin,.019,[[-.272,.38,0],[-.188,.395,0],[-.158,.436,0],[-.169,.483,0]])
    for(const [x,y] of [[-.272,.38],[-.169,.483]])oval(crown,skin,x,y,0,.019)
    const spring=new T.Group()
    crown.add(spring)
    spring.position.set(.059,.058,.076)
    spring.rotation.z=-.4
    const coil=Array.from({length:49},(_,i)=>{
      const t=i/48,a=t*Math.PI*4.5+Math.PI*.52,r=.079*Math.min(1,t*8,(1-t)*8)
      return [r*Math.cos(a),.09+t*.196,r*Math.sin(a)]
    })
    line(spring,skin,.019,[[0,0,0],[0,.066,0],...coil,[0,.32,0],[0,.404,0]])
    const bulb=oval(spring,0xffdf72,0,.462,0,.14)
    bulb.material.emissive.setHex(0xffcf73)
    bulb.material.roughness=.29
    const glow=new T.Mesh(new T.PlaneGeometry(.83,.83),new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:`
        varying vec2 vUv;
        void main(){
          vUv=uv;
          vec4 center=modelViewMatrix*vec4(0.,0.,0.,1.);
          center.xy+=position.xy;
          gl_Position=projectionMatrix*center;
        }`,
      fragmentShader:`
        varying vec2 vUv;
        void main(){
          float falloff=1.-smoothstep(0.,.5,length(vUv-.5));
          gl_FragColor=vec4(1.,.32,.33,.94*falloff*falloff);
        }`
    }))
    glow.position.copy(bulb.position)
    spring.add(glow)
  }else for(const s of jelly?[-1,0,1]:[-1,1]){
    const x=s*(jelly ? .223 : .217),y=pink ? .264 : s ? .318 : .49
    line(crown,jelly ? 0xf38bc9 : skin,.023,[[x*.42,0,0],[x*.63,y*.64,0],[x,y,0]])
    oval(crown,accent,x,y,0,jelly ? (s ? .09 : .102) : .079)
    oval(crown,'light',x-.024,y+.031,jelly ? (s ? .078 : .091) : .062,.016)
  }
  function animate(time,hit,ballX,elevation=.16){
    const phase=time*2.6+index*2
    const blink=(time+index*1.31)%(3.7+index*.39)
    const open=1-.93*Math.max(0,1-Math.abs(blink-.58)/.085)
    // Roll the socket up the body on overhead shots, leaving the legs planted.
    if(index===2)gaze.rotation.x=-T.MathUtils.clamp((elevation-.16)*.77,0,.72)
    for(const {eye,iris,r,x} of eyes){
      eye.scale.y=r*open
      eye.scale.z=r*(.54+.46*open)
      iris.rotation.y=(index===2 ? -.2 : -x*2.1)+.15*Math.tanh(ballX*.56)
    }
    if(horn)horn.scale.y=1+.28*hit
    if(jelly)face.scale.set(1+.09*hit,1-.1*hit,1+.09*hit)
    crown.rotation.z=.08*Math.sin(phase)+.29*hit
    face.rotation.z=jelly ? 0 : .055*Math.sin(phase*.72)+.14*hit*(index-1)
    if(pink)face.rotation.z+=.095
    const size=jelly ? .91 : 1
    root.scale.set(size,size*(1+.018*Math.sin(phase)+.09*hit),size)
    root.rotation.y=index===2
      ? .51+.12*Math.tanh(ballX*.56)+.04*Math.sin(phase)+hit*.25
      : .08*Math.sin(phase*.64)+.14*Math.tanh(ballX*.56)+hit*(index-1)*.42
    if(jelly)root.rotation.y+=.31
    root.position.y=.833+hit*(.13+index*.072)
  }
  return {root,animate}
}

export function createGreeter(){
  const {add,oval,line,makeEye}=characterParts()
  const skin=0xba91ff,orange=0xff922b
  const root=new T.Group()
  function joint(parent,x,y,z){
    const group=new T.Group()
    parent.add(group)
    group.position.set(x,y,z)
    return group
  }
  const torso=joint(root,0,.77,0)
  const body=new T.SphereGeometry(1,48,32)
  const pos=body.attributes.position
  const colors=[]
  const low=new T.Color(0x774ac5),high=new T.Color(0xd6aeff)
  for(let i=0;i<pos.count;i++){
    const y=pos.getY(i),width=.36*(1-.26*y)
    pos.setXYZ(i,pos.getX(i)*width,y*.388,pos.getZ(i)*width*.91)
    const c=low.clone().lerp(high,T.MathUtils.smoothstep(y,-1,.65))
    colors.push(c.r,c.g,c.b)
  }
  body.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  body.computeVertexNormals()
  torso.add(new T.Mesh(body,new T.MeshStandardMaterial({
    vertexColors:true,roughness:.46,emissive:0x8036fe,emissiveIntensity:.18
  })))
  const stalks=[]
  const legs=[]
  const legMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.46})
  for(const s of [-1,1]){
    const leg=joint(root,s*.18,.055,0)
    legs.push(leg)
    const stripe=line(leg,orange,.058,[[0,0,0],[-s*.046,.21,.038],[-s*.019,.49,0]])
    const bands=[]
    for(let i=0;i<stripe.geometry.attributes.uv.count;i++){
      const t=stripe.geometry.attributes.uv.getX(i)
      bands.push(...(Math.floor(t*7)%2 ? [1,.09,.37] : [1,.33,.024]))
    }
    stripe.geometry.setAttribute('color',new T.Float32BufferAttribute(bands,3))
    stripe.material=legMaterial
    for(const toe of [-1,0,1]){
      oval(root,orange,s*.18+toe*.064,.054,.063,.054,.052,.123).rotation.y=toe*.66
    }
    const stalk=joint(torso,s*.122,.218,0)
    const h=s<0 ? .52 : .455
    line(stalk,skin,.064,[[0,0,0],[s*.072,h*.42,-.024],[s*.119,h,.014]])
    const pod=joint(stalk,s*.119,h,.014)
    oval(pod,skin,0,0,0,.208,.212,.189)
    const part=makeEye(pod,0,0,.102,.171,0xa57ce4,true)
    stalks.push({stalk,pod,s,...part})
    oval(torso,0xff86c4,s*.192,.074,.248,.063,.028,.017).rotation.y=s*.6
  }
  const smile=[[-.081,.082,.298],[-.046,.05,.318],[0,.04,.326],[.046,.05,.318],[.081,.082,.298]]
  line(torso,ink,.014,smile)
  for(const p of [smile[0],smile[4]])oval(torso,ink,...p,.014)
  const shape=new MarchingCubes(52,new T.MeshStandardMaterial({color:skin,roughness:.5}),false,false,22000)
  shape.isolation=0
  function union(a,b,k){
    const h=Math.max(0,k-Math.abs(a-b))/k
    return Math.min(a,b)-h*h*k*.25
  }
  for(let i=0;i<52;i++)for(let j=0;j<52;j++)for(let k=0;k<52;k++){
    const x=(i-26)*.01,y=(j-26)*.01,z=(k-26)*.01
    let f=Math.hypot(x*.86,y*.96,z*1.23)-.094
    for(const [base,u,v,w,r] of [
      [-.063,-.118,.142,.009,.039],
      [-.012,-.018,.182,.012,.042],
      [.041,.077,.159,.013,.04],
      [.065,.151,.043,.029,.043]
    ]){
      const dx=u-base
      const t=T.MathUtils.clamp(((x-base)*dx+y*v+z*w)/(dx*dx+v*v+w*w),0,1)
      f=union(f,Math.hypot(x-base-dx*t,y-v*t,z-w*t*t)-r-.012*(1-t),.023)
    }
    shape.setCell(i,j,k,-f)
  }
  shape.update()
  const count=shape.geometry.drawRange.count
  const arms=[-1,1].map(s=>{
    const hand=joint(torso,0,0,0)
    const model=new T.Mesh(shape.geometry.clone(),shape.material)
    model.scale.set(-s*.234,.234,.234)
    hand.add(model)
    const curve=new T.CatmullRomCurve3(Array.from({length:4},()=>new T.Vector3()))
    const arm=add(torso,new T.TubeGeometry(new T.LineCurve3(new T.Vector3(),new T.Vector3(0,1,0)),24,.064,12),skin)
    arm.frustumCulled=false
    const pos=model.geometry.attributes.position
    const rest=pos.array.slice(0,count*3)
    return {s,hand,curve,arm,pos,rest}
  })
  shape.geometry.dispose()
  const center=new T.Vector3(),normal=new T.Vector3()
  let lastPose=-1
  function animate(time,pull,wrist=0){
    const pose=Math.min(time,4.48)
    const smooth=T.MathUtils.smoothstep, mix=T.MathUtils.lerp
    const pulse=(a,b,c)=>smooth(time,a,b)*(1-smooth(time,b,c))
    const hop=(a,b)=>{const f=T.MathUtils.clamp((time-a)/(b-a),0,1);return 4*f*(1-f)}
    const bounce=hop(.2,.62)+.66*hop(.74,1.1)
    const squash=pulse(0,.18,.31)+pulse(.52,.65,.81)+pulse(1,1.12,1.29)
    root.position.x=-.42+.26*smooth(time,.2,.62)+.16*smooth(time,.74,1.1)
    root.position.y=.19*bounce
    root.scale.set(1+.045*squash,1-.087*squash+.028*bounce,1)
    root.rotation.y=-.25+.32*smooth(time,.3,1.2)-.14*smooth(time,2.3,2.8)
    const clap=pulse(1.31,1.57,1.8)+pulse(1.82,2.05,2.3)
    const ready=smooth(time,1.05,1.37)*(1-smooth(time,2.24,2.66))
    const raised=smooth(time,2.28,2.86)
    const wave=Math.sin((time-2.87)*8.6)*smooth(time,2.7,3)*(1-smooth(time,4.15,4.48))
    torso.rotation.z=-.075*raised+.05*bounce
    torso.position.y=.77+.022*clap+.012*Math.sin(time*3)+.045*pull
    if(pose!==lastPose)for(const {s,hand,curve,arm,pos,rest} of arms){
      const up=s<0?raised:0,relax=s>0?smooth(time,2.24,3):0
      if(time<=3.1||lastPose<3)for(let i=0;i<rest.length;i+=3){
        const a=rest[i],b=rest[i+1],c=rest[i+2]
        const tip=smooth(b,.05,.7)
        const bend=relax*tip
        pos.setXYZ(i/3,a*(1-.185*relax*smooth(b,.02,.43)-.04*up*tip),b*(1-.21*bend-.07*up*tip)-.06*relax*a,c-.12*bend+.03*up*tip)
      }
      pos.needsUpdate=time<=3.1||lastPose<3
      const x=mix(.318+.235*bounce,.405,ready)-.337*clap+.307*up-.071*relax
      const y=-.183+.19*bounce+.044*ready+.014*clap+.657*up+.049*relax
      const z=.26-.17*bounce+.196*ready+.046*clap-.15*up+.078*relax
      hand.position.set(s*x,y,z)
      hand.rotation.order='ZXY'
      hand.rotation.set(.08+.03*relax,-s*(.32+.68*ready+.57*clap)-.32*up-2.68*relax,
        s*(2.2-3.03*bounce)*(1-ready)*(1-up)+up*(.15+.46*wave)-.48*relax)
      if(relax>0){
        const a=relax*2.0-.774
        hand.position.set((.567-.127*relax)*Math.cos(a),-.139-.071*Math.sin(Math.PI*relax)-.045*relax,-(.65-.218*relax)*Math.sin(a))
        hand.rotation.set(.08-.28*relax,-1+.93*relax,relax*1.51)
      }
      const p=curve.points
      p[0].set(s*.25,0,0)
      p[1].set(s*(.419+.075*up-.052*bounce),-.105+.142*up+.106*bounce,.092)
      p[2].set(s*(mix(.433-.023*bounce,.467,ready)-.19*clap+.18*up-.04*relax),-.18+.045*relax+.01*ready+.428*up+.169*bounce,.192+.162*ready+.081*clap-.106*up-.091*bounce+.059*relax)
      p[3].copy(hand.position);
      p[2].x+=.023*up*Math.sin(hand.rotation.z)
      p[2].z+=.041*relax;p[1].lerp(new T.Vector3(s*.36,-.056,.03),bounce);p[2].lerp(new T.Vector3(s*.46,-.045,.066),bounce)
      if(relax>0){
        p[1].lerp(new T.Vector3(.445,-.105,-.038),relax)
        p[2].lerp(new T.Vector3(.348,-.237,-.26),relax)
        p[2].x+=.07*Math.sin(Math.PI*relax)
      }
      // Bend the existing arm mesh along the moving elbow and wrist.
      const {position,normal:normals}=arm.geometry.attributes
      curve.updateArcLengths()
      const frames=curve.computeFrenetFrames(24,false)
      for(let i=0;i<=24;i++){
        curve.getPointAt(i/24,center)
        const radius=.064-.015*raised*smooth(i/24,.68,1)
        for(let j=0;j<=12;j++){
          const angle=j*Math.PI/6,k=i*13+j
          normal.copy(frames.normals[i]).multiplyScalar(-Math.cos(angle))
            .addScaledVector(frames.binormals[i],Math.sin(angle))
          normals.setXYZ(k,normal.x,normal.y,normal.z)
          position.setXYZ(k,center.x+radius*normal.x,center.y+radius*normal.y,center.z+radius*normal.z)
        }
      }
      position.needsUpdate=normals.needsUpdate=true
    }
    if(time>=4.48)arms[0].hand.rotation.z=.15+wrist
    lastPose=pose
    const blinkTime=Math.abs(time%3.67-2.54)
    const open=smooth(blinkTime,.019,.14)
    for(const {stalk,pod,s,iris,lids,glints} of stalks){
      stalk.rotation.z=.046*Math.sin(time*2+s)+s*(.07*pull+.075*raised)
      pod.rotation.x=-.39+.16*pull
      pod.rotation.y=-s*.075
      iris.rotation.y=-s*.083-.25*pull
      iris.rotation.x=.08+.23*pull-.09*raised
      glints[0].scale.setScalar(.163*smooth(open,.35,.75))
      glints[1].scale.setScalar(.069*smooth(open,.12,.51))
      lids[0].rotation.x=.06-open*(1.12+.13*raised)
      lids[1].rotation.x=.06+open*(1.24-.13*raised)
    }
  }
  return {root,animate}
}

// The local polar axis points down the slide. Leave the pole open for the bore.
export function createMoon(){
  const root=new T.Group()
  const {add,oval,line,makeEye}=characterParts()
  const radius=1.27, opening=.59
  const start=Math.asin(opening/radius)
  const shell=new T.SphereGeometry(radius,192,128,0,2*Math.PI,start,Math.PI-start)
  shell.rotateX(Math.PI/2)
  const pits=[
    [-.69,.95,.49,.21],[-.89,.65,.63,.09],[.18,1.21,.37,.17],
    [.43,1.16,.27,.066],[.96,.55,.61,.18],[1.14,.27,.43,.079],
    [-1.06,.07,.69,.135],[-.88,-.46,.79,.21],[.81,-.52,.83,.12],
    [1.21,-.24,.09,.19],[-1.21,.27,-.17,.22],[.69,.84,-.67,.24],
    [-.43,1.06,-.56,.14],[-.72,.83,-.62,.072],[.12,.42,-1.19,.23]
  ].map(([x,y,z,r])=>[new T.Vector3(x,y,z).setLength(radius),r])
  const pos=shell.attributes.position,point=new T.Vector3()
  const colors=new T.BufferAttribute(new Float32Array(pos.count*3),3)
  const base=new T.Color(0xbab3ff),shade=new T.Color(0x7869cf),color=new T.Color()
  for(let i=0;i<pos.count;i++){
    point.fromBufferAttribute(pos,i)
    let depth=0
    color.copy(base)
    for(const [center,r] of pits){
      const d=point.distanceTo(center)/r
      if(d>1.4)continue
      const bowl=1-T.MathUtils.smoothstep(d,.28,1)
      depth+=r*(.42*bowl-.11*Math.exp(-((d-1)**2)/.036))
      color.lerp(shade,.72*bowl)
    }
    point.setLength(radius-depth)
    pos.setXYZ(i,point.x,point.y,point.z)
    colors.setXYZ(i,color.r,color.g,color.b)
  }
  shell.setAttribute('color',colors)
  shell.computeVertexNormals()
  const body=add(root,shell,0xffffff)
  body.material.vertexColors=true
  body.material.roughness=.78

  // Roll the lip into a dark recessed throat around the transparent slide.
  const edge=Math.sqrt(radius*radius-opening*opening)
  const profile=[[.60,edge-.005],[.57,edge+.01],[.54,edge+.01],[.515,edge],[.496,edge-.035],[.49,.95],[.49,.38],[0,.36]]
  const throat=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),96)
  throat.rotateX(Math.PI/2)
  root.add(new T.Mesh(throat,new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true})))
  const tint=new T.BufferAttribute(new Float32Array(throat.attributes.position.count*3),3)
  for(let i=0;i<tint.count;i++){
    color.set([0xbab3ff,0xa798ef,0x8874d6,0x5d49a6,0x35236b,0x1c104c,0x10082b,0x10082b][i%profile.length])
    tint.setXYZ(i,color.r,color.g,color.b)
  }
  throat.setAttribute('color',tint)
  const eyes=[-1,1].map(s=>{
    const socket=new T.Group()
    root.add(socket)
    socket.position.set(s*.434,.677,.971)
    socket.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),socket.position.clone().normalize())
    const eye=makeEye(socket,0,0,0,.235,0x9683e7,true)
    eye.iris.rotation.y=-s*.32
    eye.iris.rotation.x=.16
    eye.lash=line(eye.eye,0x45317d,.065,Array.from({length:17},(_,i)=>{
      const x=(i-8)*.1,y=.31*x*x-.19
      return [x,y,.64*Math.sqrt(1-x*x-y*y)]
    }))
    const cheek=oval(root,0xff9bcf,s*.704,.319,1.008,.115,.049,.028)
    cheek.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),cheek.position.clone().normalize())
    return eye
  })
  // A small trail of rounded, camera-facing Zs on each exhale.
  const glyph=new T.Shape()
  glyph.moveTo(-.38,.49)
  glyph.lineTo(.36,.49)
  glyph.quadraticCurveTo(.57,.48,.43,.29)
  glyph.lineTo(-.17,-.26)
  glyph.lineTo(.38,-.26)
  glyph.bezierCurveTo(.53,-.26,.53,-.49,.38,-.49)
  glyph.lineTo(-.36,-.49)
  glyph.quadraticCurveTo(-.57,-.48,-.43,-.29)
  glyph.lineTo(.17,.26)
  glyph.lineTo(-.38,.26)
  glyph.bezierCurveTo(-.53,.26,-.53,.49,-.38,.49)
  const geometry=new T.ShapeGeometry(glyph)
  const snores=Array.from({length:3},()=>{
    const z=new T.Mesh(geometry,new T.MeshBasicMaterial({color:0xfffaff,transparent:true,depthWrite:false}))
    root.add(z)
    return z
  })
  let open=0,last=0,level=0,changed=0
  function animate(time,lights,camera){
    const {smoothstep,damp}=T.MathUtils
    const count=(lights&1)+((lights>>1)&1)+((lights>>2)&1)
    if(count!==level){
      changed=time
      level=count
    }
    const age=time-changed
    const awake=level===3
    const breath=time*2*Math.PI/4.4
    const stir=level ? Math.sin(age*10)*Math.exp(-age*4) : 0
    open=damp(open,awake?1:0,awake?11:5,Math.min(.1,time-last))
    last=time
    // Roll around the mouth axis so the tube stays seated.
    root.rotation.z=.024*Math.sin(breath)*(1-open)+.12*stir
    root.scale.y=1+.016*Math.cos(breath)*(1-open)+(awake ? .09 : .035)*stir
    snores.forEach((z,i)=>{
      const t=((time+4.4-i*.61)%4.4)/2.4
      z.visible=t<1&&open<.98
      if(!z.visible)return
      z.material.opacity=.92*(1-open)*smoothstep(t,0,.16)*(1-smoothstep(t,.68,1))
      z.position.set(-.94-.86*t+.025*Math.sin(t*7),.62+.93*t,.83)
      z.scale.setScalar(.13+.18*t)
      z.quaternion.copy(root.quaternion).invert()
      if(camera)z.quaternion.multiply(camera.quaternion)
      z.rotateZ(.18*Math.sin(t*6+i))
    })
    const blink=smoothstep(Math.abs(age%5.1-3),.015,.15)
    const peek=level===2 ? .64*smoothstep(age,.08,.31)*(1-smoothstep(age,.58,.89)):0
    eyes.forEach(({lids,glints,lash},i)=>{
      const amount=Math.max(open*blink,i===0?peek:0)
      lash.visible=amount<.09
      lids[0].rotation.x=.06-amount*1.23
      lids[1].rotation.x=.06+amount*1.25
      glints[0].scale.setScalar(.15*smoothstep(amount,.4,.8))
      glints[1].scale.setScalar(.064*smoothstep(amount,.25,.6))
    })
  }
  return {root,animate}
}

// Ringed multiplier bumper. Keep the face above the foreground antennae.
export function createPlanet(){
  const {add,oval,makeEye}=characterParts()
  const root=new T.Group(),face=new T.Group()
  root.add(face)
  oval(root,0xffac37,0,0,0,.72)
  const eyes=[-1,1].map(s=>{
    const part=makeEye(face,s*.224,.125,.676,.175,0xffb845,false,0xf7ffff)
    part.eye.rotation.y=s*.31
    part.eye.rotation.x=-.15
    return part
  })
  const grin=new T.Shape()
  grin.moveTo(-.164,-.059)
  grin.quadraticCurveTo(0,-.125,.164,-.059)
  grin.bezierCurveTo(.15,-.162,.08,-.225,0,-.225)
  grin.bezierCurveTo(-.08,-.225,-.15,-.162,-.164,-.059)
  // Tilt the smile along the tangent of the lower face.
  const mouth=add(face,new T.ShapeGeometry(grin,20),ink,0,-.032,.731)
  mouth.rotation.x=.19
  oval(mouth,0xff7045,0,-.182,.005,.078,.031,.008)
  // Revolve a rounded band with a recessed light around the outer edge.
  const profile=new T.Path()
  profile.moveTo(.932,-.052)
  profile.lineTo(1.104,-.052)
  profile.quadraticCurveTo(1.142,-.052,1.142,-.014)
  profile.lineTo(1.142,.014)
  profile.quadraticCurveTo(1.142,.052,1.104,.052)
  profile.lineTo(.932,.052)
  profile.bezierCurveTo(.87,.052,.87,-.052,.932,-.052)
  const belt=add(root,new T.LatheGeometry(profile.getPoints(8),96),0xff338d)
  belt.position.y=-.08
  belt.rotation.x=.055
  belt.material.roughness=.28
  const stripe=add(belt,new T.TorusGeometry(1.139,.015,12,96),'light')
  stripe.rotation.x=Math.PI/2
  stripe.material=new T.MeshBasicMaterial()
  const orbit=add(belt,new T.TorusGeometry(.957,.012,12,96),'light',0,.05,0)
  orbit.rotation.x=Math.PI/2
  orbit.material=stripe.material
  function animate(time,hit,ballX,mult,elevation){
    const active=mult===2
    belt.material.color.setHex(active?0x20dcef:0xff338d)
    belt.material.emissive.copy(belt.material.color)
    belt.material.emissiveIntensity=.12+hit
    stripe.material.color.setHex(active?0xc6ffff:0xffb1dd)
    belt.rotation.z=.36+.045*Math.sin(time*1.6)+hit*.24
    face.rotation.x=-Math.max(.66,elevation)
    face.rotation.y=.14+.065*Math.sin(time)+.12*Math.tanh(ballX*.5)
    face.rotation.z=.065+.025*Math.sin(time*1.7)+.16*hit
    const open=1-.93*Math.max(0,1-Math.abs(time%4.3-2.1)/.09)
    for(const {eye,iris,r,x} of eyes){
      eye.scale.y=r*open
      eye.scale.z=r*(.54+.46*open)
      iris.rotation.x=.25
      iris.rotation.y=-x*1.48+.23*Math.tanh(ballX*.56)
    }
    root.position.y=1.19+.032*Math.sin(time*2)+.12*hit
  }
  return {root,animate}
}
