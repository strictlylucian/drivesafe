import * as T from 'three'

const brick=[0xa66046,0xc1a078,0xe7d7be,0x894234,0xe7ded0,0xb77e61]
const trim=[0x15524c,0x79332d,0x243856,0x323536,0x8a592e,0x425845]
const shops=['THE BAKERY','BOOKS','MARKET','THE OAK','COFFEE','FLORIST',
  'FISH & CHIPS','OPTICIANS','THE GROCER','SHOES','RECORDS','FURNITURE']

export function masonry(){
  const wall=new T.MeshLambertMaterial()
  wall.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 brick;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      brick=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
    `)
    shader.fragmentShader='varying vec3 brick;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 p=vec2((brick.x+brick.z)*3.65,brick.y*10.);
      p.x+=.5*mod(floor(p.y),2.);
      float shade=fract(sin(dot(floor(p),vec2(37.12,45.78)))*148.57);
      float joint=1.-smoothstep(.03,.15,min(fract(p.x)*2.4,fract(p.y)));
      float detail=1.-smoothstep(.14,.91,length(fwidth(p)));
      diffuseColor.rgb*=(.85+.15*smoothstep(-2.9,2.8,brick.y))*(1.+detail*(shade-.54)*.29);
      diffuseColor.rgb+=vec3(.09,.08,.066)*joint*detail;
    `)
  }
  return wall
}

export function frontages(scene,road,kit){
  const {block,roof,random,wallPanel}=kit
  const {layout,dark,x,y,yaw}=road
  const textures=new Map()
  function fascia(label,tint,s,offset,h,d){
    if(!textures.has(label)){
      const canvas=document.createElement('canvas')
      canvas.width=512;canvas.height=64
      const ctx=canvas.getContext('2d')
      ctx.fillStyle='#'+tint.toString(16).padStart(6,'0')
      ctx.fillRect(0,0,512,64)
      ctx.font='bold 38px Georgia'
      ctx.textAlign='center'
      ctx.fillStyle='#fff4df'
      ctx.fillText(label,256,46)
      const map=new T.CanvasTexture(canvas)
      map.colorSpace=T.SRGBColorSpace
      textures.set(label,new T.MeshBasicMaterial({map}))
    }
    const board=new T.Mesh(new T.PlaneGeometry(8,.89),textures.get(label))
    board.position.set(x(d)+offset*s,y(d)+h,-d)
    board.rotation.y=yaw(d)-s*Math.PI/2
    scene.add(board)
  }
  function house(s,d,store=false){
    const urban=layout==='centre'||layout==='station'
    const floors=urban?3+Math.floor(random()*4):layout==='market'?3:2
    const h=floors*3.05
    const tone=Math.floor(random()*6)
    const wall=layout==='stone'?0xd7c6a1:urban?0xa99b8c:brick[tone]
    const at=store?6.6:layout==='stone'?8:10+random()*2
    const depth=store?9.87:8.44
    wallPanel(wall,s*(at+3.9),h/2,d,7.8,h,depth)
    block(0x605b56,s*(at+3.9),h,d,8,.27,depth+.18)
    if(!urban){
      roof(tone%2?0x574e4a:0x774635,s*(at+3.9),h,d,8.34,2.8,depth+.2)
      block(0x885548,(at+3.3)*s,h+1.64,d+2.9,.8,3.8,.76)
      block(0x754838,(at+3.3)*s,h+3.66,d+2.9,.97,.16,.89)
    }
    if(!store){
      block(0x666262,s*(at+1),.02,d-3,at-5,.15,2.4)
      block(layout==='stone'?0xb7ab95:0x435a2b,s*6.36,.49,d+1.35,.66,1.06,6.4)
      block(trim[tone],s*(at-.08),1.12,d,.22,2.25,1.15)
      block(0xf6edd4,s*(at-.4),2.38,d,.98,.15,1.58)
    }else{
      const id=Math.floor(random()*12)
      const paint=trim[id%6]
      block(paint,s*(at-.06),1.55,d,.32,3.1,depth-.42)
      const light=dark&&id%4!==1
      block(light?0xf9ce85:0x425666,s*(at-.22),1.33,d,.11,1.99,8.9)
      for(let i=-2;i<=2;i++){
        block(paint,s*(at-.31),1.35,d+i*1.7,.1,2.54,.11)
        if(i<2)block(light?0xb58351:0x32414a,s*(at-.29),.55,d+i*1.7+.85,.04,.42+(id+i+2)%3*.24,1.43)
      }
      block(paint,s*(at-.29),1.92,d,.1,.08,8.82)
      fascia(shops[id],paint,s,at-.32,2.88,d)
      if(id%3===0)block(paint,s*(at-.81),2.52,d,1.42,.085,8.3)
    }
    for(let f=store?1:0;f<floors;f++){
      const height=1.58+3.05*f
      for(const z of [-2.75,0,2.75]){
        if(f===0&&z===0)continue
        const glass=dark&&random()>.48?0xffdb93:random()>.5?0x3d4a54:0x52606b
        block(0xefebe0,s*at,height,d+z,.23,1.85,1.69)
        block(glass,s*(at-.11),height,d+z,.14,1.62,1.45)
        block(0xd8d2cb,s*(at-.19),height+.44,d+z,.04,.062,1.48)
        block(0xe9e1d3,s*(at-.19),height,d+z,.04,1.64,.061)
        block(0xd4cabe,s*(at-.14),height-.91,d+z,.32,.14,1.84)
      }
      for(const off of [1.48,5.56]){
        block(0x485969,s*(at+off),height,d-depth/2,1.62,1.65,.17)
      }
    }
  }

  function publicBuilding(s,d,label){
    const station=label==='STATION'
    block(station?0x82888b:0x984935,s*15,3.65,d,10,7.4,27)
    block(0x354857,s*10,4,d,.35,4.1,26)
    for(let i=-12;i<=12;i+=2)block(0xcfd2c4,s*9.8,3.9,d+i,.25,4.1,.15)
    block(0x30373c,s*9.7,3.65,d,6,.25,24)
    fascia(label,0x253855,s,6.6,3.63,d)
    for(let i=-10;i<=10;i+=5)block(0x54575b,s*7.12,1.85,d+i,.14,3.7,.14)
    block(0xa5a097,s*8,.02,d,4,.18,27)
    if(!station)for(let i=-15;i<16;i+=.5)block(0x264637,s*5.6,.82,d+i,.06,1.4,.06)
  }
  return {house,publicBuilding}
}
