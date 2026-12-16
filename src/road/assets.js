import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {KTX2Loader} from 'three/addons/loaders/KTX2Loader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import basis from 'three/addons/libs/basis/basis_transcoder.js?url'
import binary from 'three/addons/libs/basis/basis_transcoder.wasm?url'

const cached=new Map()
const paths={'basis/basis_transcoder.js':basis,'basis/basis_transcoder.wasm':binary}

export function loaders(renderer){
  const manager=new T.LoadingManager().setURLModifier(url=>Object.hasOwn(paths,url)?paths[url]:url)
  const textures=new KTX2Loader(manager).setTranscoderPath('basis/').setWorkerLimit(2).detectSupport(renderer)
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).setKTX2Loader(textures)
  return {textures,loader}
}

export function sceneryList({layout,country,snow}){
  const models=[],maps=['asphalt']
  if(snow){
    models.push('snowy-pine','snowy-spruce')
  }else{
    maps.push('fairway-grass')
    models.push('clipped-hedge-straight')
    if(country)models.push('meadow-grass-patch')
    if(layout==='forest')models.push('scots-pine','european-beech')
    else if(['stone','pasture','market'].includes(layout))models.push('sugar-maple','silver-birch')
    else models.push('silver-birch','european-beech')
  }
  if(!country){
    maps.push('paving-slabs','red-brick','white-plaster','clay-roof-tiles')
    if(['shops','market','centre','station'].includes(layout))models.push('corner-shop-block')
    if(['centre','station','quay'].includes(layout))models.push('apartment-block')
    if(layout==='market')models.push('town-hall')
    if(layout==='school')models.push('school-building')
    if(['gardens','estate','stone'].includes(layout))models.push('village-house')
  }
  if(country&&!snow&&layout!=='forest')models.push('village-house')
  return {models,maps}
}

export async function loadScenery(renderer,road,{textures,loader}){
  const {models,maps}=sceneryList(road)
  const result={}
  async function read(name,isMap){
    if(!cached.has(name)){
      const url='scenery/'+name
      const request=isMap?textures.loadAsync(url+'.ktx2'):loader.loadAsync(url+'.glb')
      cached.set(name,request)
      request.catch(()=>cached.delete(name))
    }
    const asset=await cached.get(name)
    if(isMap){
      asset.wrapS=asset.wrapT=T.RepeatWrapping
      asset.colorSpace=T.SRGBColorSpace
      asset.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy())
      result[name]=asset
    }else{
      asset.scene.updateMatrixWorld(true)
      result[name]=asset.scene
    }
  }
  await Promise.all([...maps.map(name=>read(name,true)),...models.map(name=>read(name,false))])
  return result
}
