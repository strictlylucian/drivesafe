import {windowLength} from './motion.js'
export const clips=[
 ['Village high street','village',9,[[23,'walk','A pedestrian steps off the left pavement.']]],
 ['Country lane','country',8.5,[[31,'deer','A deer runs out from the right verge.']]],
 ['Residential road','suburb',10,[[17,'pull','The parked hatchback signals and begins to pull out.']]],
 ['Market town','village',9,[[33,'right','A car rolls out of the side road on the right.']]],
 ['School road','suburb',8,[[16,'run','A runner moves into the road from the right.'],[37,'pull','A parked car indicates and starts to move.']]],
 ['Woodland road','country',12,[[26,'bike','The cyclist moves out to pass an obstruction.']]],
 ['Shopping street','town',9,[[13,'van','A van emerges from the left into your lane.']]],
 ['Town centre','town',8,[[30,'cross','A pedestrian starts crossing from the opposite side.']]],
 ['Farm road','country',12,[[19,'sheep','A sheep strays into the road from the left.']]],
 ['Housing estate','suburb',9,[[27,'reverse','A parked car starts reversing out of a driveway.']]],
 ['Riverside road','town',10,[[35,'bike','The rider moves out from the edge of the road.']]],
 ['Village approach','village',9,[[21,'van','A van moves out of a side road.']]],
 ['Open countryside','country',10,[[32,'right','A car emerges across the carriageway.']]],
 ['Station approach','town',9,[[25,'run','A runner starts crossing from your right.']]]
].map(([name,setting,speed,events],id)=>({id,name,setting,speed,events,duration:48+id%4*3}))
export const video={...clips[0],duration:16,events:[[5,'walk','Watch the pedestrian on the left.']]}

export function pointsAt(start,kind,time){
  const length=windowLength(kind)
  if(time<start||time>=start+length)return 0
  return Math.max(1,5-Math.floor(5*(time-start)/length+1e-8))
}

export function scoreClip(clip,taps){
  const intervals=taps.slice(1).map((t,i)=>t-taps[i])
  const pattern=intervals.some((_,i)=>i>=4&&
    intervals.slice(i-4,i+1).every(d=>Math.abs(d-intervals[i])<.13))
  const continuous=taps.some((t,i)=>i>=6&&t-taps[i-6]<1.65)
  const blocked=pattern||continuous
  const points=clip.events.map(([start,kind])=>{
    if(blocked)return 0
    return taps.reduce((best,t)=>Math.max(best,pointsAt(start,kind,t)),0)
  })
  return {id:clip.id,blocked,points,taps,score:points.reduce((a,b)=>a+b,0)}
}
