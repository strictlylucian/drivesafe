import * as T from 'three'
import {position} from './motion'
import {box,mesh} from './models'

export function street(scene,clip){
  const {id,setting,speed}=clip
  let seed=632+id
  const rand=()=> (seed=seed*16807%2147483647)/2147483647
  const country=setting==='country',town=setting==='town'
  const curves=[.009,.013,.008,.011]
  const k=curves[id%4]
  const x=d=>12*Math.sin(k*d+id)
  const yaw=d=>-Math.atan(12*k*Math.cos(k*d+id))
  const events=clip.events.map(([at])=>position(clip,at))
  const unit=new T.BoxGeometry()
  const leaf=new T.IcosahedronGeometry(1,1)
  const roof=new T.CylinderGeometry(0,1,1,4)
  const pole=new T.CylinderGeometry(1,1,1,8)
  const layers=new Map([unit,leaf,roof,pole].map(g=>[g,[]]))
  const place=(geometry,c,offset,y,d,w,h,l,rotation=0)=>{
    const obj=new T.Object3D()
    obj.position.set(x(d)+offset,y,-d)
    obj.rotation.y=yaw(d)+rotation
    obj.scale.set(w,h,l)
    obj.updateMatrix()
    layers.get(geometry).push([obj.matrix,new T.Color(c)])
  }
  const block=(...args)=>place(unit,...args)
  const max=speed*clip.duration+180
  box(scene,country?0x84974a:0x7e9658,0,-.19,-max/2,500,.25,max+200)
  const stone=[0xb26e51,0xd3b08f,0xebdfbc,0x955a47,0xe4dcc6]
  function house(s,d){
    const h=town?8+Math.floor(rand()*3)*3:5.9
    const wall=stone[Math.floor(rand()*stone.length)]
    const side=town?9:12
    block(wall,side*s,h/2,d,6,h,9.8)
    if(!town){
      place(roof,id%2?0x73483d:0x525054,side*s,h+1.32,d,5,2.8,7.6,.785)
      block(0x885548,(side+1)*s,h+1.6,d+2,1,3.6,.85)
      block(0x485e2c,s*6,.52,d+2,1,1.1,6)
    }
    for(let y=1.6;y<h;y+=3)for(const dz of [-3,0,3]){
      block(0xf8eddf,s*(side-3),y,d+dz,.25,1.84,1.64)
      block(dz===0&&y<2?0x334742:0x415565,s*(side-3.07),y,d+dz,.24,1.61,1.39)
      block(0xd1d0c9,s*(side-3.2),y,d+dz,.05,1.61,.055)
    }
  }
  function tree(s,d,side){
    const r=1.6+rand()*1.7
    place(pole,0x694a35,s*side,2,d,.23,4,.23)
    place(leaf,rand()>.5?0x507636:0x345a35,s*side,3+r,d,r,1.3*r,r)
    place(leaf,0x668c41,s*(side-1),3+r,d-1,.8*r,.9*r,.83*r)
  }
  for(let d=-24;d<max;d+=3){
    block(0x505359,0,-.05,d,7.24,.1,3.16)
    if(d%6===0)block(0xf9f4d9,0,.009,d,.115,.01,2)
    for(const s of [-1,1]){
      const junction=events.findIndex((e,i)=>{
        const kind=clip.events[i][1]
        if(kind==='right')return s>0&&Math.abs(d-e)<4
        if(kind==='reverse'||kind==='van')return s<0&&Math.abs(d-e)<4
        return false
      })>=0
      const bay=s<0&&events.some((e,i)=>['pull','bike'].includes(clip.events[i][1])&&d>e-5&&d<e+12)
      if(junction)block(0x55595d,s*8,-.048,d,9,.09,3.2)
      else if(bay)block(0x636669,s*4.55,-.048,d,2.3,.09,3.2)
      else if(!country){
        block(0xb0aba4,s*4.68,.043,d,2.22,.16,3.14)
        block(0xd2ccbc,s*3.64,.073,d,.19,.13,3.14)
      }else{
        block(0xe4e2d4,s*3.39,.009,d,.1,.011,3.17)
        if(!events.some(e=>Math.abs(d-e)<4))block(0x435e29,s*6,.5,d,1.2,1.18,3.22)
      }
      if(d%18===0&&!country){
        tree(s,d,22+rand()*6)
        block(0xc1b3a1,s*32,3,d,8,7,15)
      }
      if(events.some(e=>Math.abs(d-e)<10))continue
      if(d%12===0&&!country)house(s,d)
      if(d%12===6&&(country||rand()>.4))tree(s,d,country?8+rand()*6:5.61)
      if(country&&d%24===0)place(leaf,0x728953,s*47,0,d,32,8+rand()*16,32)
      if(!country&&d%30===0){
        place(pole,0x39434a,s*4,3.4,d,.07,6.8,.07)
        block(0x363b40,s*3.28,6.75,d,1.63,.14,.24)
        block(0xffefbd,s*2.75,6.68,d,.69,.09,.24)
      }
    }
  }
  for(const [geometry,items] of layers){
    if(!items.length){geometry.dispose();continue}
    const layer=new T.InstancedMesh(geometry,new T.MeshLambertMaterial(),items.length)
    items.forEach(([matrix,c],i)=>{layer.setMatrixAt(i,matrix);layer.setColorAt(i,c)})
    scene.add(layer)
  }
  return {x,yaw}
}
