import * as T from 'three'

// Project in metres, so a course of bricks or row of tiles stays the same
// size on a terraced house, a tall shopfront and a narrow chimney.
function tiled(map,kind){
  const material=new T.MeshLambertMaterial({map})
  material.customProgramCacheKey=()=>kind
  material.onBeforeCompile=shader=>{
    const coords={
      wall:'vec2(p.x+p.z,-p.y)',
      paving:'(instanceMatrix*vec4(position,1.)).xz',
      roof:'abs(normal.z)>.8?vec2(p.x,-p.y):vec2(p.z,-p.y*1.72)'
    }
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      vec3 p=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      vMapUv=${coords[kind]}*.5;
    `)
  }
  return material
}

function glazing(){
  const mat=new T.MeshLambertMaterial()
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 pane;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      pane=uv;
    `)
    shader.fragmentShader='varying vec2 pane;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 sight=normalize(vViewPosition);
      float edge=1.-abs(dot(sight,normal));
      float sky=smoothstep(.61,.72,pane.y-.15*edge);
      float curtains=smoothstep(.26,.37,abs(pane.x-.5))*(.7+.3*cos(pane.x*123.));
      float interior=.55+.3*pane.y+.25*curtains+.16*sky;
      outgoingLight=outgoingLight*interior+diffuseColor.rgb*edge*edge*.62;
      #include <opaque_fragment>
    `)
  }
  return mat
}

export function kit(scene,road,id,assets){
  let seed=632+id
  const random=()=> (seed=seed*16807%2147483647)/2147483647
  const gable=new T.Shape().moveTo(-.5,0).lineTo(.5,0).lineTo(0,1).closePath()
  const roof=new T.ExtrudeGeometry(gable,{depth:1,bevelEnabled:false}).translate(0,0,-.5)
  const layers=new Map(),obj=new T.Object3D()
  let origin
  function anchor(d){origin=d}
  function layer(name,material,geometry=new T.BoxGeometry()){
    const bins=new Map()
    layers.set(name,{geometry,material,bins})
    return (color,offset,y,d,w,h,l,rotation=0)=>{
      const base=origin===undefined?d:origin
      const yaw=road.yaw(base)
      const dz=d-base
      const pitch=origin===undefined?road.pitch(base):0
      obj.position.set(road.x(base)+offset-dz*Math.sin(yaw),y+road.y(base),-base-dz*Math.cos(yaw))
      obj.rotation.set(pitch,yaw+rotation,0,'YXZ')
      obj.scale.set(w,h,l)
      obj.updateMatrix()
      const bin=Math.floor(base/72)
      if(!bins.has(bin))bins.set(bin,[])
      bins.get(bin).push([obj.matrix.clone(),new T.Color(color)])
    }
  }
  const basic=new T.MeshLambertMaterial()
  const props={random,anchor,install,block:layer('block',basic),
    lamp:layer('light',new T.MeshBasicMaterial())}
  if(!road.country){
    props.windowPane=layer('glass',glazing())
    props.wallPanel=layer('brick',tiled(assets['red-brick'],'wall'))
    props.plaster=layer('render',tiled(assets['white-plaster'],'wall'))
    props.roof=layer('roof',tiled(assets['clay-roof-tiles'],'roof'),roof)
    props.paving=layer('paving',tiled(assets['paving-slabs'],'paving'))
  }
  function install(){
    for(const [name,{geometry,material,bins}] of layers){
      for(const items of bins.values()){
        const mesh=new T.InstancedMesh(geometry,material,items.length)
        mesh.name=name
        items.forEach(([matrix,c],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,c)})
        mesh.castShadow=!['light','paving'].includes(name)
        mesh.receiveShadow=true
        scene.add(mesh)
      }
    }
  }
  return props
}
