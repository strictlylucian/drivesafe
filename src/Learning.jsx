import React from 'react'
import {Lightbulb,BookOpen,Check} from 'lucide-react'
import {Terms} from './Glossary'
import {reference} from './data/references'
import {External} from './common'

export function References({question}){
  return <div className="references">
    <span><BookOpen size={16}/>Highway Code</span>
    {question.referenceCodes.map(key=>{
      const {label,path}=reference(key)
      return <External key={key} path={path}>{label}</External>
    })}
  </div>
}
export function Hint({question}){
  return <details className="hint"><summary><Lightbulb size={17}/>Hint</summary>
    <p><Terms>{question.hint}</Terms></p>
  </details>
}
export function Explanation({question,answer}){
  const correct=answer===question.choices[0]
  return <>
    <div className={'feedback '+(correct?'good':'bad')}>
      <b>{answer===undefined?'Earlier mistake':answer===null?'Unanswered':correct?'Correct':'Incorrect'}</b>
      {answer&&!correct&&<p>Your answer · <Terms>{answer}</Terms></p>}
      {!correct&&<p>Correct answer · <strong><Terms>{question.choices[0]}</Terms></strong></p>}
      <p><Terms>{question.reason}</Terms></p>
    </div>
    <References question={question}/>
  </>
}

// A stretched sibling button keeps definitions independent from answer selection.
export function Choice({option,selected,locked,choose}){
  return <div className={'choice'+(selected?' chosen':'')}>
    <button className="pick" type="button" disabled={locked} aria-pressed={selected} aria-label={option} onClick={choose}>
      <span>{selected&&<Check size={15}/>}</span>
    </button>
    <div className="wording"><Terms>{option}</Terms></div>
  </div>
}
