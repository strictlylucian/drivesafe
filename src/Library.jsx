import React,{useState} from 'react'
import {Bookmark,Search} from 'lucide-react'
import {Page} from './common'
import {all,topics} from './data/bank'
import {Terms} from './Glossary'
import {reference} from './data/references'
import {References,Hint} from './Learning'

export default function Library({data,toggle}){
  const [topic,choose]=useState(''),[query,search]=useState(''),[filter,select]=useState('all')
  const list=all.filter(q=>{
    const status=data.answers[q.id]===undefined?'new':data.answers[q.id]?'correct':'incorrect'
    if(filter!=='all'&&filter!==status)return false
    if(topic&&q.topic!==topic)return false
    const term=query.toLowerCase().trim()
    const labels=q.referenceCodes.map(k=>reference(k).label.toLowerCase())
    if(/^(rule h?|annex )\d+$/.test(term))return labels.includes(term)
    return [q.q,q.topic,q.choices[0],q.reason,...labels].join(' ').toLowerCase().includes(term)
  })
  return <Page title="Question bank" back="theory" label="Theory test"
    intro="Search all 400 original practice questions. Open a question to check the answer or save a set for your next quiz.">
    <div className="actions">
      <label className="search"><Search size={19}/><input aria-label="Find a question" placeholder="Topic, word or rule" type="search" value={query} onChange={e=>search(e.target.value)}/></label>
      <select aria-label="Category" value={topic} onChange={e=>choose(e.target.value)}><option value="">All topics</option>
        {[...topics,'Video case study'].map(t=><option key={t}>{t}</option>)}
      </select>
      <select aria-label="Progress" value={filter} onChange={e=>select(e.target.value)}>
        <option value="all">All progress</option><option value="new">Unanswered</option>
        <option value="correct">Correct</option><option value="incorrect">Incorrect</option>
      </select>
    </div>
    <div className="between"><strong>{list.length} questions</strong><a href="#saved" className="link"><Bookmark size={18}/>Saved ({data.saved.length})</a></div>
    {list.length===0&&<p>Try a different search term or clear a filter.</p>}
    {list.map(q=><details key={q.id}><summary className="libraryItem">
      {q.image&&<img loading="lazy" src={q.image} alt="Road sign"/>}<span><small>{q.topic} · {reference(q.referenceCodes[0]).label}</small><Terms>{q.q}</Terms></span></summary>
      <Hint question={q}/>
      <details className="solution"><summary>Show answer</summary>
      <strong><Terms>{q.choices[0]}</Terms></strong><p><Terms>{q.reason}</Terms></p></details>
      <References question={q}/>
      <div className="actions"><button className="link" onClick={()=>toggle('saved',q.id)}><Bookmark size={18} fill={data.saved.includes(q.id)?'currentColor':'none'}/>
      {data.saved.includes(q.id)?'Remove from saved':'Save question'}</button>
      <a className="link" href={'#quiz/item-'+encodeURIComponent(q.id)}>{q.video?'Watch and practise':'Practise question'}</a></div>
    </details>)}
  </Page>
}
