import * as T from 'three'
import {decompress} from 'three/addons/utils/WebGLTextureUtils.js'
import {createDrive} from '../../src/road/drive.js'
import {clips,video} from '../../src/road/scenarios.js'

const menu=document.querySelector('select'),button=document.querySelector('button')
const progress=document.querySelector('output')
const routes=[...clips,video]
routes.forEach((clip,i)=>menu.add(new Option(clip===video?'Tutorial':clip.name,i)))

function binary(values,Type=Float32Array){
  const bytes=new Uint8Array(new Type(values).buffer)
  let raw=''
  for(let i=0;i<bytes.length;i+=32768)raw+=String.fromCharCode(...bytes.subarray(i,i+32768))
  return btoa(raw)
}
function attribute(attr,size){
  const array=[]
  for(let i=0;i<attr.count;i++)for(let j=0;j<size;j++)array.push(attr.getComponent(i,j))
  return binary(array)
}
function meshData(g){
  const {position,normal,uv,color}=g.attributes
  return {points:attribute(position,3),normal:normal&&attribute(normal,3),uv:uv&&attribute(uv,2),
    rgb:color&&attribute(color,3),faces:g.index&&binary(g.index.array,Uint32Array)}
}
function materialData(m,picture){
  return {color:m.color.toArray(),emission:m.emissive?.toArray(),rough:m.roughness,
    image:m.map&&picture(m.map),alpha:m.alphaTest,lit:m.isMeshBasicMaterial===true}
}
function instances(obj){
  const items=[],matrix=new T.Matrix4(),tint=new T.Color()
  for(let i=0;i<obj.count;i++){
    obj.getMatrixAt(i,matrix)
    if(obj.instanceColor)obj.getColorAt(i,tint)
    items.push(...matrix.elements,...tint.toArray())
  }
  return binary(items)
}

// Sample one full gait in local coordinates. Blender interpolates absolute
// shape keys between these poses while the root follows the street.
function gait(person,mesh){
  const poses=[],v=new T.Vector3()
  const period=1.0333333/(person.userData.gait==='run'?1.58:1)
  for(let k=0;k<=24;k++){
    person.animate(k===0?-1:(k-1)*period/23+.0001)
    person.updateMatrixWorld(true)
    mesh.skeleton.update()
    const points=[]
    for(let i=0;i<mesh.geometry.attributes.position.count;i++){
      mesh.getVertexPosition(i,v)
      points.push(v.x,v.y,v.z)
    }
    poses.push(binary(points))
  }
  return {period,poses}
}
function pack(drive,clip,renderer){
  const {scene,road,camera,sample}=drive
  const objects=[],geometries={},materials={},images={},animations=[],walks={}
  const fps=25,frames=clip.duration*fps
  function picture(texture){
    if(!images[texture.id]){
      const plain=decompress(texture,1024,renderer)
      images[texture.id]=plain.image.toDataURL('image/png').split(',')[1]
      plain.dispose()
    }
    return texture.id
  }
  function visit(node,root,parent=null){
    if(node.isLight||node.isBone||node.isPoints||node.isLine||node.material?.isShaderMaterial)return
    const name=node.name||node.type
    const target={name,parent,transform:node.matrix.toArray()}
    const index=objects.push(target)-1
    if(node.isMesh){
      const g=node.geometry,m=node.material
      geometries[g.id]??=meshData(g)
      materials[m.id]??=materialData(m,picture)
      target.mesh=g.id
      target.material=m.id
      if(node.isInstancedMesh)target.instances=instances(node)
      if(node.isSkinnedMesh){
        const type=root.userData.gait
        walks[type]??=gait(root,node)
        target.gait=type
        target.trigger=root.userData.trigger
        target.jacket=root.userData.jacket
      }
    }
    if(node===camera||root.animate&&root.name!=='Parked car'||node.material?.emissive?.getHex()===0xff9900){
      animations.push({node,target,matrices:[],lamps:[],visibility:[]})
    }
    for(const child of node.children)visit(child,root,index)
  }

  sample(0)
  scene.updateMatrixWorld(true)
  camera.name='Driver camera'
  visit(camera,camera)
  for(const root of scene.children)visit(root,root)
  for(let i=0;i<frames;i++){
    sample(i/fps)
    for(const {node,matrices,lamps,visibility} of animations){
      node.updateMatrix()
      matrices.push(...node.matrix.elements)
      visibility.push(node.visible?1:0)
      if(node.material?.emissive)lamps.push(node.material.emissive.getHex())
    }
  }
  for(const {target,matrices,lamps,visibility} of animations){
    if(matrices.some((v,i)=>Math.abs(v-matrices[i%16])>.000001))target.motion=binary(matrices)
    if(lamps.some(v=>v!==lamps[0]))target.lamps=lamps
    if(visibility.some(v=>!v))target.visible=visibility
  }
  return {objects,geometries,materials,images,walks,clip,fps,frames,weather:road.weather,
    fog:scene.fog.far,horizon:scene.background.toArray(),fov:camera.fov}
}

const converter=new T.WebGLRenderer({alpha:true,premultipliedAlpha:false})
async function exportScene(index){
  const clip=routes[index]
  const drive=await createDrive(document.createElement('canvas'),clip)
  try{
    const result=pack(drive,clip,converter)
    const blob=new Blob([JSON.stringify(result)],{type:'application/json'})
    const a=document.createElement('a')
    a.href=URL.createObjectURL(blob)
    a.download=(clip===video?'tutorial':'drive-'+clip.id)+'.json'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),4000)
    return a.download
  }finally{drive.dispose()}
}
button.onclick=async()=>{
  menu.disabled=button.disabled=true
  progress.value='Packing scene…'
  try{progress.value=await exportScene(+menu.value)}
  catch(err){progress.value=err.message;throw err}
  finally{menu.disabled=button.disabled=false}
}
