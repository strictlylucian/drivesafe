import React,{useState} from 'react'
import {Search,ArrowRight} from 'lucide-react'
import {groups} from './data/signNotes'
import {signs} from './data/bank'
import {Page,External} from './common'
import {Terms} from './Glossary'

export default function Signs(){
  const [term,search]=useState('')
  const [filter,select]=useState('all')
  const results=signs.filter(s=>(filter==='all'||s.group===filter)&&s.label.toLowerCase().includes(term.toLowerCase().trim()))
  return <Page title="Road signs" intro="Explore the five Highway Code categories or practise identifying signs." back="theory" label="Theory test">
    <div className="between signControls">
      <label className="search"><Search size={19}/><input type="search" placeholder="Search signs" aria-label="Search signs" value={term} onChange={e=>search(e.target.value)}/></label>
      <a className="btn" href={filter==='all'?'#quiz/signs':'#quiz/signs-'+filter}>{filter==='all'?'Mixed sign quiz':'Quiz this category'} <ArrowRight size={17}/></a>
    </div>
    <div className="filters" role="group" aria-label="Sign category">
      {[{key:'all',name:'All signs'},...groups].map(g=><button key={g.key} aria-pressed={filter===g.key} onClick={()=>select(g.key)}>{g.name}</button>)}
    </div>
    <p role="status">{results.length?results.length+' matching signs':'No matching signs. Try a different category or search.'}</p>
    {groups.map(g=>{
      const items=results.filter(s=>s.group===g.key)
      if(!items.length)return null
      return <section key={g.key}><div className="between section">
        <h2>{g.name}</h2><External path={'guidance/the-highway-code/traffic-signs#'+g.anchor}>Highway Code</External>
      </div>
      <div className="signs">{items.map(s=><figure key={s.id}><img loading="lazy" alt="" src={s.image}/><figcaption><Terms>{s.label}</Terms></figcaption></figure>)}</div>
      </section>
    })}
  </Page>
}
