import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {clips,video} from '../src/road/scenarios.js'
import {routeFor,conditions} from '../src/road/routes.js'
import {distance,pose,windowLength} from '../src/road/motion.js'

test('all 14 road profiles differ and include poor visibility and low light',()=>{
  const routes=clips.map(routeFor)
  assert.equal(new Set(routes.map(r=>r.layout+' '+r.weather)).size,14)
  for(const w of ['snow','fog','rain','night','dusk']){
    assert.ok(routes.some(r=>r.weather===w))
  }
  for(const r of routes){
    assert.ok(conditions[r.weather])
    for(let d=0;d<r.max;d+=2){
      assert.ok(Math.abs(r.pitch(d))<.05)
      assert.ok(Math.abs(r.yaw(d+2)-r.yaw(d))<.03)
    }
  }
})

test('the developing hazard stays inside the driver view throughout scoring',()=>{
  for(const clip of [...clips,video]){
    const road=routeFor(clip)
    clip.events.forEach(([at,kind],i)=>{
      const event=road.events[i]
      for(let t=0;t<=windowLength(kind);t+=.05){
        const d=distance(clip,at+t)
        const {offset,travel}=pose(kind,t,clip.speed)
        const z=event.d+travel
        const bearing=Math.atan2(road.x(z)+offset-road.x(d)+1.27,z-d)
        const view=Math.atan2(road.x(d+16)-road.x(d)-.07,16)
        const halfWidth=Math.atan(Math.tan(20*Math.PI/180)*16/9)
        assert.ok(Math.abs(bearing-view)<halfWidth,clip.name+' at '+t)
      }
    })
  }
})

test('side roads and parking bays correspond to the direction of travel',()=>{
  for(const clip of clips){
    const road=routeFor(clip)
    for(const {d,kind} of road.events){
      if(['right','van','reverse'].includes(kind)){
        const entrance=road.open(kind==='right'?1:-1,d)
        assert.equal(entrance.type,kind==='reverse'?'drive':'junction')
      }
      if(kind==='bike'||kind==='pull'){
        assert.equal(road.open(-1,kind==='bike'?d+7:d).type,'bay')
      }
      assert.ok(road.openings.filter(o=>o.type==='parking').every(o=>Math.abs(o.d-d)>30))
    }
  }
})

test('wheel travel reverses with the car, then increases smoothly as it drives off',()=>{
  let last=0
  for(let i=1;i<180;i++){
    const {metres}=pose('reverse',i/20,9)
    assert.ok(i<=100?metres<=last:metres>last)
    assert.ok(Math.abs(metres-last)<.5)
    last=metres
  }
})

test('shipped GLBs include the skeleton, idle and walking clips and steerable wheels',()=>{
  const read=name=>{
    const buffer=readFileSync('public/models/'+name+'.glb')
    return JSON.parse(buffer.toString('utf8',20,20+buffer.readUInt32LE(12)))
  }
  const person=read('walker')
  assert.ok(person.skins[0].joints.length>=50)
  for(const name of ['idle','walk']){
    assert.ok(person.animations.find(a=>a.name===name).channels.length>10)
  }
  for(const name of ['hatchback-sports','sedan','van','suv']){
    const model=read(name)
    assert.equal(model.nodes.filter(n=>/^wheel-(back|front)-/.test(n.name)).length,4)
  }
})
