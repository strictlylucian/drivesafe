import {useState} from 'react'
import {loadProgress,markAnswers} from './attempt'
const storageKey='drivesafe-v1'
export function useProgress(){
  const [data,set]=useState(()=>{
    const json=localStorage.getItem(storageKey)
    return loadProgress(json)
  })
  function update(changes){
    const next={...data,...changes}
    localStorage.setItem(storageKey,JSON.stringify(next))
    set(next)
  }
  function toggle(key,id){
    const list=data[key]
    update({[key]:list.includes(id)?list.filter(i=>i!==id):[...list,id]})
  }
  function record(title,score,max,changes,pass){
    const run={title,score,max,date:Date.now(),pass}
    update({...changes,runs:[run,...data.runs]})
  }
  function practise(q,option){update(markAnswers(data,[q],{[q.id]:option}))}
  return {data,toggle,record,practise}
}
