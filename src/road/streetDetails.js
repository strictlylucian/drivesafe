import * as T from 'three'
import {box} from './models.js'

function crossing(scene,road,{block}){
  const d=road.zebra,w=road.width
  const white=0xfdf9e7
  for(let i=-3;i<=3;i++)block(white,i*w/3.5,.012,d,w/7,.012,3.28)
  for(const s of [-1,1]){
    for(let line=0;line<8;line++){
      const angle=(line%2?1:-1)*.167
      for(const across of [-w+.38,0,w-.38]){
        block(white,across,.013,d+s*(3.76+line*2),.107,.012,2.05,angle*s)
      }
    }
    for(let i=0;i<5;i++)block(white,s*(.35+i*.65),.011,d+s*2.52,.43,.01,.21)
    for(let i=0;i<14;i++)block(white,-w+.26+i*.5,.011,d+s*1.92,.093,.01,.093)
    const x=road.x(d)+s*(w+.43),y=road.y(d)
    for(let i=0;i<7;i++)box(scene,i%2?0xf8f5ed:0x22262b,x,y+.26+i*.36,-d,.093,.36,.093)
    const globe=new T.Mesh(new T.SphereGeometry(.16,16,12),new T.MeshStandardMaterial({color:0xffad00}))
    globe.position.set(x,y+2.74,-d)
    scene.add(globe)
    road.animate.push(t=>globe.material.emissive.setHex(t%1<.5?0xff9900:0x472100))
  }
}

function riverBridge(road,{block}){
  for(const d of [74,road.events[0].d+88]){
    block(0x797773,22,5.91,d,84,1.32,9.4)
    for(let i=-12;i<62;i+=2){
      block(0x355452,i,7,d-4.6,.095,1.19,.09)
    }
    for(const h of [6.73,7.45])block(0x355452,24,h,d-4.6,76,.12,.14)
    for(const s of [-1,1])block(0x918e84,s*6.25,2.43,d,.97,6.42,9.32)
    for(const off of [20,38,54])block(0x928c84,off,1.44,d,1.6,8.63,9.32)
  }
}

export function streetDetails(scene,road,kit){
  road.animate=[]
  if(road.zebra!==null)crossing(scene,road,kit)
  if(road.layout==='quay')riverBridge(road,kit)
  if(road.layout==='school'){
    const d=road.events[0].d
    for(let i=0;i<14;i++){
      kit.block(0xf4c934,road.width-.42,.013,d-13+i*2,.122,.011,2.11,i%2?.31:-.31)
    }
  }
  if(road.country){
    for(const s of [-1,1])for(let d=4;d<road.max;d+=16){
      if(road.open(s,d,2)||!road.clear(d,10))continue
      kit.block(0xeeeeec,s*4.1,.39,d,.12,.95,.11)
      kit.block(0x222b33,s*4.1,.67,d,.125,.24,.125)
      kit.lamp(s<0?0xed391e:0xf6f2d3,s*4.1,.67,d-.069,.095,.11,.016)
    }
  }
}

export async function warningSign(scene,road){
  const number={pines:89,shops:82}[road.layout]
  if(!number||road.wet)return
  const d=road.events[0].d-(road.country?85:50)
  if(d<10||road.open(-1,d,1))return
  const tex=await new T.TextureLoader().loadAsync('signs/'+number+'.jpg')
  tex.colorSpace=T.SRGBColorSpace
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute([-.49,-.42,0,.49,-.42,0,0,.48,0],3))
  geo.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.5,1],2))
  const sign=new T.Mesh(geo,new T.MeshBasicMaterial({map:tex}))
  const x=road.x(d)-road.width-.64,y=road.y(d)
  sign.position.set(x,y+2.48,-d)
  sign.rotation.y=road.yaw(d)
  box(scene,0x727778,x,y+1.14,-d-.05,.072,2.3,.072)
  scene.add(sign)
}
