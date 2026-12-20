import React,{useMemo,useState} from 'react'
import {Plus,Search} from 'lucide-react'
import {Dialog} from './Dialogs'
import {icons} from './Elements'
import {availableBubbles,root} from './graph.js'
import './picker.css'

function choices(graph,board,mapName){
  const byId=new Map(graph.items.map(item=>[item.id,item]))
  const paths=new Map([[root,mapName]])
  function path(id){
    const missing=[]
    while(!paths.has(id)){
      const item=byId.get(id)
      missing.push(item)
      id=item.parent
    }
    let name=paths.get(id)
    for(const item of missing.reverse()){
      name+=' / '+item.label
      paths.set(item.id,name)
    }
    return name
  }
  return availableBubbles(graph,board).map(bubble=>({
    ...bubble,path:path(bubble.parent),name:bubble.label.toLowerCase()
  })).sort((a,b)=>a.name.localeCompare(b.name)||a.path.localeCompare(b.path))
}

export default function BubblePicker({graph,board,mapName,add,close}){
  const [query,type]=useState('')
  const options=useMemo(()=>choices(graph,board,mapName),[graph,board,mapName])
  const term=query.trim().toLowerCase()
  const results=options.filter(item=>item.name.includes(term))
    .sort((a,b)=>Number(b.name.startsWith(term))-Number(a.name.startsWith(term)))
  return <Dialog title="Add existing bubble" close={close}>
    <div className="bubbleSearch">
      <Search size={18}/>
      <input type="search" data-focus placeholder="Search bubbles" aria-label="Search bubbles"
        value={query} onChange={e=>type(e.target.value)}
        onKeyDown={e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing&&results.length)add(results[0].id)}}/>
    </div>
    <div className="bubbleResults">
      {results.map(item=>{
        const Icon=icons[item.symbol]
        return <button key={item.id} type="button" onClick={()=>add(item.id)} title={'Add '+item.label}>
          <span data-tone={item.tone}><Icon size={20}/></span>
          <span><strong>{item.label}</strong><small>{item.path}</small></span>
          <Plus size={18}/>
        </button>
      })}
      {!results.length&&<p role="status">{options.length?'No matching bubbles. Try another name.':
        'No other bubbles to add. Create a bubble on another canvas first.'}</p>}
    </div>
    <p className="pickerNote">Only bubbles from other canvases are shown. Each shortcut opens the original bubble.</p>
  </Dialog>
}
