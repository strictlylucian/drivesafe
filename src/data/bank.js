import {driver} from './driver.js'
import {road} from './road.js'
import {rules} from './rules.js'
import {extra} from './extra.js'
import labels from './signs.json' with {type:'json'}
import {writtenSupport,distanceSupport} from './references.js'
import {signGroup,signSupport} from './signNotes.js'

const content={...driver,...road,...rules}
export const topics=Object.keys(content)
export const signs=labels.map((label,i)=>({label,id:i+1,image:'signs/'+(i+1)+'.jpg',group:signGroup(i+1).key}))
const meanings=signs.filter(s=>s.id!==63 && (s.id<103||s.id>=117))
const pictureQuestions=meanings.map(({id,label,image,group})=>{
  const wrong=[...new Set(meanings.filter(s=>s.label!==label && Math.abs(s.id-id)<10 &&
    !(id===77 && s.id===78 || id===78 && s.id===77)).map(s=>s.label))]
  return {id:'s'+id,topic:'Road and traffic signs',image,group,...signSupport(id),q:'What does this traffic sign indicate?',
    choices:[label,...[0,1,2].map(k=>wrong[(id+k*3)%wrong.length])],
    reason:'The Highway Code identifies this sign as “'+label+'”. Compare the shape, colours and symbols with similar signs in the sign guide.'}
})
const distances=['thinking','braking','overall stopping'].flatMap((name,i)=>
  [[6,9,12,15,18,21],[6,14,24,38,55,75],[12,23,36,53,73,96]][i].map((v,j,values)=>({
    id:'d'+i+j,...distanceSupport(i),topic:'Safety margins',q:'At '+(20+10*j)+' mph, what is the typical '+name+' distance on a dry road?',
    choices:[v,...values.filter(n=>n!==v).sort((a,b)=>Math.abs(a-v)-Math.abs(b-v)).slice(0,3)].map(n=>n+' metres'),
    reason:'The Highway Code gives '+v+' metres as a guide. Actual distances depend on reaction, weather, tyres and brakes.'
  })))
function parse(topic,body){
  return body.trim().split('\n').map((line,i)=>{
    const [q,...choices]=line.split('|')
    const reason=choices.pop()
    return {q,choices,reason,topic,id:topic+'-'+i,...writtenSupport(topic,i)}
  })
}
const written=topics.flatMap(topic=>parse(topic,[content[topic],extra[topic]].filter(Boolean).join('\n').replace(/\n+/g,'\n')))
export const bank=[...written,...pictureQuestions,...distances]
export const caseStudy=parse('Video case study',`
Which side of the road does the pedestrian approach from in the clip?|The left pavement|The right pavement|The centre of the road|Behind your car|The pedestrian steps out from your left. Look well ahead along both pavements.
What should you do when the pedestrian starts crossing your lane?|Slow down and stop to let them cross|Steer right around them|Accelerate ahead of them|Flash your lights and continue|Leave enough space for the pedestrian to finish crossing.
Before moving off again, what should you check?|Mirrors, the road ahead and both sides|Only the speedometer|Only the pedestrian’s shoes|Only the rear window|Someone else may follow or a cyclist may have drawn alongside you.`).map(q=>({...q,video:true}))
export const all=[...bank,...caseStudy]
export function mock(shuffle,select=shuffle){
  const pool=select(written.concat(distances))
  const spread=topics.map(topic=>pool.find(q=>q.topic===topic))
  const rest=pool.filter(q=>!spread.includes(q))
  return [...shuffle([...spread,...rest.slice(0,28),...select(pictureQuestions).slice(0,5)]),...caseStudy]
}
