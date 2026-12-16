import * as T from 'three'

// Sky, horizon, visibility (m), ambient intensity and direct light.
const forecast={
  bright:[0x5ca2e2,0xfff9ec,199,1.7,2.1],
  sun:[0x468aca,0xffeed2,206,1.5,2.55],
  sunset:[0x858bbc,0xffcb85,165,1.55,2.12],
  cloud:[0x8798ac,0xf2f3fa,157,2.34,.78],
  rain:[0x516277,0xb5c3d2,115,1.85,.44],
  shower:[0x7185a4,0xdde8ed,148,2.12,.8],
  snow:[0x9aadc8,0xf0f5ff,122,2.38,.7],
  fog:[0xcbd3d8,0xe7ebed,94,2.34,.55],
  mist:[0x869d9d,0xd9e3dc,121,2,.99],
  night:[0x08102a,0x354264,123,.77,.26],
  dusk:[0x333f73,0xe1947a,134,1.11,.7]
}
function skyDome(sky,horizon,warm){
  const dome=new T.Mesh(new T.SphereGeometry(190,32,16),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{sky:{value:new T.Color(sky)},haze:{value:new T.Color(horizon)},sun:{value:warm?1:0}},
    vertexShader:`varying vec3 ray;
      void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 ray;
      uniform vec3 sky,haze;
      uniform float sun;
      float hash(vec2 p){return fract(sin(dot(p,vec2(47.12,29.75)))*14132.8);}
      float clouds(vec2 p){
        vec2 b=floor(p),f=smoothstep(vec2(0.),vec2(1.),fract(p));
        return mix(mix(hash(b),hash(b+vec2(1,0)),f.x),mix(hash(b+vec2(0,1)),hash(b+1.),f.x),f.y);
      }
      void main(){
        vec3 dir=normalize(ray);
        float h=clamp(dir.y*2.8,0.,1.);
        vec2 p=dir.xz/max(.02,dir.y)*1.6;
        float cover=clouds(p)*.55+clouds(p*2.3)*.25+clouds(p*5.)*.15+clouds(p*10.)*.05;
        vec3 tint=mix(haze,sky,pow(h,.73));
        tint=mix(tint,haze,.67*smoothstep(.43,.78,cover)*h);
        float radius=distance(dir,normalize(vec3(-.38,.14,-1.)));
        tint+=sun*vec3(1.,.71,.29)*(.93*exp(-radius*7.)+1.-smoothstep(.024,.027,radius));
        gl_FragColor=vec4(tint,1.);
        #include <colorspace_fragment>
      }`
  }))
  dome.frustumCulled=false
  return dome
}

function precipitation(scene,snow){
  const geometry=new T.BufferGeometry()
  const positions=[]
  for(let i=0;i<(snow?1750:950);i++){
    const x=34*Math.sin(371*i)%12,y=11*((i*19.43)%1),z=-(i*2.817%32)
    positions.push(x,y,z)
    if(!snow)positions.push(x+.028,y+.285,z)
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{time:{value:0},travel:{value:0},speed:{value:snow?1.24:11.7}},
    vertexShader:`
      uniform float time,travel,speed;
      varying float fade;
      void main(){
        vec3 p=position;
        p.z=-mod(-p.z-travel,32.)-1.1;
        float tip=${snow?'0.':'float(gl_VertexID%2)*.285'};
        p.y=mod(position.y-tip-time*speed,11.)+tip-3.;
        p.x+=sin(position.z+time*.75)*.68;
        fade=smoothstep(-33.,-21.,p.z)*smoothstep(-3.,-1.,p.y);
        gl_PointSize=clamp(-24./p.z,1.,4.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying float fade;
      void main(){gl_FragColor=vec4(.91,.95,1.,fade*${snow?'.71':'.24'});}
    `
  })
  const drops=snow?new T.Points(geometry,material):new T.LineSegments(geometry,material)
  drops.frustumCulled=false
  scene.add(drops)
  return (t,camera)=>{
    drops.position.copy(camera.position)
    material.uniforms.time.value=t
    material.uniforms.travel.value=-camera.position.z
  }
}

export function lightStreet(scene,road,renderer){
  const {weather,wet,snow,dark}=road
  const [blue,horizon,visibility,ambient,direct]=forecast[weather]
  const warm=weather==='sunset'||weather==='dusk'
  scene.background=new T.Color(horizon)
  scene.fog=new T.Fog(horizon,visibility*.18,visibility)
  renderer.shadowMap.enabled=!dark
  renderer.shadowMap.type=T.PCFShadowMap
  scene.add(new T.HemisphereLight(dark?0xa8c5ff:0xe1eeff,0xf3dfca,ambient))
  const sun=new T.DirectionalLight(warm?0xffb66b:0xfff7ec,direct)
  sun.castShadow=!dark
  sun.shadow.mapSize.set(1536,1536)
  Object.assign(sun.shadow.camera,{left:-43,right:43,top:43,bottom:-43,near:1,far:156})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias=.04
  sun.shadow.bias=-.00025
  const sky=skyDome(blue,horizon,warm)
  scene.add(sun,sun.target,sky)
  const rain=wet||snow?precipitation(scene,snow):null
  const lights=[]
  if(dark){
    for(let i=0;i<4;i++){
      const light=new T.PointLight(0xffdf9c,76,18,1.72)
      lights.push(light)
      scene.add(light)
    }
  }
  return {
    move(t,camera){
      const d=-camera.position.z
      sky.position.copy(camera.position)
      sun.position.set(road.x(d)+(warm?-35:34),warm?23:54,-d-(warm?57:5))
      sun.target.position.set(road.x(d+27),0,-d-27)
      rain?.(t,camera)
      lights.forEach((light,i)=>{
        const z=28*(Math.floor(d/28)+i)
        light.position.set(road.x(z),road.y(z)+5,-z)
      })
    },
    dispose(){sun.shadow.dispose()}
  }
}
