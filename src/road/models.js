import * as T from 'three'
export const paint=[0xe6e4db,0x145273,0xb32525,0x454855,0xced1cd,0x268c8b]

function mesh(parent,geometry,color,x,y,z){
  const material=new T.MeshStandardMaterial({color,roughness:.76})
  const item=new T.Mesh(geometry,material)
  item.position.set(x,y,z)
  parent.add(item)
  return item
}
export function box(parent,color,x,y,z,w,h,d){
  return mesh(parent,new T.BoxGeometry(w,h,d),color,x,y,z)
}
function oval(g,color,x,y,z,w,h,l){
  const part=mesh(g,new T.SphereGeometry(1,12,8),color,x,y,z)
  part.scale.set(w,h,l)
  return part
}

const up=new T.Vector3(0,1,0)
function rod(group,color,r,a,b){
  const part=mesh(group,new T.CylinderGeometry(r,r,1,8),color,0,0,0)
  const delta=new T.Vector3()
  function connect(start,end){
    const source=new T.Vector3(...start)
    delta.set(...end).sub(source)
    part.position.copy(source).addScaledVector(delta,.5)
    part.scale.y=delta.length()
    part.quaternion.setFromUnitVectors(up,delta.normalize())
  }
  if(a)connect(a,b)
  return connect
}

export function cyclist(){
  const g=new T.Group()
  const tyre=0x191d21,frame=0xda4b28,coat=0xf7cb19,jeans=0x273244
  const movers=[]
  oval(g,coat,0,1.3,-.1,.217,.373,.163).rotation.x=-.48
  oval(g,0x88543d,0,1.72,-.29,.128,.155,.14)
  oval(g,0xe8e7d8,0,1.81,-.286,.151,.104,.188)
  box(g,tyre,0,1.22,-.58,.64,.039,.04)
  rod(g,tyre,.024,[0,1.22,-.58],[0,.35,-.55])
  for(const z of [-.55,.55]){
    const wheel=new T.Group()
    g.add(wheel)
    wheel.position.set(0,.35,z)
    mesh(wheel,new T.TorusGeometry(.328,.022,6,32),tyre,0,0,0).rotation.y=Math.PI/2
    for(let i=0;i<8;i++)box(wheel,0xa5a8b0,0,0,0,.006,.646,.006).rotation.x=i*Math.PI/8
    movers.push(t=>wheel.rotation.x=-3.1*t/.35)
    rod(g,frame,.022,[0,.35,z],[0,.31,0])
    rod(g,frame,.022,[0,.35,z],[0,.98,.13])
  }
  rod(g,frame,.027,[0,.31,0],[0,.98,.13])
  rod(g,frame,.026,[0,.31,0],[0,.94,-.56])
  box(g,0xef1919,0,.78,.47,.095,.065,.04).material.emissive.setHex(0xb10500)
  for(const s of [-1,1]){
    const x=.11*s
    rod(g,coat,.068,[.17*s,1.51,-.19],[.29*s,1.26,-.32])
    rod(g,coat,.055,[.29*s,1.26,-.32],[.27*s,1.22,-.58])
    const hip=[x,1,.104],thigh=rod(g,jeans,.092),shin=rod(g,jeans,.066)
    const foot=oval(g,tyre,x,.3,0,.066,.052,.138)
    const crank=rod(g,tyre,.02)
    movers.push(t=>{
      const y=.34+s*.161*Math.cos(t*5.8),z=-s*.161*Math.sin(t*5.8)
      const dy=y-hip[1],dz=z-hip[2]
      const bend=Math.sqrt(.447**2/(dy*dy+dz*dz)-.25)
      const knee=[x,1+dy/2-dz*bend,.104+dz/2+dy*bend]
      thigh(hip,knee)
      shin(knee,[x,y,z+.04])
      foot.position.set(x,y,z)
      crank([0,.31,0],[x,y-.04,z])
    })
  }
  g.animate=t=>movers.forEach(fn=>fn(t))
  return g
}

export function animal(deer){
  const g=new T.Group(),c=deer?0x864729:0xf3efdc,face=deer?c:0x413533
  const body=oval(g,c,0,.86,0,.3,.33,.68)
  oval(g,c,0,1.14,-.54,.16,.42,.18).rotation.x=-.48
  oval(g,face,0,1.43,-.78,.154,.171,.271)
  oval(g,0x392821,0,1.4,-1.02,.079,.062,.062)
  oval(g,0xefe6cd,0,.96,.63,.066,.16,.092)
  const legs=[]
  for(const s of [-1,1]){
    oval(g,face,s*.157,1.59,-.67,.064,.17,.052).rotation.z=-s*.56
    for(const d of [-1,1]){
      const leg=new T.Group()
      g.add(leg)
      leg.position.set(.16*s,.79,d*.403)
      oval(leg,face,0,-.37,0,.061,.425,.062)
      oval(leg,0x312423,0,-.745,-.018,.058,.06,.09)
      legs.push(leg)
    }
  }
  g.animate=t=>{
    body.position.y=.86+.048*Math.abs(Math.sin(9*t))
    legs.forEach((l,i)=>l.rotation.x=Math.sin(9*t+(i===1||i===2?Math.PI:0))*.53)
  }
  if(!deer)g.scale.set(.86,.635,.75)
  return g
}
