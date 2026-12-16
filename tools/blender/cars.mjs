// Decode the meshopt-compressed models offline. Bake transforms, keeping each wheel separate.
import {readFileSync, writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {Box3, Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {dimensions} from '../../src/road/cast.js'

const encode=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).toString('base64')
for(const line of readFileSync(new URL('checksums.txt',import.meta.url),'utf8').trim().split(/\r?\n/)){
  const [checksum,file]=line.split('  ')
  const data=readFileSync(new URL('assets/'+file,import.meta.url))
  if(createHash('sha256').update(data).digest('hex')!==checksum)throw Error('Asset mismatch '+file)
}
const vehicles={}
for(const [model,size] of Object.entries(dimensions)){
  const name=model.split('-')[0]
  const file=readFileSync(new URL('assets/'+name+'.glb',import.meta.url))
  const len=file.readUInt32LE(12)
  const doc=JSON.parse(file.subarray(20,20+len))
  // Use named finishes, with scene-specific paint in Blender instead of basisu AO maps.
  for(const m of doc.materials){
    for(const obj of [m,m.pbrMetallicRoughness])for(const k of Object.keys(obj||{})){
      if(k.endsWith('Texture')||k==='extensions')delete obj[k]
    }
  }
  doc.extensionsRequired=doc.extensionsRequired.filter(n=>n!=='KHR_texture_basisu')
  const header=Buffer.alloc(len,32)
  const json=JSON.stringify(doc)
  if(Buffer.byteLength(json)>len)throw Error('GLB header overflow')
  header.write(json)
  header.copy(file,20)
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const {scene}=await loader.parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.length),'')
  scene.updateMatrixWorld(true)
  const box=new Box3().setFromObject(scene,true),center=box.getCenter(new Vector3())
  center.y=box.min.y
  const scale=new Vector3(...size).divide(box.getSize(new Vector3()))
  const parts={}
  scene.traverse(node=>{
    if(!node.isMesh)return
    let parent=node
    while(parent&&!/^wheel_[FR][LR]$/.test(parent.name))parent=parent.parent
    const key=parent?parent.name.slice(-2):'body'
    const origin=parent?parent.getWorldPosition(new Vector3()).sub(center).multiply(scale):new Vector3()
    const part=parts[key]??={pivot:origin.toArray(),subsets:[]}
    const geo=node.geometry,m=node.material,points=new Float32Array(geo.attributes.position.count*3)
    const v=new Vector3()
    for(let i=0;i<points.length/3;i++){
      v.fromBufferAttribute(geo.attributes.position,i).applyMatrix4(node.matrixWorld)
      v.sub(center).multiply(scale).sub(origin).toArray(points,i*3)
    }
    const indices=geo.index?Uint32Array.from(geo.index.array):Uint32Array.from({length:points.length/3},(_,i)=>i)
    part.subsets.push({name:m.name,colour:m.color.toArray(),metal:m.metalness,rough:m.roughness,
      points:encode(points),indices:encode(indices)})
  })
  if(Object.keys(parts).length!==5)throw Error('Missing wheel '+name)
  console.log(model,parts.FL.pivot,parts.body.subsets.length)
  vehicles[model]=parts
}
writeFileSync(process.argv[2],JSON.stringify(vehicles))
