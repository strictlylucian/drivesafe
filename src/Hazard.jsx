import React,{useState,useEffect,useRef} from 'react'
import {Play,Flag,ArrowRight,X} from 'lucide-react'
import {clips,scoreClip} from './road/scenarios'
import {conditions,routeFor} from './road/routes'
import {windowLength} from './road/motion'
import Video from './road/Video'
import {Row,Page,External,shuffle} from './common'
import {useExamGuard} from './timing'
import {passesHazards} from './assessment'
import {Terms} from './Glossary'
import media from './road/clips.json'

const sizes=clips.map(clip=>media['drive-'+clip.id].bytes)
const megabytes=bytes=>Math.ceil(bytes/1e6)
const fullSize=megabytes(sizes.reduce((total,n)=>total+n,media.tutorial.bytes))

function Review({scores,theory,full}){
  const [selected,select]=useState(0)
  const total=scores.reduce((sum,c)=>sum+c.score,0)
  const result=scores[selected],clip=clips[result.id]
  const pass=passesHazards(total,theory)
  return <Page title={full?pass?'Practice pass':'Below pass mark':'Clip complete'} back="hazard" label="Hazard perception">
    <h2>{theory!==undefined&&'Multiple choice '+theory+'/50 · '}Hazards {total}/{full?75:clip.events.length*5}</h2>
    {full&&<p>Hazard pass mark 44/75{theory!==undefined?' · Multiple choice pass mark 43/50':''}</p>}
    {theory!==undefined&&theory<50&&<a href="#mistakes" className="btn alt">Review my mistakes</a>}
    <h2 className="section">Review your timing</h2>
    {full&&<div className="tabs">{scores.map((s,i)=><button className={'btn '+(selected===i?'':'alt')} key={i} onClick={()=>select(i)}>{i+1}</button>)}</div>}
    <h3>{clip.name}</h3>
    {result.blocked&&<p className="feedback bad">No points for this clip. Clicks were continuous or formed a repeated pattern.</p>}
    {clip.events.map(([start,kind,reason],i)=><p key={i}><b>{result.points[i]}/5 · {start}–{start+windowLength(kind)}s</b> {reason}</p>)}
    <p>Your clicks · {result.taps.length?result.taps.map(t=>t.toFixed(1)+'s').join(', '):'None'}</p>
    <Video key={result.id} clip={clip} review={result}/>
    <a href="#hazard" className="btn">Back to hazard perception</a>
  </Page>
}
function ExitPrompt({destination,cancel}){
  const dialog=useRef(null)
  useEffect(()=>{
    const el=dialog.current
    el.showModal()
    return ()=>el.close()
  },[])
  return <dialog className="exitPrompt" ref={dialog} aria-labelledby="exitTitle" onCancel={cancel}>
    <h2 id="exitTitle">Leave the hazard test?</h2>
    <p>The test keeps running. If you leave now, your scores for this hazard test won’t be saved.</p>
    <div className="actions">
      <button className="btn" onClick={cancel}>Keep going</button>
      <a className="btn alt" href={destination}>Leave test</a>
    </div>
  </dialog>
}

function Attempt({mode,record,data}){
  const full=mode==='full'||mode.startsWith('mock-')
  const theory=mode.startsWith('mock-')?+mode.slice(5):undefined
  const [order]=useState(()=>full?shuffle(clips):[clips[+mode]])
  const [scores,save]=useState([])
  const index=scores.length,clip=order[index]
  const [ready,start]=useState(false)
  const [demo,tutorial]=useState(full)
  const [destination,requestExit]=useState(null)
  useExamGuard(full&&!demo&&Boolean(clip),requestExit)
  useEffect(()=>{
    window.scrollTo(0,0)
    if(demo||!clip)return
    const id=setTimeout(()=>start(true),index?2500:1200)
    return ()=>clearTimeout(id)
  },[index,demo,clip])
  function finish(taps){
    const results=scores.concat(scoreClip(clip,taps))
    if(results.length===order.length){
      const score=results.reduce((sum,r)=>sum+r.score,0)
      const latest=Object.fromEntries(results.map(r=>[r.id,r.score]))
      record(full?'Hazard perception':clip.name,score,full?75:clip.events.length*5,
        {clips:{...data.clips,...latest}},full?passesHazards(score):undefined)
    }
    start(false);save(results)
  }
  if(!clip)return <Review scores={scores} theory={theory} full={full}/>
  if(demo)return <div className="page attempt tutorial">
    <div className="between clipBar"><h2>How to spot a hazard</h2>
    <button className="btn" onClick={()=>tutorial(false)}>Begin 14 clips</button>
    <a className="link exitClip" href="#hazard"><X size={18}/>Exit</a></div>
    <p>Watch when the score appears as the person starts crossing. In the test, click at that moment. Red flags record your clicks and points stay hidden until the end.</p>
    <Video demo/>
    <p>Each hazard is worth up to 5 points. One clip has two hazards. Continuous or patterned clicking may score zero.</p>
  </div>
  return <div className="page attempt">
    <div className="between clipBar"><h2>Clip {index+1} of {order.length}</h2>
    <button className="link exitClip" onClick={()=>{if(full)requestExit('#hazard');else location.hash='hazard'}}><X size={18}/>Exit</button></div>
    <p className="instructions">Click the scene when a hazard starts to develop. Each click adds a red flag.</p>
    {ready?<Video key={index} clip={clip} finish={finish}/>:<div className="panel section"><h3>Get ready for clip {index+1}…</h3></div>}
    {destination&&<ExitPrompt destination={destination} cancel={()=>requestExit(null)}/>}
  </div>
}
export default function Hazard({mode,...props}){
  if(mode)return <Attempt mode={mode} {...props}/>
  return <Page title="Hazard perception" intro="Practise spotting the moment a situation demands a change in speed or direction." art={1}>
    <div className="official"><h3><Terms>Official DVSA practice</Terms></h3><p>Try three free scored clips on Safe Driving for Life. Results stay on their site.</p>
    <div className="actions"><External path="https://www.safedrivingforlife.info/free-practice-tests/hazard-perception-test/">Start official practice</External>
    <External path="https://www.youtube.com/watch?v=SdQRkmdhwJs">Watch the DVSA guide</External></div></div>
    <div className="panel"><h2>DriveSafe mock · 14 clips, 15 hazards</h2>
    <p>Click or tap anywhere in the scene as a hazard develops. A parked car is a possibility. When it signals and starts to pull out, it’s time to click.</p>
    <p>Each hazard earns up to 5 points. One clip contains two hazards. You need 44 out of 75. Each clip plays once. Wrong clicks don’t cost points, but continuous or patterned clicking can score zero for the clip.</p>
    <p>These pre-rendered simulations follow the <External path="theory-test/hazard-perception-test">published test format</External>. The scoring windows and repeated-click checks are estimates.</p>
    <p>Videos load one at a time. Allow about {megabytes(Math.min(...sizes))}–{megabytes(Math.max(...sizes))} MB for a single clip or {fullSize} MB for the full mock including the tutorial.</p>
    <a className="btn" href="#hazard/full">Start hazard test <ArrowRight size={19}/></a></div>
    <h2>Practise a single clip</h2>
    <div className="clipGrid">{clips.map(c=><Row key={c.id} icon={Play} title={c.name} href={'#hazard/'+c.id}
      sub={conditions[routeFor(c).weather]+' · '+c.duration+' seconds'+(c.id in props.data.clips?' · Last score '+props.data.clips[c.id]+'/'+c.events.length*5:'')}/>)}</div>
  </Page>
}
