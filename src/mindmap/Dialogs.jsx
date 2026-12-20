import React,{useEffect,useRef,useState} from 'react'
import {Check,Trash2,X} from 'lucide-react'
import {symbols,tones,branch} from './graph.js'
import {icons} from './Elements'

export function Dialog({title,close,children}){
  const ref=useRef(null)
  useEffect(()=>{
    const el=ref.current
    el.showModal()
    el.querySelector('[data-focus]')?.select()
    return ()=>el.close()
  },[])
  return <dialog className="mapDialog" ref={ref} aria-labelledby="mapTitle" onCancel={close}>
    <div className="between"><h2 id="mapTitle">{title}</h2>
      <button type="button" className="mapBtn" aria-label="Close" onClick={close}><X size={20}/></button>
    </div>
    {children}
  </dialog>
}

export function Confirm({title,description,action,close,accept}){
  return <Dialog title={title} close={close}>
    <p>{description}</p>
    <div className="mapActions">
      <button className="btn alt" onClick={close}>Cancel</button>
      <button className="btn danger" onClick={accept}>{action}</button>
    </div>
  </Dialog>
}

export function Editor({initial,close,submit,remove,graph,board}){
  const [item,set]=useState(initial)
  const [deleting,ask]=useState(false)
  const {id,kind,label,tone,symbol,image}=item
  const isLink=Boolean(item.source)
  const count=deleting&&!isLink?branch(graph,id).size-1:0
  if(deleting)return <Confirm title={'Delete '+(isLink?'link':kind)+'?'}
    description={isLink?'Both items will stay on this canvas.':
      count?'This removes the bubble, the '+count+(count===1?' item':' items')+' inside it and all related links.':
        'This item and its links will be removed from the canvas.'}
    action="Delete" close={()=>ask(false)} accept={()=>remove(item)}/>
  const noun=isLink?'link':kind
  const change=e=>set({...item,label:e.target.value})
  const field=isLink?'Link label (optional)':kind==='image'?'Image caption':kind==='text'?'Text':'Bubble name'
  return <Dialog title={(id?'Edit ':'Add ')+noun} close={close}>
    <form onSubmit={e=>{e.preventDefault();submit({...item,label:label.trim()})}}>
      {image&&<img className="mapPreview" src={image} alt={initial.label}/>}
      <label>{field}
        {kind==='text'?<textarea data-focus value={label} onChange={change} rows={5} required/>:
          <input data-focus value={label} onChange={change} required={!isLink} autoComplete="off"/>}
      </label>
      {kind==='bubble'&&<>
        <fieldset><legend>Colour</legend><div className="mapSwatches">
          {tones.map(t=><button key={t} type="button" data-tone={t} aria-label={t}
            aria-pressed={tone===t} onClick={()=>set({...item,tone:t})}>{tone===t&&<Check size={18}/>}</button>)}
        </div></fieldset>
        <fieldset><legend>Icon</legend><div className="mapSymbols">
          {symbols.map(name=>{
            const Icon=icons[name]
            return <button key={name} type="button" className="mapBtn" aria-label={name} title={name}
              aria-pressed={symbol===name} onClick={()=>set({...item,symbol:name})}><Icon size={19}/></button>
          })}
        </div></fieldset>
      </>}
      <div className="mapActions">
        {id&&id!==board&&<button type="button" className="mapBtn deleteItem" onClick={()=>ask(true)}>
          <Trash2 size={17}/>Delete</button>}
        <button className="btn" disabled={!isLink&&!label.trim()}>{id?'Save':'Add '+noun}</button>
      </div>
    </form>
  </Dialog>
}

export function Help({close}){
  return <Dialog title="Using your mind map" close={close}>
    <p>Click a bubble to open its own canvas. It stays in the centre there. Use the back arrow or the path above to return.</p>
    <p>Drag items to move them. Drag the background to pan. Pinch or scroll to zoom. Fit view brings everything back.</p>
    <p>Choose Link and tap two items in order, or drag between their dots. Click a line to label or delete it. Links never change what’s inside a bubble.</p>
    <p>Use the three dots to edit or delete an item. You can paste an image or drop one on the canvas.</p>
    <p>This map is saved only in this browser. Export a copy before clearing site data or switching browsers. Import it on the other device to continue.</p>
  </Dialog>
}
