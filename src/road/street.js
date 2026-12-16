import {roadSurface} from './surface.js'
import {frontages} from './frontages.js'
import {kit} from './streetscape.js'
import {landscape} from './landscape.js'
import {vehicle} from './cast.js'
import {paint} from './models.js'
import {streetDetails} from './streetDetails.js'
import {bridgeLocations} from './connections.js'

function riverBank(d,props,plants,road){
  const {block}=props
  block(0x49525a,6.28,.57,d,.09,1.25,.09)
  for(const h of [.52,1.13])block(0x49525a,6.28,h,d,.08,.08,4.16)
  block(0x646b59,118,.18,d,126,3,4.25)
  if(bridgeLocations(road).some(at=>Math.abs(d-at)<19))return
  if(d%36===0)plants.building('apartment-block',1,d,66,.94)
  if(d%12===0)plants.tree(1,d,56)
}

function rural(s,d,road,props,plants){
  const {random,block}=props
  const {snow,layout}=road
  const forest=layout==='forest'||snow
  if(!snow)plants.verge(s,d)
  if(layout==='fields'||layout==='forest'){
    plants.hedge(s,d,5.95,4,layout==='fields'?.92:1.13)
  }
  if(layout==='pasture'||snow){
    block(0x6f573f,s*5.4,.5,d,.18,1.3,.18)
    for(const h of [.44,.92])block(0x836042,s*5.4,h,d,.12,.13,4.25)
    if(snow)block(0xeaeff4,s*5.4,1.02,d,.14,.09,4.26)
  }
  if(random()<(forest?.8:.2))plants.tree(s,d,6.9+random()*7)
  if(forest&&d%8===0)plants.tree(s,d,16+random()*8)
  if(!forest&&d%104===0)plants.building('village-house',s,d,24,.85)
}

function buildings(s,road,props,plants,front){
  const {layout,max,open}=road
  const landmark=(layout==='school'||layout==='station')&&s===1
  const centre=road.events[0].d
  if(landmark)front.publicBuilding(s,centre,layout.toUpperCase())
  const town=['shops','market','station','centre'].includes(layout)
  const mixed=layout==='centre'||layout==='station'
  const hall=layout==='market'&&s===-1
  if(hall)plants.building('town-hall',s,centre,22,.7)
  for(let d=-10,i=0;d<max;d+=town?10:13,i++){
    if(bridgeLocations(road).some(at=>Math.abs(d-at)<15))continue
    const gap=open(s,d,6)
    if(gap&&gap.type!=='parking'&&gap.type!=='bay')continue
    if((landmark||hall)&&Math.abs(d-centre)<(layout==='school'?27:20))continue
    if(town){
      // Reserve two consecutive plots for wider blocks, leaving the view
      // down junctions and the space around public entrances unobstructed.
      const fits=!open(s,d+5,10)&&(!(landmark||hall)||Math.abs(d+5-centre)>27)
      if(fits&&(i+s)%3===0){
        if(mixed&&i%2===0)plants.building('apartment-block',s,d+5,12.7,.64)
        else plants.building('corner-shop-block',s,d+5,15.1,.87)
        d+=10
        continue
      }
    }else if(layout==='estate'&&s===1&&i%4===0){
      plants.tree(s,d,9)
      plants.tree(s,d+3,14)
      continue
    }else if(['estate','gardens','stone'].includes(layout)&&(i+s)%3===0){
      plants.building('village-house',s,d,14,.8,i%2?0xebf7ff:0xfff6e4)
      plants.hedge(s,d-2.8,6.3,4.3,.95)
      plants.tree(s,d+4.9,8.7)
      continue
    }
    props.anchor(d)
    front.house(s,d,town)
    props.anchor()
  }
}

export function street(scene,clip,road,assets){
  const {country,max,layout,clear,open,dark}=road
  const props=kit(scene,road,clip.id,assets)
  const {random,block,lamp}=props
  roadSurface(scene,road,props,assets)
  streetDetails(scene,road,props)
  const plants=landscape(scene,road,assets,random)
  const front=frontages(scene,road,props,plants)
  const urban=['shops','market','station','centre'].includes(layout)
  for(const s of [-1,1]){
    const river=layout==='quay'&&s===1
    for(let d=-16;d<max;d+=4){
      if(river){
        riverBank(d,props,plants,road)
        continue
      }
      if(bridgeLocations(road).some(at=>Math.abs(d-at)<8))continue
      if(!country&&d%28===0&&clear(d,13)&&!open(s,d,2)){
        block(0x41484a,s*5.55,3.59,d,.108,7.2,.108)
        block(0x41484a,s*4.45,7.17,d,2.3,.13,.14)
        lamp(dark?0xffe6ac:0xb7babc,s*3.24,7.1,d,1.04,.15,.38)
      }
      if(open(s,d,2)||!clear(d,11))continue
      if(country)rural(s,d,road,props,plants)
      else{
        if(!urban&&d%16===0)plants.tree(s,d,22+random()*3)
        if(d%28!==0&&d%(urban?32:16)===0){
          plants.tree(s,d,5.45)
          block(0x484740,s*5.45,.118,d,.8,.024,.95)
        }
      }
    }
    if(country||river)continue
    buildings(s,road,props,plants,front)
    for(const {d,type,side} of road.openings){
      if(type!=='parking'||side!==s)continue
      const car=vehicle(random()>.5?'sedan':'hatchback-sports',paint[Math.floor(random()*paint.length)])
      car.name='Parked car'
      car.position.set(road.x(d)+s*(road.width+.92),road.y(d),-d)
      car.rotation.y=(s===1?Math.PI:0)+road.yaw(d)
      car.rotation.x=road.pitch(d)*-s
      scene.add(car)
    }
  }
  props.install()
  plants.install()
}
