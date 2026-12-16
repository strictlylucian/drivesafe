import {position} from './motion.js'

// Layout, conditions, half-width, two bend amplitudes and wavelengths, relief.
const routes=[
  ['shops','bright',3.55, 5,272, 1.4,146, .38],
  ['pines','snow',3.35, 14,351, 2,180, 1.55],
  ['gardens','cloud',3.52, -5,186, 2,312, .5],
  ['market','sunset',3.65, -8,266, 1,125, .25],
  ['school','bright',3.45, 3,235, -1,134, .25],
  ['forest','mist',3.55, 10,355, 4,222, 1.15],
  ['shops','rain',3.62, 1,249, 0,120, 0],
  ['centre','night',3.65, -3,280, 1,125, .24],
  ['pasture','sun',3.25, -12,313, 4,225, 1.8],
  ['estate','shower',3.42, 6,202, -1.6,142, .6],
  ['quay','sunset',3.6, 12,440, 0,120, 0],
  ['stone','cloud',3.3, -10,313, 1,165, .95],
  ['fields','fog',3.55, 9,360, -2,210, 1.2],
  ['station','dusk',3.6, 4,206, -2,334, .12]
]
export const conditions={
  bright:'Clear morning',snow:'Light snow',cloud:'Overcast',sunset:'Low sun',
  mist:'Woodland mist',rain:'Rain',night:'Night',sun:'Sunshine',shower:'Showers',
  fog:'Fog',dusk:'Dusk'
}
export function routeFor(clip){
  const {id,speed,duration}=clip
  const [layout,weather,width,a,wave,b,ripple,rise]=routes[id]
  const phase=id*1.35
  const x=d=>a*Math.sin(d*2*Math.PI/wave+phase)+b*Math.sin(d*2*Math.PI/ripple)
  const y=d=>rise*Math.sin(d*.022+phase)
  const yaw=d=>-Math.atan((x(d+1)-x(d-1))/2)
  const pitch=d=>Math.atan((y(d+1)-y(d-1))/2)
  const wet=['rain','shower'].includes(weather)
  const dark=weather==='night'||weather==='dusk'
  const snow=weather==='snow'
  const lit=dark||wet||snow||weather==='fog'||weather==='mist'
  const country=clip.setting==='country'
  const events=clip.events.map(([at,kind])=>({d:position(clip,at),kind}))
  const clear=(d,radius)=>events.every(e=>Math.abs(e.d-d)>radius)
  const max=speed*duration+165
  const openings=[]
  const zebra=id===0?events[0].d:null
  for(const {d,kind} of events){
    if(['van','right','reverse'].includes(kind)){
      openings.push({side:kind==='right'?1:-1,d,half:kind==='reverse'?2.6:4,type:kind==='reverse'?'drive':'junction'})
    }
    if(['bike','pull'].includes(kind)){
      openings.push({side:-1,d:d+(kind==='bike'?7:0),half:5.6,type:'bay'})
    }
  }
  if(!country)for(let i=0,d=32+id*3;d<max;i++,d+=64+id%4*12){
    const side=(i+id)%2?1:-1
    if(!clear(d,31)||(side===1&&layout==='quay'))continue
    openings.push({side,d,half:4,type:'junction'})
  }
  const open=(side,d,r=0)=>openings.find(o=>o.side===side&&Math.abs(o.d-d)<=o.half+r)
  if(!country)for(let d=24;d<max;d+=49){
    const side=d%2?1:-1
    if(!clear(d,34)||open(side,d,14)||(side===1&&layout==='quay'))continue
    openings.push({side,d,half:5,type:'parking'})
  }
  return {x,y,yaw,pitch,layout,weather,width,wet,dark,snow,lit,country,events,clear,max,openings,open,zebra}
}
