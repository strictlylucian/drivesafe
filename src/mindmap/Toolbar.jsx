import React,{useEffect,useRef,useState} from 'react'
import {ArrowLeft,ChevronRight,Check,Undo2,Redo2,Ellipsis,Download,Upload,HelpCircle,
  CirclePlus,Type,ImagePlus,Link2,Minus,Plus,Scan,FolderOpen,Copy,FilePlus,X,Search} from 'lucide-react'
import {root,trail} from './graph.js'
import {mapLink} from './maps.js'
import {acceptImages,downloadMap} from './files.js'

function IconButton({icon:Icon,title,...props}){
  return <button type="button" className="mapBtn" aria-label={title} title={title} {...props}>
    <Icon size={18}/>
  </button>
}

function More({graph,name,help,restore,clear,duplicate}){
  const [open,set]=useState(false)
  const menu=useRef(null),file=useRef(null)
  useEffect(()=>{
    if(!open)return
    function outside(e){
      if(e.key==='Escape'||(e.type==='pointerdown'&&!menu.current.contains(e.target)))set(false)
    }
    document.addEventListener('pointerdown',outside)
    document.addEventListener('keydown',outside)
    return ()=>{
      document.removeEventListener('pointerdown',outside)
      document.removeEventListener('keydown',outside)
    }
  },[open])
  return <div ref={menu} className="mapMore">
    <IconButton title="Map options" icon={Ellipsis} aria-expanded={open} onClick={()=>set(!open)}/>
    <input type="file" hidden accept=".json,application/json" aria-label="Import map file" ref={file}
      onChange={e=>{const f=e.target.files[0];e.target.value='';if(f)restore(f)}}/>
    {open&&<div className="mapMenu" onClick={()=>set(false)}>
      <button onClick={duplicate}><Copy/>Duplicate map</button>
      <button onClick={()=>downloadMap(graph,name)}><Download/>Export map</button>
      <button onClick={()=>file.current.click()}><Upload/>Import map</button>
      <button onClick={help}><HelpCircle/>How to use</button>
      {clear&&<button onClick={clear}><FilePlus/>Start blank</button>}
    </div>}
  </div>
}

export function MapHeader({state,board,help,restore,clear,maps,duplicate}){
  const {graph,status,counts,undo,redo,mapId,name}=state
  const path=trail(graph,board,name)
  const from=history.state?.mapId===mapId&&history.state.mapTo===board?history.state.mapFrom:null
  const previous=from===root?path[0]:graph.items.find(i=>i.id===from&&i.kind==='bubble')
  const parent=previous??path.at(-2)
  const crumbs=useRef(null)
  useEffect(()=>{crumbs.current.scrollLeft=crumbs.current.scrollWidth},[board,graph])
  return <div className="mapHeader">
    <button className="mapBtn mapSwitch" onClick={maps} aria-haspopup="dialog"><FolderOpen size={18}/>Maps</button>
    {parent&&<a className="mapBtn mapBack" href={mapLink(mapId,parent.id)} aria-label={'Back to '+parent.label}
      onClick={e=>{
        if(previous&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){
          e.preventDefault()
          history.back()
        }
      }} title={'Back to '+parent.label}><ArrowLeft size={19}/></a>}
    <div className="mapTrail" ref={crumbs} aria-label="Map path">
      {path.map(({id,label},i)=><React.Fragment key={id}>
        {i>0&&<ChevronRight size={16}/>}
        {i===path.length-1?<h1 title={label}>{label}</h1>:<a href={mapLink(mapId,id)} title={label}>{label}</a>}
      </React.Fragment>)}
    </div>
    <div className="mapStatus" role="status">{status==='Saved locally'&&<Check size={15}/>}{status}</div>
    <IconButton title="Undo" icon={Undo2} onClick={undo} disabled={!counts[0]}/>
    <IconButton title="Redo" icon={Redo2} onClick={redo} disabled={!counts[1]}/>
    <More graph={graph} name={name} duplicate={duplicate} help={help} restore={restore} clear={board===root&&graph.items.length?clear:null}/>
  </div>
}

export function BottomBar({create,image,existing,linking,source,toggle,zoom,flow,fit}){
  const file=useRef(null)
  return <>
    <div className="mapZoom mapFloat">
      <IconButton title="Zoom out" icon={Minus} onClick={()=>flow.current.zoomOut()}/>
      <button className="mapScale" title="Actual size" onClick={()=>flow.current.zoomTo(1)}>{Math.round(zoom*100)}%</button>
      <IconButton title="Zoom in" icon={Plus} onClick={()=>flow.current.zoomIn()}/>
      <IconButton title="Fit view" icon={Scan} onClick={fit}/>
    </div>
    <div className="mapBottom">
      {linking&&<div className="linkHint mapFloat" role="status">
        {source?'Choose the next item':'Choose the first item'}
        <IconButton title="Cancel link" icon={X} onClick={toggle}/>
      </div>}
      <div className="mapTools mapFloat" role="group" aria-label="Add to canvas">
        <button onClick={()=>create('bubble')}><CirclePlus/>Bubble</button>
        <button onClick={existing} title="Add existing bubble"><Search/>Existing</button>
        <button onClick={()=>create('text')}><Type/>Text</button>
        <button onClick={()=>file.current.click()}><ImagePlus/>Image</button>
        <input type="file" hidden aria-label="Choose image" ref={file} accept={acceptImages}
          onChange={e=>{const f=e.target.files[0];e.target.value='';if(f)image(f)}}/>
        <span aria-hidden="true"/>
        <button aria-pressed={linking} onClick={toggle}><Link2/>Link</button>
      </div>
    </div>
  </>
}
