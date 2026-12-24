import * as T from 'three'
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import {ImprovedNoise} from 'three/addons/math/ImprovedNoise.js'

const field=new ImprovedNoise()
const noise=(x,z,f)=>field.noise(x*f,z*f,3.42)

// Tileable grains and small secondary impacts, baked once with mipmaps.
function regolith(random){
  const size=512
  const data=new Uint8Array(size*size*4)
  for(let i=0;i<data.length;i+=4){
    const grain=222+30*(random()+random()-1)
    data[i]=data[i+1]=data[i+2]=grain
    data[i+3]=255
  }
  for(let i=0;i<255;i++){
    const cx=random()*size,cy=random()*size,r=1.5+random()**5*10
    const extent=Math.ceil(r*1.45)
    for(let y=-extent;y<=extent;y++)for(let x=-extent;x<=extent;x++){
      const d=Math.sqrt(x*x+y*y)/r
      if(d>1.45)continue
      const offset=4*(((Math.floor(cy)+y+size)%size)*size+(Math.floor(cx)+x+size)%size)
      const rim=Math.exp(-((d-1)**2)/.055)
      const bowl=1-smoothstep(d,.3,1)
      const light=(x+y)/r
      const v=data[offset]*(1+rim*(.09-.08*light)-bowl*(.26-.29*light))
      data[offset]=data[offset+1]=data[offset+2]=Math.min(255,v)
    }
  }
  const map=new T.DataTexture(data,size,size)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.repeat.set(4,5)
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  return map
}

export const lookout={x:11.48,y:1.03,z:14.85}

// Fixed landmarks keep the same landscape on every playthrough.
const impacts=[
  [-2.1,10.8,1.09],[-1.15,12.15,.35],[-3.78,9.95,.47],
  [-1.28,6.12,.58],[-4.2,5.5,1.38],[-2.4,1.5,.94],
  [-1.35,15.32,.72],[-4.6,14.3,1.25],[-6.5,8.9,.77],
  [12.55,11.5,1.02],[11.86,9.98,.36],[11.79,6.59,.8],
  [14.2,5.58,1.17],[12.9,2.51,.61],[14.42,14.8,1.24],
  [12.8,16.82,.57],[10.8,18.7,1.1],[1.2,19.3,.93],
  [.36,-1.5,1.1],[4,-2.84,.71],[8.79,-1.53,.88],[10.1,-2.12,.36],
  [-4,-4,1.66],[12,-5,1.5],[6.1,-6.8,1.52],[-1,-7,.82]
]
const clusters=[[-1.3,8],[-2.75,12.97],[-3.5,3.5],[-1.1,14.2],
    [11.4,8.5],[13.3,13.34],[11.38,3.2],[1,-.54],[7,-1.52],[14.3,9],[12.52,15.35],[10.98,13.84]]
