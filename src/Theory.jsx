import React,{useEffect,useState,lazy,Suspense} from 'react'
import {AlarmClock,ArrowRight,BookOpen,Bookmark,Check,Flag,Play,Signpost,Shuffle,RotateCcw} from 'lucide-react'
import {Page,Bar,Row,External,shuffle} from './common'
import {all,bank,mock,topics} from './data/bank'
import {useExamGuard,Clock} from './timing'
import {multipleChoiceMark} from './assessment'
const Video=lazy(()=>import('./road/Video'))

export function Theory({mode,data}){
  if(mode==='mock')return <Page title="Full mock test" back="theory" label="Theory test" art={0}
    intro="Take both parts of the GB car theory test in one sitting.">
    <div className="panel">
      <h2>1. Multiple choice</h2><p>Answer 50 questions in 57 minutes. Three refer to one short driving scene that you can replay. Flag questions and change your answers before submitting. Aim for at least 43 out of 50.</p>
      <h2>2. Hazard perception</h2><p>After a break of up to 3 minutes, watch 14 scenes once each. Spot 15 developing hazards. You need 44 out of 75 and a pass in multiple choice to pass overall.</p>
      <p>These are original questions and animated practice scenes. Timing windows and repeated-click scoring are estimates. Stay on this page until you finish.</p>
      <a className="btn" href="#quiz/mock">Begin timed test <ArrowRight size={18}/></a>
    </div></Page>
  return <Page title="Theory test" intro={all.length+" original questions across 14 topics, including a three-question video case study."} art={0}>
    <div className="panel compact">
      <Row icon={AlarmClock} title="Full mock test" sub="50 questions · 57 minutes · 14 hazard clips" href="#theory/mock"/>
      <Row icon={Shuffle} title="Quick quiz" sub="10 mixed questions with immediate feedback" href="#quiz/quick"/>
      <Row icon={BookOpen} title="Question bank" sub="Search every question, answer and explanation" href="#library"/>
      <Row icon={Play} title="Video case study" sub="Watch a driving scene and answer 3 questions" href="#quiz/video"/>
      <Row icon={Signpost} title="Road signs" sub="Search the sign guide or take a visual quiz" href="#signs"/>
      <Row icon={Bookmark} title="Saved questions" sub={data.saved.length+' saved'} href="#saved"/>
      {Object.values(data.answers).includes(false)&&<Row icon={RotateCcw} title="Try missed questions again" href="#quiz/missed"/>}
    </div>
    <h2 className="section">Practise by topic</h2>
    <p>Practise 10 at a time. Unanswered and missed questions come first.</p>
    <div className="topics">{topics.map((t,i)=>{
      const set=bank.filter(q=>q.topic===t)
      return <Row key={t} title={t} href={'#quiz/'+i} sub={set.filter(q=>data.answers[q.id]).length+' of '+set.length+' correct'}/>
    })}</div>
    <h2 className="section">Official resources</h2>
    <div className="resources"><External path="take-practice-theory-test">Free practice tests and hazard clips</External><External path="theory-test/revision-and-practice">DVSA books and apps</External>
    <External path="theory-test/what-to-take">What to take</External><External path="book-theory-test">Book theory · £23</External></div>
  </Page>
}

function session(mode,data){
  const mix=()=>shuffle(bank.filter(q=>!q.image)).slice(0,8).concat(shuffle(bank.filter(q=>q.image)).slice(0,2))
  const [title,list]=({
    mock:['Full mock test',()=>mock(shuffle)],quick:['Quick quiz',mix],
    signs:['Road signs',()=>shuffle(bank.filter(q=>q.image)).slice(0,15)],
    video:['Video case study',()=>all.filter(q=>q.video)],
    saved:['Saved questions',()=>all.filter(q=>data.saved.includes(q.id))],
    missed:['Missed questions',()=>all.filter(q=>data.answers[q.id]===false)]
  })[mode]??[topics[+mode],()=>shuffle(bank.filter(q=>q.topic===topics[+mode]))
    .sort((a,b)=>Number(data.answers[a.id]===true)-Number(data.answers[b.id]===true)).slice(0,10)]
  const questions=list()
  return {title,questions:(mode==='mock'||mode==='video'?questions:shuffle(questions)).map(q=>({...q,options:shuffle(q.choices)}))}
}
function Explanation({question:q,answer}){
  const correct=answer===q.choices[0]
  return <div className={'feedback '+(correct?'good':'bad')}>
    <b>{answer===undefined?'Unanswered':correct?'Correct':'Incorrect'}</b>
    {!correct&&<p>Answer · {q.choices[0]}</p>}<p>{q.reason}</p>
  </div>
}

