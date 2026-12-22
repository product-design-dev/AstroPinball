import * as T from 'three'
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'

export function createMoonBall(reflection){
  const radius=.274
  // Weld the longitude seam before sculpting so highlights cross it smoothly.
  const sphere=new T.SphereGeometry(radius,128,80)
  sphere.deleteAttribute('uv')
  sphere.deleteAttribute('normal')
  const geometry=mergeVertices(sphere)
  const points=geometry.attributes.position
  const colors=new T.BufferAttribute(new Float32Array(points.count*3),3)
  const pearl=new T.Color(0xdad6f8),lavender=new T.Color(0x9486cc)
  const color=new T.Color(),p=new T.Vector3()
  // Group small impacts around larger basins, leaving stretches of smooth pearl.
  const craters=[
    [-.75,.57,.34,.32],[-.39,.91,.16,.115],[-.46,.88,.32,.075],
    [.32,.85,.42,.205],[.56,.81,.2,.095],[-.84,.09,.54,.145],
    [.15,.1,1,.28],[.5,.09,.87,.09],[.92,.35,-.16,.31],
    [.8,-.1,.55,.145],[-.74,-.62,.28,.3],[-.49,-.64,.6,.105],
    [.39,-.86,.33,.22],[.13,-1,-.2,.105],[-.37,-.67,-.7,.35],
    [-.74,-.52,-.45,.12],[-.95,.2,-.25,.23],[.78,-.49,-.44,.29],
    [.62,-.23,-.76,.09],[.02,.13,-1,.24],[-.26,.26,-.95,.12],
    [-.52,.72,-.49,.32],[.36,.85,-.44,.18]
  ].map(([x,y,z,r])=>({center:new T.Vector3(x,y,z).setLength(radius),size:r*radius}))
  for(let i=0;i<points.count;i++){
    p.fromBufferAttribute(points,i)
    color.copy(pearl)
    for(const {center,size} of craters){
      const d=p.distanceTo(center)/size
      if(d>=1.2)continue
      const bowl=1-T.MathUtils.smoothstep(d,.32,.94)
      const lip=1-T.MathUtils.smoothstep(Math.abs(d-.93),0,.27)
      p.setLength(radius+size*(.065*lip-.245*bowl))
      color.lerp(lavender,.76*bowl).multiplyScalar(1+.16*lip)
      break
    }
    points.setXYZ(i,p.x,p.y,p.z)
    colors.setXYZ(i,color.r,color.g,color.b)
  }
  geometry.setAttribute('color',colors)
  geometry.computeVertexNormals()
  const material=new T.MeshStandardMaterial({
    vertexColors:true,roughness:.29,metalness:.09,envMap:reflection,envMapIntensity:.38
  })
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      // Keep a soft studio highlight and a cool crescent through camera changes.
      vec3 view = normalize(vViewPosition);
      float facing = saturate(dot(normal, view));
      float key = smoothstep(-0.45, 0.95, dot(normal, normalize(vec3(-0.45,0.8,0.44))));
      vec3 pearl = diffuseColor.rgb * mix(vec3(0.28,0.2,0.65), vec3(1.18,1.17,1.15), key);
      outgoingLight = mix(pearl, outgoingLight, 0.28);
      float gloss = saturate(dot(normal, normalize(view + vec3(-0.55,0.72,0.35))));
      outgoingLight += vec3(0.95,0.98,1.0) * pow(gloss, 85.0);
      float rim = 1.0 - smoothstep(0.0, 0.54, facing);
      outgoingLight = mix(outgoingLight, vec3(0.17,0.95,1.0), rim * 0.87);
      #include <opaque_fragment>
    `)
  }
  const ball=new T.Mesh(geometry,material)
  const axis=new T.Vector3()
  function move(x,y,z,reset){
    const dx=x-ball.position.x,dz=z-ball.position.z
    if(reset)ball.quaternion.identity()
    else if(dx || dz)ball.rotateOnWorldAxis(axis.set(dz,0,-dx).normalize(),Math.hypot(dx,dz)/radius)
    ball.position.set(x,y,z)
  }
  return {ball,move}
}
