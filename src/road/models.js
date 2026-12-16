import * as T from 'three'
const tyre=0x1a1c21
const glass=0x253845
const silver=0xc4c9ce
export const paint=[0xe6e4db,0x145273,0xb32525,0x454855,0xced1cd,0x268c8b]

export function mesh(parent,geometry,color,x,y,z){
  const material=new T.MeshStandardMaterial({color,roughness:.76})
  const item=new T.Mesh(geometry,material)
  item.position.set(x,y,z)
  parent.add(item)
  return item
}
export function box(parent,color,x,y,z,w,h,d){
  return mesh(parent,new T.BoxGeometry(w,h,d),color,x,y,z)
}
function wheel(g,x,y,z,r){
  for(const [rad,depth,c] of [[r,.19,tyre],[r*.6,.2,silver],[r*.35,.205,0x3e4650]]){
    mesh(g,new T.CylinderGeometry(rad,rad,depth,16),c,x,y,z).rotation.z=Math.PI/2
  }
}
function body(g,color,levels){
  const verts=[],faces=[]
  levels.forEach(([y,w,front,rear],i)=>{
    verts.push(-w,y,front,w,y,front,w,y,rear,-w,y,rear)
    if(i)for(let j=0;j<4;j++){
      const a=4*i+j,b=4*i+(j+1)%4
      faces.push(a,b,a-4,b,b-4,a-4)
    }
  })
  const end=levels.length*4-4
  faces.push(end,end+2,end+1,end,end+3,end+2)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  geo.setIndex(faces);geo.computeVertexNormals()
  mesh(g,geo,color,0,0,0).material.side=T.DoubleSide
}
export function car(color,van=false){
  const g=new T.Group()
  box(g,0x32373d,0,.021,0,1.94,.016,4.2)
  body(g,color,[[.2,.82,-2,2],[.48,.9,-2.12,2.08],[.85,.88,-2,2],[1,.85,-1.42,1.94]])
  const top=van?2.24:1.53
  body(g,glass,[[.95,.84,-1.41,1.88],[top,.71,van?-.86:-.53,1.46]])
  box(g,color,0,top,van?.3:.46,1.44,.07,van?2.4:2.05)
  if(van)box(g,color,0,1.56,.84,1.77,1.45,2.36)
  for(const s of [-1,1]){
    for(const z of [-1.33,1.32])wheel(g,.82*s,.335,z,.335)
    box(g,color,s*.79,1.22,.29,.1,.54,.095).rotation.z=s*.18
    box(g,color,s*.94,1,-.78,.24,.15,.21)
    box(g,0xfcf9e7,s*.61,.73,-2.05,.43,.18,.09)
    box(g,0xa30d0a,s*.63,.75,2.049,.4,.25,.09)
  }
  box(g,tyre,0,.55,-2.11,.97,.32,.05)
  box(g,0xffb616,0,.59,2.086,.53,.14,.02)
  for(let i=-3;i<=3;i++)box(g,0x292216,i*.061,.59,2.098,.033,.083,.006)
  box(g,0xf1f1ed,0,.54,-2.14,.53,.14,.02)
  box(g,tyre,0,.3,2.04,1.6,.1,.05)
  return g
}
function sphere(g,c,x,y,z,r){
  return mesh(g,new T.SphereGeometry(r,12,10),c,x,y,z)
}
export function walker(colour,cycle=false){
  const g=new T.Group()
  const base=cycle?.26:0
  sphere(g,0xa86544,0,1.59+base,0,.15)
  sphere(g,0xa86544,0,1.575+base,-.14,.035)
  sphere(g,cycle?0xeef375:0x31201c,0,1.66+base,.02,.155)
  box(g,colour,0,1.16+base,0,.43,.58,.26)
  const legs=[]
  for(const s of [-1,1]){
    box(g,colour,s*.257,1.19+base,-.12,.128,.55,.14).rotation.x=cycle?1:.38
    sphere(g,0xa86544,s*.257,(cycle?1.02:.91)+base,cycle?-.37:-.225,.07)
    const leg=new T.Group()
    g.add(leg);leg.position.set(.11*s,.92+base,0)
    box(leg,0x253149,0,-.41,0,.16,.87,.195)
    box(leg,0x1e2023,0,-.85,-.033,.175,.12,.29)
    legs.push(leg)
    if(cycle){
      mesh(g,new T.TorusGeometry(.345,.041,7,24),tyre,0,.37,.58*s).rotation.y=Math.PI/2
      box(g,tyre,0,.72,s*.32,.06,.94,.07).rotation.x=-s*.57
    }
  }
  if(cycle){
    box(g,0xb82c16,0,.65,0,.065,.07,1)
    box(g,tyre,0,1.22,-.56,.62,.06,.06)
  }
  g.animate=t=>legs.forEach((l,i)=>l.rotation.x=Math.sin(8*t+i*Math.PI)*.5)
  return g
}
export function animal(deer){
  const g=new T.Group(),c=deer?0x935638:0xefece0
  sphere(g,c,0,.78,0,.45).scale.set(.77,.78,1.6)
  box(g,c,0,1.03,-.52,.24,.78,.28).rotation.x=-.43
  box(g,c,0,1.39,-.82,.27,.32,.51)
  const legs=[]
  for(const s of [-1,1]){
    box(g,c,s*.14,1.6,-.73,.1,.25,.08).rotation.z=-s*.56
    for(const d of [-1,1])legs.push(box(g,c,.19*s,.36,d*.42,.1,.75,.11))
  }
  g.animate=t=>legs.forEach((l,i)=>l.rotation.x=Math.sin(9*t+i*3)*.38)
  if(!deer)g.scale.setScalar(.76)
  return g
}
