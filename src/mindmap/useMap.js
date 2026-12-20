import {useEffect,useRef,useState} from 'react'
import {load,save} from './storage.js'

export function useMap(mapId,board){
  const disk=useRef(null),sequence=useRef(0)
  const history=useRef({past:[],future:[]})
  const [graph,setGraph]=useState(null)
  const [name,setName]=useState('')
  const [status,setStatus]=useState('Loading…')
  const [error,setError]=useState('')
  const [example,setExample]=useState(false)
  const [counts,setCounts]=useState([0,0])
  useEffect(()=>{
    let active=true
    load(mapId).then(snapshot=>{
      if(!active)return
      disk.current=snapshot
      setName(snapshot.name)
      setGraph(snapshot.graph)
      setExample(!snapshot.revision)
      setStatus(snapshot.revision?'Saved locally':'Local example')
    }).catch(e=>{if(active)setError(e.message)})
    return ()=>{active=false}
  },[mapId])
  useEffect(()=>{
    history.current={past:[],future:[]}
    setCounts([0,0])
  },[board])

  function write(next){
    const id=++sequence.current
    setStatus('Saving…')
    setExample(false)
    setError('')
    save(disk.current,next).then(()=>{
      if(sequence.current===id)setStatus('Saved locally')
    }).catch(e=>{
      if(sequence.current!==id)return
      setStatus('Unsaved')
      setError(e.name==='QuotaExceededError'?'Browser storage is full. Export your map to keep this copy.':e.message)
    })
  }
  function change(next,action='edit'){
    const {past,future}=history.current
    if(action==='undo')future.push(graph)
    else{
      if(action==='edit')future.length=0
      past.push(graph)
      if(past.length>50)past.shift()
    }
    setCounts([past.length,future.length])
    setGraph(next)
    write(next)
  }
  function undo(){
    if(history.current.past.length)change(history.current.past.pop(),'undo')
  }
  function redo(){
    if(history.current.future.length)change(history.current.future.pop(),'redo')
  }
  return {mapId,name,setName,graph,status,error,example,counts,change,undo,redo,retry:()=>write(graph)}
}
