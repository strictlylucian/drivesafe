import * as T from 'three'
import {sideStreets} from './connections.js'

// Longitudinal UVs stay fixed in metres as the road bends. The second
// coordinate runs along the road and the first measures distance from centre.
function asphalt(road,map){
  const material=new T.MeshLambertMaterial({map,color:road.wet?0x96aabc:0xf3f5fa})
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 lane;\n'+shader.vertexShader.replace('#include <uv_vertex>','lane=uv;vMapUv=lane*.25;')
    shader.fragmentShader=`
      varying vec2 lane;
      float grit(vec2 p){
        vec3 q=fract(vec3(p.xyx)*.1031);
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float noiseAt(vec2 p){
        vec2 a=floor(p), f=smoothstep(vec2(0.),vec2(1.),fract(p));
        return mix(mix(grit(a),grit(a+vec2(1,0)),f.x),mix(grit(a+vec2(0,1)),grit(a+1.),f.x),f.y);
      }
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      float patchiness=noiseAt(lane*vec2(1.4,.44));
      float grain=grit(floor(lane*81.));
      float nearFade=1.-smoothstep(5.,26.,vViewPosition.z);
      float track=abs(abs(abs(lane.x)-${road.width/2})-.79);
      diffuseColor.rgb*=.77+.34*patchiness+nearFade*(grain-.5)*.32+smoothstep(.1,.65,track)*.13;
      ${road.snow?`
        float cover=smoothstep(.15,.54,track+.24*(patchiness-.5)+.13*grain);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.79,.85,.93),cover*.94);`:''}
    `).replace('#include <opaque_fragment>',`
      ${road.wet?`
        float sheen=smoothstep(.1,.9,patchiness+.15*grain)*smoothstep(1.,18.,vViewPosition.z);
        outgoingLight+=vec3(.10,.13,.16)*sheen;`:''}
      ${road.dark||road.wet?`
        float along=abs(mod(lane.y+14.,28.)-14.);
        float edge=abs(lane.x)-2.7;
        outgoingLight+=vec3(.26,.16,.07)*exp(-along*along*.038-edge*edge*.52)*(.56+patchiness*.55);
        float beam=1.-smoothstep(2.,4.2,abs(lane.x+1.65));
        outgoingLight+=vec3(.18,.18,.145)*beam*(1.-smoothstep(6.,34.,vViewPosition.z));`:''}
      #include <opaque_fragment>
    `)
  }
  return material
}

function ribbon(scene,road,left,right,height,material,name,terrain=false){
  const vertices=[],uv=[],faces=[]
  const offsets=terrain?[-185,-124,-94,-80,-68,-59,-49,-41,-34,-30,0,30,34,41,49,59,68,80,94,124,185]:[left,right]
  const count=offsets.length
  for(let d=-30;d<=road.max;d+=terrain?2:1){
    const i=vertices.length/3
    for(const [index,offset] of offsets.entries()){
      const reach=Math.max(0,Math.abs(offset)-31)
      const cut=terrain&&road.openings.find(o=>o.type==='junction'&&o.side===Math.sign(offset))
      const slope=cut?Math.min(1,Math.max(0,(Math.abs(cut.d-d)-8)/29)):1
      const rise=terrain?slope*Math.min(1,reach/36)**1.6*(12+7*Math.sin(d*.035+offset*.05)+5*Math.cos(d*.052-offset*.092)):0
      vertices.push(road.x(d)+offset,road.y(d)+height+rise,-d)
      uv.push(offset,d)
      const n=i+index
      if(i&&index)faces.push(n-count-1,n-count,n-1,n-1,n-count,n)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(faces)
  g.computeVertexNormals()
  const strip=new T.Mesh(g,material)
  strip.name=name
  strip.receiveShadow=true
  scene.add(strip)
}

export function roadSurface(scene,road,props,assets){
  const {block,paving}=props
  const {width:w,snow,layout,country,wet}=road
  const grass=layout==='pasture'?0xffe69a:wet?0xb0b5a8:0xeff0cb
  const ground=snow?new T.MeshLambertMaterial({color:0xe8eef6}):
    new T.MeshLambertMaterial({map:assets['fairway-grass'],color:grass})
  if(!snow)ground.map.repeat.set(.25,.25)
  ribbon(scene,road,-190,layout==='quay'?7:190,-.055,ground,snow?'Landscape':'Grass',country)
  if(layout==='quay')ribbon(scene,road,6,150,-1.25,new T.MeshLambertMaterial({color:0x598ca3}),'Landscape')
  const tarmac=asphalt(road,assets.asphalt)
  ribbon(scene,road,-w,w,0,tarmac,'Road')
  sideStreets(scene,road,props,tarmac)
  const white=snow?0xa4acb4:0xf5f0de
  for(let d=-15;d<road.max;d+=1){
    const junction=road.openings.some(o=>o.type==='junction'&&Math.abs(d-o.d)<24)
    const crossing=road.zebra!==null&&Math.abs(d-road.zebra)<19
    if(!crossing&&!['estate','gardens'].includes(layout)&&d%6===0){
      block(white,0,.01,d,.105,.01,junction?4:2)
    }
    for(const s of [-1,1]){
      const opening=road.open(s,d,.45)
      if(opening){
        const bay=opening.type==='bay'||opening.type==='parking'
        const drive=opening.type==='drive'
        if(bay)block(0x66696b,s*(w+1.05),-.049,d,2.18,.094,1.31)
        if(bay&&!country)paving(0xe2dfdb,s*(w+2.65),.028,d,1.12,.18,1.24)
        if(!drive&&d%2===0)block(white,s*(w-.09),.009,d,.09,.009,.94)
        continue
      }
      if(country){
        block(white,s*(w-.16),.008,d,.095,.009,1.14)
        if(snow)block(0xedf4ff,s*(w+.51),.054,d,1.16,.2,1.15)
      }else{
        paving(wet?0xb4beca:0xf9efe7,s*(w+1.44),.027,d,2.9,.18,1.18)
        block(wet?0xa1a2a0:0xd6d2c5,s*(w+.055),.063,d,.17,.14,1.16)
        if(!crossing&&['shops','centre','station'].includes(layout)){
          for(const gap of [.16,.31])block(0xf2c55a,s*(w-gap),.009,d,.078,.009,1.09)
        }
      }
    }
  }
}
