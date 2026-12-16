import React,{useState} from 'react'
import {ArrowRight} from 'lucide-react'
import {Page} from './common'
import {all} from './data/bank'
import {Terms} from './Glossary'
import {Explanation,Hint} from './Learning'

export default function Mistakes({data}){
  const [filter,select]=useState('')
  const missed=all.filter(q=>data.answers[q.id]===false)
  const topics=[...new Set(missed.map(q=>q.topic))]
  const visible=missed.filter(q=>!filter||q.topic===filter)
  return <Page title="My mistakes" back="theory" label="Theory test"
    intro="Try each question again before revealing the answer. A correct answer removes it from this list.">
    {!missed.length?<div className="panel"><h3>Nothing to revise yet</h3><p>Incorrect answers from practice and submitted mocks appear here.</p>
      <a href="#quiz/quick" className="btn">Start a quick quiz</a></div>:<>
      <div className="actions">
        <select aria-label="Mistake topic" value={filter} onChange={e=>select(e.target.value)}>
          <option value="">All topics</option>{topics.map(t=><option key={t}>{t}</option>)}
        </select>
        <a className="btn" href={'#quiz/missed'+(filter?'-'+encodeURIComponent(filter):'')}>Retry {visible.length} {visible.length===1?'question':'questions'} <ArrowRight size={18}/></a>
      </div>
      {visible.map(q=><article className="mistake" key={q.id}>
        <small>{q.topic}</small>
        <h3><Terms>{q.q}</Terms></h3>
        {q.image&&<img className="signReview" src={q.image} alt="Traffic sign to identify"/>}
        <div className="actions">
          <a className="link" href={'#quiz/retry-'+encodeURIComponent(q.id)}>Try again <ArrowRight size={16}/></a>
          <Hint question={q}/>
        </div>
        <details><summary>Review answer</summary><Explanation question={q} answer={data.lastChoices[q.id]}/></details>
      </article>)}
    </>}
  </Page>
}
