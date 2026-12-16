import * as T from 'three'
import {paint,cyclist,animal} from './models.js'
import {loadCast,pedestrian,vehicle} from './cast.js'
import {street} from './street.js'
import {distance,pose} from './motion.js'
import {lightStreet} from './environment.js'
import {warningSign} from './streetDetails.js'
import {routeFor} from './routes.js'
import {loadScenery,loaders} from './assets.js'

function groundShadow(actor,w,l){
  const shade=new T.Mesh(new T.PlaneGeometry(w,l),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 p;
      void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;
      void main(){gl_FragColor=vec4(.012,.016,.026,.59*(1.-smoothstep(.35,1.,length(p))));}`
  }))
  shade.rotation.x=-Math.PI/2
  shade.position.y=.028
  actor.add(shade)
}

function place(actor,road,d,offset,angle,height=0){
  actor.position.set(road.x(d)+offset,road.y(d)+height,-d)
  actor.rotation.set(road.pitch(d)*Math.cos(angle),road.yaw(d)+angle,0,'YXZ')
}

function hazard(clip,[at,kind],scene,road,index){
  const d=road.events[index].d
  const human=['walk','run','cross'].includes(kind)
  const wildlife=kind==='deer'||kind==='sheep'
  const bike=kind==='bike'
  const model={van:'van',pull:'hatchback-sports',reverse:'sedan',right:'suv'}
  const coat=kind==='run'?0xff6a17:road.dark?0x54e4ff:0x3896f8
  const actor=human?pedestrian(kind==='run',1.76,coat):bike?cyclist():wildlife?animal(kind==='deer'):
    vehicle(model[kind],kind==='van'?0xf6f4ef:0xbb3524,road.lit,kind)
  if(human||wildlife||bike)groundShadow(actor,.98,human?.86:2.1)
  else groundShadow(actor,2.6,5.8)
  if(bike){
    const barrier=vehicle('hatchback-sports',0xe4dacf)
    groundShadow(barrier,2.6,5.8)
    place(barrier,road,d+7,-3.64,0)
    scene.add(barrier)
  }
  scene.add(actor)
  actor.name='Hazard '+(index+1)+' '+kind
  actor.userData.trigger=at
  return time=>{
    const t=time-at
    const {offset,angle,travel,metres}=pose(kind,t,clip.speed)
    if(human||wildlife){
      actor.visible=Math.abs(offset)<(human?6.2:14)
      actor.animate(human?t:Math.max(0,t))
    }else if(bike)actor.animate(time)
    else{
      const next=pose(kind,t+.04,clip.speed)
      const turn=T.MathUtils.clamp((next.angle-angle)*8,-.39,.39)
      const reversing=kind==='reverse'&&t<=5
      actor.animate(metres,t,reversing?-turn:turn)
    }
    const onPavement=human&&Math.abs(offset)>road.width
    place(actor,road,d+travel,offset,angle,onPavement?.12:0)
  }
}

function background(scene,clip,road,actors){
  for(let i=0;i<7;i++){
    const at=3+i*8+clip.id%4
    if(clip.events.some(([start])=>Math.abs(at-start-3)<7))continue
    const other=vehicle(['sedan','suv','hatchback-sports','van'][i%4],paint[(i+clip.id)%paint.length],road.lit)
    groundShadow(other,2.6,5.8)
    scene.add(other)
    actors.push(t=>{
      const d=distance(clip,at)+(at-t)*10
      other.visible=d>distance(clip,t)-5&&d<road.max-5
      place(other,road,d,1.74,Math.PI)
      other.animate(t*10,t)
    })
  }
  if(road.country)return
  for(let i=1;i<10;i++){
    const along=62*i,s=i%2?1:-1
    if(!road.clear(along,43)||road.open(s,along,21)||along>road.max)continue
    const person=pedestrian(false,1.62+i%3*.09)
    scene.add(person)
    actors.push(t=>{
      const phase=(t+i*3)%28
      const d=along+1.26*(14-Math.abs(phase-14))
      person.visible=d>distance(clip,t)&&d-distance(clip,t)<98
      if(!person.visible)return
      place(person,road,d,s*4.56,phase>=14?Math.PI:0,.12)
      person.animate(.86*t+i)
    })
  }
}

export async function createDrive(canvas,clip,width=1152){
  const renderer=new T.WebGLRenderer({canvas,antialias:true})
  const decoder=loaders(renderer)
  renderer.setSize(width,width*9/16,false)
  try{
    const road=routeFor(clip)
    const [assets]=await Promise.all([loadScenery(renderer,road,decoder),loadCast(decoder.loader)])
    return await buildScene(clip,renderer,road,assets)
  }catch(error){
    renderer.dispose()
    throw error
  }finally{decoder.textures.dispose()}
}

async function buildScene(clip,renderer,road,assets){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(40,16/9,.085,218)
  street(scene,clip,road,assets)
  await warningSign(scene,road)
  const actors=clip.events.map((event,i)=>hazard(clip,event,scene,road,i))
  actors.push(...road.animate)
  background(scene,clip,road,actors)
  scene.traverse(o=>{
    if(o.isMesh&&!o.isInstancedMesh&&o.material.isMeshStandardMaterial){
      o.castShadow=true
      o.receiveShadow=true
    }
  })
  const light=lightStreet(scene,road,renderer)
  function sample(t){
    const d=distance(clip,t),lead=d+16
    camera.position.set(road.x(d)-1.27,road.y(d)+1.28,-d)
    camera.lookAt(road.x(lead)-1.34,road.y(lead)+.61,-lead)
    light.move(t,camera)
    actors.forEach(fn=>fn(t,d))
    camera.updateMatrixWorld()
  }
  return {
    scene,camera,road,sample,
    draw(t){
      sample(t)
      renderer.render(scene,camera)
      return renderer.info
    },
    dispose(){
      scene.traverse(o=>{
        if(o.isSkinnedMesh){o.skeleton.dispose();o.material.dispose();return}
        o.geometry?.dispose()
        if(o.material?.map?.isCanvasTexture||o.material?.map?.image instanceof HTMLImageElement)o.material.map.dispose()
        o.customDepthMaterial?.dispose()
        o.material?.dispose()
        if(o.isInstancedMesh)o.dispose()
      })
      light.dispose()
      renderer.resetState()
      renderer.dispose()
    }
  }
}
