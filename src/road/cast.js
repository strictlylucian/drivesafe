import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {KTX2Loader} from 'three/addons/loaders/KTX2Loader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import basis from 'three/addons/libs/basis/basis_transcoder.js?url'
import binary from 'three/addons/libs/basis/basis_transcoder.wasm?url'
import {box} from './models.js'

// Target width, height and length (m). Forward in the source assets is +Z.
export const dimensions={
  'hatchback-sports':[1.79,1.46,4.12],
  sedan:[1.96,1.48,4.57],
  suv:[2.06,1.78,4.64],
  van:[2.14,2.1,5.03]
}
let pending
const library=new Map()
export function loadCast(renderer){
  pending??=loadModels(renderer)
  return pending
}
async function loadModels(renderer){
  const paths={'basis_transcoder.js':basis,'basis_transcoder.wasm':binary}
  const manager=new T.LoadingManager().setURLModifier(path=>paths[path.split('/').pop()])
  const textures=new KTX2Loader(manager).setTranscoderPath('basis/').detectSupport(renderer)
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).setKTX2Loader(textures)
  try{
    await Promise.all(['walker',...Object.keys(dimensions)].map(async name=>{
      const asset=await loader.loadAsync('models/'+name+'.glb')
      library.set(name,asset)
    }))
  }finally{textures.dispose()}
}

export function pedestrian(running=false,height=1.76,colour){
  const {scene,animations}=library.get('walker')
  const person=clone(scene),root=new T.Group()
  root.add(person)
  person.scale.setScalar(height/1.788)
  person.rotation.y=Math.PI
  if(colour)person.traverse(child=>{
    if(!child.isSkinnedMesh)return
    child.material=child.material.clone()
    child.material.onBeforeCompile=shader=>{
      shader.uniforms.jacket={value:new T.Color(colour).multiplyScalar(2.6)}
      shader.fragmentShader='uniform vec3 jacket;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        vec3 c=diffuseColor.rgb;
        float neutral=1.-smoothstep(.15,.38,(max(c.r,c.b)-min(c.r,c.b))/max(.01,c.g));
        diffuseColor.rgb=mix(c,c*jacket,neutral);
      `)
    }
  })
  const mixer=new T.AnimationMixer(person)
  const actions=['idle','walk'].map(name=>mixer.clipAction(T.AnimationClip.findByName(animations,name)).play())
  const torso=person.getObjectByName('spine')
  const elbows=['L','R'].map(side=>person.getObjectByName('forearm_'+side))
  const joints=[torso,...elbows]
  const rest=joints.map(j=>j.quaternion.clone())
  root.animate=t=>{
    // Undo the procedural running pose before sampling, including repeated seeks.
    joints.forEach((j,i)=>j.quaternion.copy(rest[i]))
    const active=t>0?1:0
    actions.forEach((a,i)=>a.setEffectiveWeight(active===i?1:0))
    mixer.setTime(t*(running&&active?1.58:1))
    joints.forEach((j,i)=>rest[i].copy(j.quaternion))
    if(running&&active){
      torso.rotateX(.19)
      elbows.forEach((arm,i)=>arm.rotateZ(i?-.68:.68))
      person.position.y=.064*Math.sin(t*9.61)**2
    }else person.position.y=0
  }
  return root
}

// Replace the kit's palette with body paint, dark glass and reflective trim.
function finish(mesh,paint){
  const geometry=mesh.geometry.clone()
  mesh.geometry=geometry
  const uv=geometry.attributes.uv
  const colors=new T.BufferAttribute(new Float32Array(uv.count*3),3)
  const trim=[0x263b4a,0xfff4bf,0xc92621]
  const metal=[0x50545a,0x34363c,0x15181d,0x40444b,0x747981,0xaab3ba,0xedece8]
  for(let i=0;i<uv.count;i++){
    const u=Math.floor(uv.getX(i)*8),v=uv.getY(i)
    const hex=v<.5?paint:v<.75?metal[u]:trim[u]
    const color=new T.Color(hex).multiplyScalar(1-.42*(4*v%1))
    colors.setXYZ(i,color.r,color.g,color.b)
  }
  geometry.setAttribute('color',colors)
  mesh.material=new T.MeshStandardMaterial({vertexColors:true,roughness:.44})
}

export function vehicle(name,paint,lit=false,signal=''){
  const group=new T.Group(),model=library.get(name).scene.clone()
  const [width,height,length]=dimensions[name]
  const bounds=new T.Box3().setFromObject(model,true)
  const scale=new T.Vector3(width,height,length).divide(bounds.getSize(new T.Vector3()))
  model.scale.copy(scale)
  model.rotation.y=Math.PI
  model.position.z=bounds.getCenter(new T.Vector3()).z*scale.z
  group.add(model)
  const wheels=[]
  for(const part of [...model.children]){
    finish(part,paint)
    if(!/^wheel-(back|front)-/.test(part.name))continue
    // Preserve a round tyre after stretching the body to its wheelbase.
    const radius=.3*scale.y

    const pivot=new T.Group()
    pivot.scale.z=scale.y/scale.z
    pivot.position.copy(part.position)
    model.add(pivot)
    part.position.set(0,0,0)
    pivot.add(part)
    wheels.push({pivot,part,radius})
  }
  const lamps=[]
  const hatch=name==='hatchback-sports'
  const back=length/2-.05*scale.z,front=-length/2+.1*scale.z
  const y=(hatch?.84:.65)*scale.y
  for(const side of [-1,1]){
    if(lit){
      const light=box(group,0xffefce,side*.43*scale.x,(hatch?.55:.65)*scale.y,front-.015,.32,.14,.045)
      light.material.emissive.setHex(0xfff0cf)
      const rear=box(group,0xbd1b13,side*.43*scale.x,y,back,.29,.12,.045)
      rear.material.emissive.setHex(0x990700)
    }
    if(signal==='reverse'||(signal==='pull'&&side===1)){
      lamps.push(box(group,0x7c2815,side*.48*scale.x,y,back+.035,.21,.135,.05))
    }
  }
  box(group,0xffc635,0,.32*scale.y,length/2+.008,.52,.14,.025)
  group.animate=(metres,time,steer=0)=>{
    for(const {part,pivot,radius} of wheels){
      pivot.rotation.y=part.name.includes('front')?steer:0
      part.rotation.x=metres/radius
    }
    const reverse=signal==='reverse'
    const on=time>0&&(reverse?time<4.45:time<3&&time%.8<.4)
    for(const lamp of lamps)lamp.material.emissive.setHex(on?(reverse?0xffffff:0xffa400):0)
  }
  return group
}
