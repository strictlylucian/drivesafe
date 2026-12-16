import * as T from 'three'
import {box} from './models'
import {position} from './motion'

export function lightStreet(scene,clip,renderer){
  const warm=clip.id%4===2
  const cloudy=clip.id%4===1
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  scene.add(new T.HemisphereLight(0xd9e8ff,0xf0ddc3,cloudy?2:1.5))
  const sun=new T.DirectionalLight(warm?0xffcb90:0xfff5dd,cloudy?1.25:2.25)
  sun.castShadow=true
  sun.shadow.mapSize.set(1536,1536)
  Object.assign(sun.shadow.camera,{left:-43,right:43,top:43,bottom:-43,near:1,far:140})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias=.045
  sun.shadow.bias=-.0003
  scene.add(sun,sun.target)
  scene.traverse(o=>{
    if(!o.isMesh||o.material.map)return
    o.castShadow=true
    o.receiveShadow=true
  })
  const sky=new T.Mesh(new T.SphereGeometry(190,32,16),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{sky:{value:scene.background},haze:{value:new T.Color(warm?0xffebca:0xecf4f8)}},
    vertexShader:`varying vec3 ray;
      void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 ray;
      uniform vec3 sky,haze;
      void main(){
        float h=clamp(normalize(ray).y*2.6,0.,1.);
        gl_FragColor=vec4(mix(haze,sky,h),1.);
        #include <colorspace_fragment>
      }`
  }))
  scene.add(sky)
  return {
    move(d){
      sky.position.z=-d
      sun.position.set(clip.id%2?32:-33,warm?24:49,-d-6)
      sun.target.position.set(0,0,-d-27)
    },
    dispose(){sun.shadow.dispose()}
  }
}

// Use the same Crown copyright sign artwork as the revision guide.
export function trafficSigns(scene,clip,road){
  const textures=[]
  const country=clip.setting==='country'
  const type=country?4:3
  const loader=new T.TextureLoader()
  const texture=loader.load('signs/'+type+'.jpg')
  texture.colorSpace=T.SRGBColorSpace
  textures.push(texture)
  for(let d=36;d<clip.duration*clip.speed;d+=198){
    if(clip.events.some(([at])=>Math.abs(position(clip,at)-d)<24))continue
    const s=new T.Group()
    box(s,0x696f6c,0,1.2,0,.08,2.4,.08)
    const disc=new T.Mesh(new T.CircleGeometry(.43,36),new T.MeshBasicMaterial({map:texture}))
    disc.position.set(0,2.5,.06)
    s.add(disc)
    s.position.set(road.x(d)-3.98,0,-d)
    s.rotation.y=road.yaw(d)
    scene.add(s)
  }
  return textures
}
