import * as T from 'three'
import {bridgeLocations} from './connections.js'

function wind(material,clock){
  material.onBeforeCompile=shader=>{
    shader.uniforms.breeze=clock
    // The exporter bakes wind weights and branch phases into each vertex.
    // Account for GLB position quantisation before applying motion in metres.
    shader.vertexShader='attribute vec4 _wind; uniform float breeze;\n'+
      shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float seed=dot(instanceMatrix[3].xz,vec2(.37,.64));
        float phase=seed+6.283*_wind.g;
        float bend=_wind.r*(.074*sin(breeze*1.4+phase)+.031*sin(breeze*.83+seed));
        float flutter=.014*_wind.b*sin(7.1*breeze+3.2*phase);
        transformed.x+=(bend+flutter)/length(instanceMatrix[0].xyz);
        transformed.z+=(.65*bend-flutter)/length(instanceMatrix[2].xyz);
      `)
  }
}

function materialFor(mesh,road,clock){
  const mat=mesh.material.clone()
  if(mesh.geometry.attributes._wind)wind(mat,clock)
  if(mat.emissiveMap||mat.emissive.getHex()!==0){
    mat.emissiveIntensity=road.dark?.95:.025
  }
  return mat
}

export function landscape(scene,road,assets,random){
  const bins=new Map(),clock={value:0}
  const autumn=['stone','market','pasture'].includes(road.layout)
  const species=road.snow?['snowy-pine','snowy-spruce']:
    road.layout==='forest'?['european-beech','scots-pine']:
    autumn?['silver-birch','sugar-maple']:['silver-birch','european-beech']
  const heights={'snowy-pine':13,'snowy-spruce':10,'scots-pine':21,
    'silver-birch':17,'sugar-maple':18,'european-beech':25}
  const obj=new T.Object3D()
  function place(name,d,offset,height,angle,scale,tint=0xffffff,pitch=0){
    obj.position.set(road.x(d)+offset,road.y(d)+height,-d)
    obj.rotation.set(pitch,angle,0,'YXZ')
    obj.scale.set(...scale)
    obj.updateMatrix()
    if(!bins.has(name))bins.set(name,new Map())
    const group=bins.get(name),key=Math.floor(d/58)
    if(!group.has(key))group.set(key,[])
    group.get(key).push([obj.matrix.clone(),new T.Color(tint)])
  }

  function tree(s,d,offset){
    const near=offset<8
    const name=species[random()<.47?0:1]
    const h=near?6.4+random()*3.8:9+random()*9
    const size=h/heights[name]
    const breadth=size*(near?.92:1.07+random()*.24)
    const colours=road.snow?[0xfafcff,0xffffff,0xe0ecff]:[0xfafaee,0xe6f4cd,0xffedbe]
    place(name,d,s*offset,-.08,random()*6.28,[breadth,size,breadth],colours[Math.floor(random()*3)])
  }

  function hedge(s,d,at,length,height){
    const count=Math.ceil(length/2.4)
    for(let i=0;i<count;i++){
      const z=d+length*((i+.5)/count-.5)
      place('clipped-hedge-straight',z,at*s,-.07,road.yaw(z)+Math.PI/2,
        [length/count*.52,height/1.5,.88],0xe5eccd)
    }
  }

  function verge(s,d){
    for(let i=0;i<3;i++){
      const w=.52+random()*.8
      place('meadow-grass-patch',d+i*1.42,s*(road.width+.6+random()*.8),
        -.1,random()*6.28,[w,.4+random()*.34,w],autumn?0xffde81:0xcdeeac)
    }
  }

  function building(name,s,d,setback,scale,tint=0xffffff){
    place(name,d,s*setback,-.08,road.yaw(d)-s*Math.PI/2,[scale,scale,scale],tint)
  }

  function sidePlots(){
    const urban=['shops','market','centre','station'].includes(road.layout)
    const village=['estate','gardens','stone'].includes(road.layout)
    for(const {type,side,d} of road.openings){
      if(type!=='junction'||road.country)continue
      for(const direction of [-1,1]){
        const z=d+direction*14
        if(bridgeLocations(road).some(at=>Math.abs(at-z)<15))continue
        if(urban||village){
          const model=urban?'corner-shop-block':'village-house'
          const scale=urban?.8:.88
          for(const x of [36,58,80]){
            place(model,z,road.x(d)-road.x(z)+side*x,-.08,direction===1?0:Math.PI,[scale,scale,scale])
          }
        }
        for(const x of [28,47,71])tree(side,d+direction*8,x)
      }
    }
  }

  function install(){
    sidePlots()
    const chunks=[]
    for(const [name,groups] of bins){
      assets[name].traverse(mesh=>{
        if(!mesh.isMesh)return
        if(name==='sugar-maple'&&mesh.name.startsWith('leaves_lod'))return
        const mat=materialFor(mesh,road,clock)
        const shadow=name!=='meadow-grass-patch'&&!road.dark
        let depth
        if(shadow&&mesh.geometry.attributes._wind){
          depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:mat.map,alphaTest:mat.alphaTest})
          wind(depth,clock)
        }
        for(const [key,instances] of groups){
          const batch=new T.InstancedMesh(mesh.geometry,mat,instances.length)
          batch.name=name
          for(const [i,[matrix,tint]] of instances.entries()){
            batch.setMatrixAt(i,new T.Matrix4().multiplyMatrices(matrix,mesh.matrixWorld))
            batch.setColorAt(i,tint)
          }
          batch.castShadow=shadow
          batch.receiveShadow=true
          if(depth)batch.customDepthMaterial=depth
          scene.add(batch)
          chunks.push({batch,start:key*58})
        }
      })
    }
    road.animate.push((t,d)=>{
      clock.value=t
      for(const {batch,start} of chunks)batch.visible=start+90>d&&start<d+scene.fog.far+20
    })
  }
  return {tree,hedge,verge,building,install}
}