const {smoothstep}=T.MathUtils
function height(x,z,color){
  const edge=Math.max(Math.abs(x-5)-5,Math.abs(z-8.6)-8.6)
  const hills=.39*Math.sin(x*1.21+z*.53)+.28*Math.cos(z*1.54-x*.34)+.53*Math.sin(x*.77-z*.7)
  let h=-.48+smoothstep(edge,0,3)*(.88+.48*hills)+smoothstep(edge,3,10)*(1.1+.85*Math.cos(x+z*.29))
  const relief=noise(x,z,.48)+.45*noise(x,z,1.3)+.18*noise(x,z,3.2)
  h+=smoothstep(edge,0,2)*(.22+.61*smoothstep(edge,3,8))*relief
  let occlusion=-.19*relief-.075*noise(x,z,4.5)
  for(const [cx,cz,r] of impacts){
    if(Math.abs(x-cx)>r*1.5||Math.abs(z-cz)>r*1.5)continue
    const d=Math.hypot(x-cx,z-cz)/r+.061*noise(x,z,2.6)+.024*noise(x,z,5)
    const sunlight=(x-cx-z+cz)/r
    const bowl=1-smoothstep(d,.22,1)
    const rim=Math.exp(-((d-.98)**2)/.048)
    h+=r*((.155+.056*noise(x,z,4))*rim-.34*bowl)
    occlusion+=(.52-.32*sunlight)*bowl-(.21-.14*sunlight)*rim
  }
  // Blend the greeter’s level footing into a weathered slope beside the rail.
  const dx=x-lookout.x,dz=z-lookout.z
  const distance=Math.hypot(dx,dz*1.13)
  const slope=smoothstep(distance,.77,1.88+.34*relief+.28*dx)
  const rise=(1-slope)*smoothstep(x,10.08,10.78)
  h+=rise*(lookout.y-h)
  // Ease the crater rim below the extended grip and blend back into the slope.
  const gripDistance=Math.hypot(x-9.44,z-T.MathUtils.clamp(z,17.1,18.42))
  h-=Math.max(0,h+.32)*(1-smoothstep(gripDistance,.54,1.24))
  if(color){
    for(const [cx,cz] of clusters){
      const d=(x-cx)**2+(z-cz)**2
      if(d<1)occlusion+=.72*Math.exp(-d*10)
    }
    occlusion+=.14*rise
    color.set(0x9297dc).lerp(dusk,smoothstep(edge,2,10))
    color.multiplyScalar((.29+.71*smoothstep(edge,-.25,1.55))*Math.max(.12,1-occlusion))
  }
  return h
}
const dusk=new T.Color(0x424da2)
export function lunarGround(){
  const ground=new T.Group()
  let seed=647
  function random(){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    return seed/4294967296
  }
  // Concentrate triangles near the rails and spread them over the distant ridges.
  const land=new T.PlaneGeometry(24,30,216,270)
  land.rotateX(-Math.PI/2)
  land.translate(5,0,7)
  const pos=land.attributes.position
  const colors=new T.BufferAttribute(new Float32Array(pos.count*3),3)
  const tint=new T.Color()
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i)
    pos.setX(i,x+Math.sign(x-5)*Math.max(0,Math.abs(x-5)-10)**2*1.6)
    if(z< -4)pos.setZ(i,z-(z+4)**2*.65)
    pos.setY(i,height(pos.getX(i),pos.getZ(i),tint))
    colors.setXYZ(i,tint.r,tint.g,tint.b)
  }
  land.setAttribute('color',colors)
  land.computeVertexNormals()
  const dust=regolith(random)
  const soil=new T.MeshStandardMaterial({vertexColors:true,roughness:1,map:dust,bumpMap:dust,bumpScale:.018})
  ground.add(new T.Mesh(land,soil))

  // Vary the silhouettes and scatter fragments around the larger stones.
  // Weld the UV seam so neighboring faces share smooth normals.
  const hull=new T.IcosahedronGeometry(1,5)
  hull.deleteAttribute('uv')
  hull.deleteAttribute('normal')
  const rock=mergeVertices(hull)
  const vertices=rock.attributes.position
  for(let i=0;i<vertices.count;i++){
    const x=vertices.getX(i),y=vertices.getY(i),z=vertices.getZ(i)
    const r=1+.17*field.noise(x*.96,y*.96,z*.96)+.035*noise(x+y,z,1.8)
    vertices.setXYZ(i,x*r,y*r*(1-.12*y*y),z*r)
  }
  rock.computeVertexNormals()
  const rocks=new T.InstancedMesh(rock,new T.MeshStandardMaterial({roughness:1}),clusters.length*13)
  // Bake soft shadows into the nearby grid vertices, opposite the key light.
  function shadow(x,z,r){
    const stride=land.parameters.widthSegments+1
    const cx=Math.round((x+7)*9),cz=Math.round((z+8)*9)
    const reach=Math.ceil(r*18)
    for(let row=cz-reach;row<=cz+reach;row++){
      for(let col=cx-reach;col<=cx+reach;col++){
        const i=row*stride+col
        const dx=(pos.getX(i)-x)/r-.29,dz=(pos.getZ(i)-z)/r+.29
        const shade=1-.76*Math.exp(-1.55*(dx*dx+dz*dz))
        colors.setXYZ(i,colors.getX(i)*shade,colors.getY(i)*shade,colors.getZ(i)*shade)
      }
    }
  }
  const stone=new T.Object3D()
  let index=0
  for(const [x,z] of clusters){
    const size=.18+random()*.19
    for(let i=0;i<13;i++){
      const a=random()*Math.PI*2
      const dist=i===0?0:size*(1.24+random()*2.3)
      const r=size*(i===0?1:i===1 ? .54:.07+.27*random()**2)
      let px=x+Math.cos(a)*dist,pz=z+Math.sin(a)*dist
      if(Math.hypot(px-lookout.x,pz-lookout.z)<.76+r){
        px=x
        pz=z
      }
      shadow(px,pz,r)
      stone.position.set(px,height(px,pz)-r*.09,pz)
      stone.scale.set(r,r*(.47+.39*random()),r*(.66+.37*random()))
      stone.rotation.set(random()*.47,a,random()*.48)
      stone.updateMatrix()
      rocks.setMatrixAt(index,stone.matrix)
      rocks.setColorAt(index++,tint.set(0x8387ca).multiplyScalar(.52+random()*.86))
    }
  }
  ground.add(rocks)
  return ground
}
