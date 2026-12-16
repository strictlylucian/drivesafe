import * as T from 'three'

const brick=[0xfbd8c4,0xeac898,0xe7d7be,0xceaaa1,0xe4dcc6,0xffeacc]
const trim=[0x15524c,0x79332d,0x243856,0x323536,0x8a592e,0x425845]
const shops=['THE BAKERY','BOOKS','MARKET','THE OAK','COFFEE','FLORIST',
  'FISH & CHIPS','OPTICIANS','THE GROCER','SHOES','RECORDS','FURNITURE']

export function frontages(scene,road,kit,plants){
  const {block,roof,random,wallPanel,plaster,windowPane}=kit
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
    const wall=layout==='stone'?0xe8d3ac:brick[tone]
    const facade=layout==='stone'||tone===2||tone===4?plaster:wallPanel
    const at=store?6.6:layout==='stone'?8:10+random()*2
    const depth=store?9.87:8.44
    facade(wall,s*(at+3.9),h/2,d,7.8,h,depth)
    block(0x605b56,s*(at+3.9),h,d,8,.27,depth+.18)
    if(!urban){
      roof(tone%2?0x938887:0xf4ccc3,s*(at+3.9),h,d,8.34,2.8,depth+.2)
      wallPanel(0xfeddd3,(at+3.3)*s,h+1.64,d+2.9,.8,3.8,.76)
      block(0x754838,(at+3.3)*s,h+3.66,d+2.9,.97,.16,.89)
      for(const off of [3.1,3.52])block(0xb3644a,(at+off)*s,h+3.95,d+2.9,.23,.48,.23)
      block(0x28282a,s*(at-.26),h-.07,d,.13,.11,depth+.23)
      block(0x353333,s*(at-.12),h/2,d-3.91,.105,h,.105)
    }
    if(!store){
      block(0x666262,s*(at+1),.02,d-3,at-5,.15,2.4)
      if(layout==='stone')wallPanel(0xfcebd3,s*6.36,.49,d+1.35,.66,1.06,6.4)
      else plants.hedge(s,d+1.35,6.46,6.4,1.1)
      block(0xe2d5ba,s*(at-.28),.12,d,.93,.25,1.72)
      block(0x363537,s*(at-.23),1.14,d,.12,2.32,1.34)
      block(trim[tone],s*(at-.31),1.12,d,.105,2.25,1.15)
      block(0xcda25f,s*(at-.37),.92,d,.04,.085,.38)
      block(0x3b545c,s*(at-.37),1.73,d,.03,.57,.78)
      block(0xf6edd4,s*(at-.4),2.38,d,.98,.15,1.58)
      for(const z of [-.69,.69])block(0xede7db,s*(at-.78),1.16,d+z,.13,2.32,.13)
      roof(0xbc9681,s*(at-.46),2.45,d,1.46,.47,1.82)
    }else{
      const id=Math.floor(random()*12)
      const paint=trim[id%6]
      block(paint,s*(at-.06),1.55,d,.32,3.1,depth-.42)
      const light=dark&&id%4!==1
      windowPane(light?0xf9ce85:0x425666,s*(at-.22),1.33,d,.11,1.99,8.9)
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
        block(0xeee4cf,s*at,height+.94,d+z,.36,.18,1.94)
        block(0xefebe0,s*at,height,d+z,.23,1.85,1.69)
        windowPane(glass,s*(at-.11),height,d+z,.14,1.62,1.45)
        block(0xd8d2cb,s*(at-.19),height+.44,d+z,.04,.062,1.48)
        block(0xe9e1d3,s*(at-.19),height,d+z,.04,1.64,.061)
        block(0xd4cabe,s*(at-.14),height-.91,d+z,.32,.14,1.84)
      }
      for(const off of [1.48,5.56]){
        block(0xe2dccc,s*(at+off),height,d-depth/2,1.81,1.86,.17)
        windowPane(0x485969,s*(at+off),height,d-depth/2-.083,1.62,1.65,.13)
        block(0xe8e1d0,s*(at+off),height,d-depth/2-.16,.085,1.66,.046)
        block(0xe8e1d0,s*(at+off),height-.87,d-depth/2-.14,1.9,.12,.4)
      }
    }
  }

  function publicBuilding(s,d,label){
    if(label==='SCHOOL'){
      plants.building('school-building',s,d,20,.94)
      fascia(label,0x1b4745,s,6.2,1.23,d+5)
      for(let z=-15;z<=15;z+=.5)block(0x264637,s*6.31,.82,d+z,.06,1.4,.06)
      for(const h of [.42,1.35])block(0x264637,s*6.31,h,d,.07,.085,30)
      return
    }
    wallPanel(0xffe0d5,s*15,3.65,d,10,7.4,27)
    block(0x354857,s*10,4,d,.35,4.1,26)
    for(let i=-12;i<=12;i+=2)block(0xcfd2c4,s*9.8,3.9,d+i,.25,4.1,.15)
    block(0x30373c,s*9.7,3.65,d,6,.25,24)
    fascia(label,0x253855,s,6.6,3.63,d)
    for(let i=-10;i<=10;i+=5)block(0x54575b,s*7.12,1.85,d+i,.14,3.7,.14)
    block(0xa5a097,s*8,.02,d,4,.18,27)
  }
  return {house,publicBuilding}
}
