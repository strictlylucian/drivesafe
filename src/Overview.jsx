import React,{useState} from "react"
import {ArrowRight,Bookmark,BookOpen,CalendarDays,IdCard,Signpost,Search,ArrowUpRight} from 'lucide-react'
import {Art,Page,Bar,Row,External} from './common'
import {all,signs} from './data/bank'
import {checks} from './Practical'

function areas(data){
  return [
    ['Theory test','theory','Revise all 14 topics or take a timed mock test.',Object.keys(data.answers).length,all.length,'questions'],
    ['Hazard perception','hazard','Spot developing hazards in 14 driving simulations.',Object.keys(data.clips).length,14,'clips'],
    ['Practical test','practical','Rehearse safety checks and plan for test day.',data.checks.length,checks.length,'checks']
  ]
}
function Cards({data}){
  return <div className="cards">{areas(data).map(([title,path,desc,value,max,unit],i)=>
    <a key={path} className="card" href={'#'+path}>
      <div className="cardArt"><Art id={i}/><span className="circle"><ArrowRight size={21}/></span></div>
      <h3>{title}</h3><p>{desc}</p>
      <div className="meter"><small>{value} of {max} {unit}</small><Bar value={value} max={max}/></div>
    </a>)}</div>
}
export function Home({data}){
  return <>
    <section className="hero">
      <div><h1>Ready to practise?</h1>
      <p>Get ready for your driving test with<br className="wide"/> DVSA-style questions and mock tests.</p>
      <a className="btn" href="#theory/mock">Start mock test <ArrowRight size={20}/></a></div>
    </section>
    <div className="between section"><h2>Practice areas</h2><a href="#saved" className="link"><Bookmark size={18}/>Saved questions{data.saved.length>0&&' ('+data.saved.length+')'}</a></div>
    <Cards data={data}/>
    <h2 className="section">Quick links</h2>
    <div className="shortcuts">{[[Signpost,'Road signs','#signs'],[BookOpen,'The Highway Code','guidance/the-highway-code'],[IdCard,'Provisional licence','apply-first-provisional-driving-licence'],[CalendarDays,'Book a test','#practical/book']].map(([Icon,title,url])=>
      url.startsWith('#')?<a key={url} href={url}><Icon/>{title}<ArrowRight/></a>:<External key={url} path={url}><Icon/>{title}</External>)}</div>
  </>
}
export function History({data}){
  const missed=all.filter(q=>data.answers[q.id]===false)
  return <Page title="My progress" intro="Your results and checklist are saved in this browser.">
    <Cards data={data}/>
    {!!missed.length&&<Row title="Revisit incorrect answers" href="#quiz/missed" sub={missed.length+' to practise'}/>}
    <h2 className="section">Test history</h2>
    {!data.runs.length&&<p>Finish a quiz or hazard session to see your first result here.</p>}
    {data.runs.map(r=><div key={r.date} className="row"><span>{r.title}<small>{new Date(r.date).toLocaleString('en-GB')}</small></span>{r.pass!==undefined&&(r.pass?'Pass':'Below pass mark')} <b>{r.score} / {r.max}</b></div>)}
  </Page>
}
export function Saved({data,toggle}){
  const list=all.filter(q=>data.saved.includes(q.id))
  return <Page title="Saved questions" intro="Use the bookmark during a quiz to keep a question here.">
    {list.length?<><a href="#quiz/saved" className="btn">Practise saved questions</a>
    {list.map(q=><button className="row" key={q.id} onClick={()=>toggle('saved',q.id)}>
      {q.image&&<img width="50" alt="" src={q.image}/>}<span>{q.q}<small>{q.topic} · Remove from saved</small></span><Bookmark fill="currentColor"/></button>)}</>:<a className="btn" href="#theory">Explore theory practice</a>}
  </Page>
}
export function Signs(){
  const [term,search]=useState("")
  const results=signs.filter(s=>s.label.toLowerCase().includes(term.toLowerCase().trim()))
  return <Page title="Road signs" intro="Explore the Highway Code signs or test your knowledge." back="theory" label="Theory test">
    <div className="actions"><label className="search"><Search size={20}/><input placeholder="Search signs" aria-label="Search signs" value={term} onChange={e=>search(e.target.value)}/></label>
    <a className="btn" href="#quiz/signs">Road signs quiz</a></div>
    <p>{results.length} signs · <External path="guidance/the-highway-code/traffic-signs">The Highway Code</External></p>
    <div className="signs">{results.map(s=><figure key={s.id}><img loading="lazy" alt="" src={s.image}/><figcaption>{s.label}</figcaption></figure>)}</div>
  </Page>
}
