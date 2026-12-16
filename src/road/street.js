import * as T from 'three'
import {roadSurface} from './surface.js'
import {frontages,masonry} from './frontages.js'
import {routeFor} from './routes.js'
import {vehicle} from './cast.js'
import {paint} from './models.js'
import {streetDetails} from './streetDetails.js'

function kit(scene,road,id){
  let seed=632+id
  const random=()=> (seed=seed*16807%2147483647)/2147483647
  const unit=new T.BoxGeometry(),leaf=new T.IcosahedronGeometry(1,1)
  const cone=new T.ConeGeometry(1,1,8)
  const gable=new T.Shape().moveTo(-.5,0).lineTo(.5,0).lineTo(0,1).closePath()
  const roof=new T.ExtrudeGeometry(gable,{depth:1,bevelEnabled:false}).translate(0,0,-.5)
  const lamp=new T.BoxGeometry(),wall=new T.BoxGeometry()
  const layers=new Map([unit,leaf,roof,cone,lamp,wall].map(g=>[g,new Map()]))
  const obj=new T.Object3D()
  const place=geometry=>(color,offset,y,d,w,h,l,rotation=0)=>{
    obj.position.set(road.x(d)+offset,y+road.y(d),-d)
    obj.rotation.set(road.pitch(d),road.yaw(d)+rotation,0,'YXZ')
    obj.scale.set(w,h,l)
    obj.updateMatrix()
    const bins=layers.get(geometry),bin=Math.floor(d/94)
    if(!bins.has(bin))bins.set(bin,[])
    bins.get(bin).push([obj.matrix.clone(),new T.Color(color)])
  }
  function install(){
    for(const [geometry,bins] of layers){
      const material=geometry===lamp?new T.MeshBasicMaterial():geometry===wall?masonry():new T.MeshLambertMaterial({flatShading:true})
      for(const items of bins.values()){
        const layer=new T.InstancedMesh(geometry,material,items.length)
        items.forEach(([matrix,c],i)=>{layer.setMatrixAt(i,matrix);layer.setColorAt(i,c)})
        layer.castShadow=geometry!==lamp
        layer.receiveShadow=true
        scene.add(layer)
      }
    }
  }
  return {random,install,block:place(unit),wallPanel:place(wall),leaf:place(leaf),roof:place(roof),pine:place(cone),lamp:place(lamp)}
}

export function street(scene,clip){
  const road=routeFor(clip)
  const {country,max,layout,clear,open,snow,dark}=road
  const props=kit(scene,road,clip.id)
  const {random,block,leaf,pine,lamp}=props
  roadSurface(scene,road,block)
  streetDetails(scene,road,props)
  const {house,publicBuilding}=frontages(scene,road,props)
  const forest=layout==='forest'||snow,quay=layout==='quay'
  const urban=['shops','market','station','centre'].includes(layout)
  function tree(s,d,offset){
    const r=1.55+random()*1.95
    block(0x574333,s*offset,2.6,d,.38,5.46,.42)
    if(forest&&random()>.28){
      for(let i=0;i<3;i++){
        const w=r*(1-i*.21)
        pine(0x23473b,s*offset,3+r+i*2,d,w,r+2,w)
        if(snow)pine(0xe1ebf7,s*offset,3.5+r+i*2,d,w*.94,r+1.8,w*.94)
      }
    }else{
      const autumn=['stone','pasture','market'].includes(layout)
      const palette=autumn?[0xa5512a,0xd09031,0x7e7931]:[0x29472b,0x416233,0x66853c]
      for(let i=0;i<6;i++){
        const a=i*2.4
        leaf(snow?0xbac7d1:palette[Math.floor(random()*3)],s*offset+Math.cos(a)*r*.5,
          2.1+r+i*.51,d+Math.sin(a)*r*.59,r*.85,r*.96,r*.91)
      }
    }
  }
  for(const s of [-1,1]){
    const river=quay&&s===1
    for(let d=-18;d<max;d+=4){
      if(d%28===0&&!river){
        leaf(snow?0xe8eef3:country?0x748449:0x627751,s*62,0,d,38,10+random()*17,36)
        if(country)leaf(snow?0xbccad7:0x61714b,s*34,-3,d,21,8+random()*7,30)
      }
      if(river){
        block(0x49525a,6.28,.57,d,.09,1.25,.09)
        for(const h of [.52,1.13])block(0x49525a,6.28,h,d,.08,.08,4.16)
        if(d%12===0){
          block(0x646b59,64,.67,d,18,4,14)
          block(0xb79779,63,4,d,11,9+random()*22,12)
        }
        continue
      }
      if(!country&&d%28===0&&clear(d,11)&&!open(s,d,2)){
        block(0x41484a,s*5.55,3.59,d,.108,7.2,.108)
        block(0x41484a,s*4.45,7.17,d,2.3,.13,.14)
        lamp(dark?0xffe6ac:0xb7babc,s*3.24,7.1,d,1.04,.15,.38)
      }
      if(open(s,d,2)||!clear(d,8))continue
      if(country){
        if(forest||layout==='fields'){
          const h=forest?1.36:.88
          leaf(snow?0xcdd9de:0x4b612e,s*6,h*.42,d,1.38,h*.75,3.65)
        }else{
          block(0x6f573f,s*5.4,.5,d,.18,1.3,.18)
          for(const h of [.44,.92])block(0x836042,s*5.4,h,d,.12,.13,4.25)
        }
        if(random()<(forest?.88:.18))tree(s,d,7+random()*8)
        if(forest)tree(s,d,16+random()*6)
        if(!forest&&d%88===0){
          block(0x9d6146,s*25,2,d,11,4.2,16)
          props.roof(0x5c6160,s*25,4,d,12,3,17)
        }
      }else{
        if(d%12===0)tree(s,d,19+random()*5)
        if(!urban&&d%16===0&&random()>.42)tree(s,d,5.76)
        if(layout==='gardens'&&d%12===0)tree(s,d,7.9)
      }
    }
    if(country||river)continue
    const landmark=layout==='school'||layout==='station'
    const centre=road.events[0].d
    if(landmark&&s===1)publicBuilding(s,centre,layout.toUpperCase())
    for(let d=-10;d<max;d+=urban?10:13){
      const gap=open(s,d,6)
      if((gap&&gap.type!=='parking'&&gap.type!=='bay')||(landmark&&s===1&&Math.abs(d-centre)<21))continue
      if(layout==='estate'&&s===1&&d%5<2){
        tree(s,d,9)
        tree(s,d+3,14)
      }else house(s,d,urban)
    }
    for(const {d,type,side} of road.openings){
      if(type!=='parking'||side!==s)continue
      const car=vehicle(random()>.5?'sedan':'hatchback-sports',paint[Math.floor(random()*paint.length)])
      car.position.set(road.x(d)+s*(road.width+.92),road.y(d),-d)
      car.rotation.y=(s===1?Math.PI:0)+road.yaw(d)
      car.rotation.x=road.pitch(d)*-s
      scene.add(car)
    }
  }
  props.install()
  return road
}
