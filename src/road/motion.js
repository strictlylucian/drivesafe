// World units are metres. Longitudinal distance increases in the direction
// of travel. Negative lateral offsets are the left half of the carriageway.
const response={
  walk:[4,0,2,3.8],cross:[4,0,2,4],run:[3,0,1,2.6],
  deer:[3,3,1,2.25],sheep:[3,2,1,2.4],
  bike:[4,3.1,Infinity,3.5],pull:[3,3,1,3.2],
  right:[3,1,1.5,3.6],van:[3,1,1.5,3.3],reverse:[4,0,2,4]
}
export function windowLength(kind){return response[kind][3]}

// Integrate a linear change of speed. The simulated driver first reacts,
// brakes, then waits for a clear path or follows the cyclist at their speed.
function lostDistance(speed,kind,time){
  const [braking,minSpeed,hold]=response[kind]
  const t=time-1.15
  if(t<=0)return 0
  const change=speed-minSpeed
  if(t<braking)return change*t*t/(2*braking)
  const start=t-braking-hold
  const base=change*(t-braking/2)
  if(start<=0)return base
  const ramp=change/2
  if(start<ramp)return base-start*start
  return change*(braking/2+hold+ramp/2)
}
export function distance(clip,t){
  return clip.speed*t-clip.events.reduce((sum,[at,kind])=>
    sum+lostDistance(clip.speed,kind,t-at),0)
}
export function position(clip,at){
  const kind=clip.events.find(([time])=>time===at)[1]
  const [braking,minSpeed]=response[kind]
  const gap=kind==='bike'?5:9
  return distance(clip,at)+clip.speed*1.15+(clip.speed+minSpeed)*braking/2+gap
}

function accelerate(t,limit,rate=1.8){
  if(t<=0)return 0
  const ramp=limit/rate
  return t<ramp?rate*t*t/2:limit*(t-ramp/2)
}
const clamp=x=>Math.min(1,Math.max(0,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))

function turnFromSide(right,t,speed){
  // A quarter circle joins the side road to the left lane tangentially.
  const sign=right?1:-1
  const radius=right?5.1:4
  const entry=right?6.55:6.25
  const straight=entry+sign*1.72-radius
  const path=accelerate(t,speed+1)
  const theta=clamp((path-straight)/(Math.PI/2*radius))*Math.PI/2
  const angle=sign*(Math.PI/2-theta)
  const offset=path<straight?sign*(entry-path):sign*radius*(1-Math.sin(theta))-1.72
  const travel=radius*(1-Math.cos(theta))+Math.max(0,path-straight-Math.PI/2*radius)
  return {offset,travel,angle,metres:path}
}
export function pose(kind,elapsed,speed){
  const t=Math.max(0,elapsed)
  if(kind==='van'||kind==='right')return turnFromSide(kind==='right',t,speed)
  if(kind==='reverse'){
    const path=5*smooth(t/4.4)
    const theta=path/3.55
    return {offset:-5.65+3.55*Math.sin(theta)+.43*smooth((t-5)/2),
      angle:Math.PI/2-theta-.163*smooth((t-5)/2),
      metres:-path+accelerate(t-5,speed+1),
      travel:3.55*(Math.cos(theta)-1)+accelerate(t-5,speed+1)}
  }
  if(kind==='pull'){
    const travel=accelerate(t,speed+1)
    const fraction=clamp(travel/9)
    return {offset:-3.86+2.14*smooth(fraction),travel,metres:travel+.3*fraction,
      angle:-Math.atan(2.14/9*6*fraction*(1-fraction))}
  }
  if(kind==='bike'){
    const shift=u=>smooth(u/2.5)
    const side=u=>-2.85+1.74*(shift(u)-shift(u-4.25))
    return {offset:side(t),travel:3.1*elapsed,angle:-Math.atan((side(t+.02)-side(t))/.062)}
  }
  const side=['cross','run','deer'].includes(kind)?1:-1
  const pace={deer:3.15,sheep:2.5,run:2.67,cross:1.58,walk:1.58}[kind]
  // Continue along the far pavement instead of disappearing at the kerb.
  if(['walk','run','cross'].includes(kind)&&t*pace>8.24){
    const arc=t*pace-8.24
    const theta=Math.min(Math.PI/2,arc/.76)
    return {offset:-side*(3.9+.76*Math.sin(theta)),angle:side*(Math.PI/2-theta),
      travel:.76*(1-Math.cos(theta))+Math.max(0,arc-.76*Math.PI/2)}
  }
  return {offset:side*(4.34-t*pace),angle:side*Math.PI/2,travel:0}
}
