import * as T from 'three'

// Keep a single cross-street axis. Extending a separate rotated strip at
// each metre of a bend makes the strips overlap or fan out into gaps.
export function sideStreets(scene,road,{block,paving,wallPanel},material){
  const vertices=[],uv=[],faces=[]
  for(const {side,d,half,type} of road.openings){
    if(type!=='junction'&&type!=='drive')continue
    const driveway=type==='drive'
    const length=driveway?16:144
    const start=road.width
    const edge=half+.45
    const white=0xf5f0de
    // Sample the same crossfall and edge as the main road at the join.
    for(let row=0;row<=12;row++){
      const v=side*edge*(row/6-1)
      const z=d+v
      const i=vertices.length/3
      for(const u of [-.03,3,length]){
        vertices.push(road.x(u===length?d:z)+side*(start+u),road.y(z)-.002,-z)
        uv.push(v,u)
      }
      if(row)faces.push(i-3,i-2,i,i,i-2,i+1,i-2,i-1,i+1,i+1,i-1,i+2)
    }
    // Blocks use a road-relative yaw by default. Cancel it for transverse runs.
    function across(draw,colour,x,y,v,w,h,l){
      draw(colour,side*(start+x),y,d+v,w,h,l,-road.yaw(d+v))
    }
    if(driveway){
      across(wallPanel,0xf6ebd9,length+3,1.39,0,6,3.15,6.1)
      across(block,0x424449,length+3,3,0,6.32,.22,6.42)
      across(block,0x54616b,length,1.12,0,.15,2.32,4.7)
      for(let i=1;i<=9;i++)across(block,0x404950,length-.08,i*.23,0,.04,.025,4.7)
      continue
    }
    for(const s of [-1,1]){
      if(road.country){
        across(block,white,length/2,.009,s*(edge-.2),length,.009,.1)
      }else{
        across(paving,road.wet?0xb4beca:0xf9efe7,length/2+1.45,.024,s*(edge+1),length-2.9,.18,2)
        across(block,0xd6d2c5,length/2+1.45,.062,s*edge,length-2.9,.14,.16)
      }
    }
    for(const gap of [.38,.65])for(let i=0;i<4;i++){
      block(white,side*(start+gap),.014,d-side*(.36+.88*i),.12,.01,.63)
    }
    for(let x=2.5;x<length;x+=x<19?4:6)across(block,white,x,.012,0,2,.01,.12)
  }
  if(!faces.length)return
  const mesh=new T.BufferGeometry()
  mesh.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  mesh.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  mesh.setIndex(faces)
  mesh.computeVertexNormals()
  const roads=new T.Mesh(mesh,material)
  roads.name='Road'
  roads.receiveShadow=true
  scene.add(roads)
}

export function bridgeLocations(road){
  return road.layout==='quay'?[74,road.events[0].d+88]:[]
}

export function riverBridge(road,{block,paving}){
  for(const d of bridgeLocations(road)){
    const span=(colour,x,y,v,w,h,l,draw=block)=>
      draw(colour,road.x(d)-road.x(d+v)+x,y,d+v,w,h,l,-road.yaw(d+v))
    // Cross the quay and the water, then continue on solid approaches.
    span(0x797773,20,5.91,0,240,1.32,10)
    span(0x505256,20,6.59,0,240,.06,7.5)
    for(let x=-98;x<140;x+=6)span(0xe6e1d5,x,6.63,0,2,.01,.12)
    for(const s of [-1,1]){
      span(0xd2cabb,20,6.66,s*4.35,240,.18,1.3,paving)
      span(0xaba59a,20,6.19,s*5,240,.63,.28)
      for(let x=-100;x<=140;x+=2)span(0x355452,x,7.27,s*4.86,.095,1.18,.09)
      for(const h of [6.87,7.36,7.84])span(0x355452,20,h,s*4.86,240,.1,.12)
    }
    for(const x of [-21,-6.25,7,23,40,56]){
      span(0x918e84,x,1.28,0,1.36,8.15,9.32)
      span(0x817e77,x,5,0,2.62,.65,9.62)
    }
    for(const [x,w] of [[-67,66],[102,76]]){
      span(0x928c84,x,1.36,0,w,8.1,9.8)
      span(0x76786e,x,4.95,0,w,.48,10.08)
    }
  }
}