export function Quiz({mode,data,toggle,record}){
  const [{title,questions}]=useState(()=>session(mode,data))
  const [index,move]=useState(0),[answers,answer]=useState({}),[flags,flag]=useState([])
  const [screen,show]=useState('test'),[score,result]=useState(null)
  const timed=mode==='mock', total=questions.length
  const q=questions[index], count=Object.keys(answers).length
  const running=score===null
  useExamGuard(running && total>0)
  useEffect(()=>{window.scrollTo(0,0)},[screen,index])
  if(!total)return <Page title="No matching questions" back="theory" label="Theory test"/>
  const saved=data.saved.includes(q.id)
  function finish(){
    if(!running)return
    const marked=Object.fromEntries(questions.map(item=>[item.id,answers[item.id]===item.choices[0]]))
    const number=Object.values(marked).filter(Boolean).length
    record(timed?'Mock · Multiple choice':title,number,total,{answers:{...data.answers,...marked}},timed?number>=multipleChoiceMark:undefined)
    result(number);show('results')
  }
  function go(i){move(i);show('test')}
  if(!running&&timed)return <div className="exam panel"><h1>Time for a break</h1>
    <p>Your answers are in. Hazard perception starts in <Clock seconds={180} onEnd={()=>location.hash='hazard/mock-'+score}/>. You’ll see both scores after the final clip.</p>
    <p>Click the scene as soon as something would make you slow down or change course. One clip has two hazards. Avoid continuous or patterned clicks. Each clip plays once.</p>
    <a className="btn" href={'#hazard/mock-'+score}>Start hazard perception</a></div>
  if(!running)return <div className="exam">
    <h1>{score} / {total} correct</h1><p>{title} complete. Review your answers below.</p>
    <div className="actions"><a className="btn" href="#theory">Back to theory</a>
    {score<total&&mode!=='missed'&&<a className="btn alt" href="#quiz/missed">Practise mistakes</a>}</div>
    {questions.map(item=><details key={item.id}><summary>{answers[item.id]===item.choices[0]?'✓':'×'} {item.q}</summary>
    {item.image&&<img width="95" src={item.image} alt="Traffic sign"/>}<p>Your answer · {answers[item.id]}</p><Explanation question={item} answer={answers[item.id]}/></details>)}
  </div>
  const locked=!timed&&answers[q.id]!==undefined
  return <div className="exam">
    <div className="between"><b>{title}</b>{timed&&<Clock seconds={3420} onEnd={finish}/>}
    <button className="link" onClick={()=>{if(confirm('Leave without saving this attempt?'))location.hash='theory'}}>Exit</button></div>
    <Bar value={count} max={total}/>
    {screen==='review'?<>
      <h2>Review questions</h2><p>{count} answered · {total-count} unanswered · {flags.length} flagged</p>
      <div className="numbers">{questions.map((it,i)=><button key={i} onClick={()=>go(i)} className={answers[it.id]?'selected':''}>{i+1}{flags.includes(i)&&<Flag size={13} fill="currentColor"/>}</button>)}</div>
      <div className="actions"><button className="btn alt" onClick={()=>go(index)}>Return</button>
      {count<total?<button className="btn" onClick={()=>go(questions.findIndex(it=>!answers[it.id]))}>Next unanswered</button>:
        <button className="btn" onClick={finish}>Submit answers</button>}</div>
    </>:<>
      <div className="between"><span>Question {index+1} of {total}</span><div className="actions">
      {timed&&<button className="link" aria-pressed={flags.includes(index)} onClick={()=>flag(flags.includes(index)?flags.filter(f=>f!==index):[...flags,index])}><Flag size={17}/>Flag</button>}
      <button className="link" aria-pressed={saved} onClick={()=>toggle('saved',q.id)}><Bookmark size={17}/>{saved?'Saved':'Save'}</button></div></div>
      {q.video&&<Suspense fallback={<p>Loading clip…</p>}><Video/></Suspense>}
      <h2>{q.q}</h2>{q.image&&<img className="questionImage" src={q.image} alt="Traffic sign to identify"/>}
      <div className="answers">{q.options.map(option=><button key={option} disabled={locked} className={answers[q.id]===option?'selected':''}
        aria-pressed={answers[q.id]===option} onClick={()=>answer({...answers,[q.id]:option})}><span>{answers[q.id]===option&&<Check size={15}/>}</span>{option}</button>)}</div>
      {locked&&<Explanation question={q} answer={answers[q.id]}/>}
      <div className="between bottom"><button className="btn alt" disabled={!index} onClick={()=>go(index-1)}>Previous</button>
      {timed&&<button className="link" onClick={()=>show('review')}>Review</button>}
      {index+1<total?<button className="btn" disabled={!timed&&!locked} onClick={()=>go(index+1)}>Next</button>:
      <button className="btn" disabled={!timed&&!locked} onClick={()=>timed?show('review'):finish()}>{timed?'Review all':'Finish'}</button>}</div>
    </>}
  </div>
}
