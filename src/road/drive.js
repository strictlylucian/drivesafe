import * as T from 'three'
import {car,paint,walker,animal,box} from './models'
import {street} from './street'
import {position,distance,pose} from './motion'
import {lightStreet,trafficSigns} from './environment'

function hazard(clip,[at,kind],scene,road){
  const d=position(clip,at)
  const human=['walk','run','cross'].includes(kind)
  const wildlife=kind==='deer'||kind==='sheep'
  const bike=kind==='bike'
  const actor=human||bike?walker(bike?0xffcb23:0xc23620,bike):wildlife?animal(kind==='deer'):
    car(kind==='van'?0xf9f8ec:0xb92219,kind==='van')
  const reversing=kind==='reverse'
  const lamps=kind==='pull'||reversing?[box(actor,0x501e14,.73,.8,2.11,.23,.15,.05)]:[]
  if(reversing)lamps.push(box(actor,0x501e14,-.73,.8,2.11,.23,.15,.05))
  if(bike){
    const barrier=car(0xffead6)
    barrier.position.set(road.x(d+7)-3.4,0,-d-7)
    barrier.rotation.y=road.yaw(d+7)
    scene.add(barrier)
  }
  scene.add(actor)
  return time=>{
    const t=Math.max(0,time-at)
    const {offset,angle,travel}=pose(kind,time-at,clip.speed)
    if(human||wildlife){
      actor.animate(t)
      actor.visible=Math.abs(offset)<16
    }
    if(bike)actor.animate(time)
    for(const lamp of lamps){
      const lit=t>0&&(reversing?t<4.45:t<3&&t%.8<.4)
      lamp.material.emissive.setHex(lit?(reversing?0xffffff:0xffa600):0)
    }
    const onPavement=human&&Math.abs(offset)>3.62
    actor.position.set(road.x(d+travel)+offset,onPavement?.12:0,-d-travel)
    actor.rotation.y=angle+road.yaw(d+travel)
  }
}
export function createDrive(canvas,clip){
  const renderer=new T.WebGLRenderer({canvas,antialias:true})
  renderer.setSize(1152,648,false)
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(53,16/9,.06,215)
  scene.background=new T.Color([0xabdaff,0xdce5e9,0xffd8b0,0xabcbe2][clip.id%4])
  scene.fog=new T.Fog(scene.background,45,176)
  const road=street(scene,clip)
  const signs=trafficSigns(scene,clip,road)
  const actors=clip.events.map(event=>hazard(clip,event,scene,road))
  for(let i=0;i<6;i++){
    const at=3+i*8+clip.id%4
    if(clip.events.some(([start])=>Math.abs(at-start-3)<7))continue
    const other=car(paint[(i+clip.id)%paint.length],i===3)
    scene.add(other)
    actors.push(t=>{
      const d=distance(clip,at)+(at-t)*10
      other.position.set(road.x(d)+1.8,0,-d)
      other.rotation.y=Math.PI+road.yaw(d)
    })
  }
  // Roadside foot traffic moving along the pavement, away from the danger zone.
  if(clip.setting!=='country')for(let i=1;i<12;i++){
    const along=45*i
    if(clip.events.some(([start])=>Math.abs(position(clip,start)-along)<40))continue
    const person=walker(paint[i%6])
    scene.add(person)
    actors.push(t=>{
      const d=along+Math.sin(t/12+i)*13
      person.position.set(road.x(d)+(i%2?4.55:-4.55),.12,-d)
      person.rotation.y=road.yaw(d)+(Math.cos(t/12+i)>0?0:Math.PI)
      person.animate(t)
    })
  }
  const light=lightStreet(scene,clip,renderer)
  return {
    draw(t){
      const d=distance(clip,t)
      camera.position.set(road.x(d)-1.28,1.36,-d)
      camera.lookAt(road.x(d+18)-1.38,1.03,-d-18)
      light.move(d)
      actors.forEach(fn=>fn(t))
      renderer.render(scene,camera)
    },
    dispose(){
      scene.traverse(o=>{
        o.geometry?.dispose();o.material?.dispose()
        if(o.isInstancedMesh)o.dispose()
      })
      light.dispose()
      signs.forEach(texture=>texture.dispose())
      renderer.dispose()
    }
  }
}
