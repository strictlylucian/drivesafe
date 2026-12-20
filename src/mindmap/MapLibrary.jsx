import React,{useEffect,useRef,useState} from 'react'
import {Check,Pencil,Plus,Search,Trash2,Upload,Workflow} from 'lucide-react'
import {Dialog} from './Dialogs'
import {blank} from './graph.js'
import {loadMap} from './files.js'
import {mapLink,uniqueName} from './maps.js'
import {createMap,deleteMap,library,renameMap} from './storage.js'
import './library.css'

const titles={list:'My mind maps',create:'New map',rename:'Rename map',remove:'Delete map?',copy:'Duplicate map',import:'Import map'}
const actions={create:'Create map',rename:'Save',remove:'Delete map',copy:'Duplicate',import:'Import'}

function MapList({maps,current,open,edit}){
  const [query,search]=useState('')
  const matches=maps.filter(item=>item.name.toLowerCase().includes(query.trim().toLowerCase()))
  return <>
    <div className="bubbleSearch">
      <Search size={18}/>
      <input type="search" placeholder="Search maps" aria-label="Search maps" value={query}
        onChange={e=>search(e.target.value)}
        onKeyDown={e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing&&matches.length)open(matches[0])}}/>
    </div>
    <div className="mapList">
      {matches.map(map=><div key={map.id} className="mapRow" data-current={map.id===current}>
        <button className="mapOpen" aria-label={'Open '+map.name} aria-current={map.id===current}
          title={map.name} onClick={()=>open(map)}>
          {map.id===current?<Check size={18}/>:<Workflow size={18}/>}<span>{map.name}</span>
        </button>
        <button className="mapBtn" title="Rename" aria-label={'Rename '+map.name}
          onClick={()=>edit('rename',map)}><Pencil size={16}/></button>
        <button className="mapBtn" title="Delete" aria-label={'Delete '+map.name}
          onClick={()=>edit('remove',map)}><Trash2 size={16}/></button>
      </div>)}
      {!matches.length&&<p role="status">No matching maps.</p>}
    </div>
    <div className="between mapListFooter">
      <span>Saved in this browser</span>
      <button className="btn" onClick={()=>edit('create')}><Plus size={18}/>New map</button>
    </div>
  </>
}

export default function MapLibrary({state,initial,close}){
  const [maps,setMaps]=useState(null)
  const [mode,setMode]=useState(initial.mode)
  const [target,select]=useState(null)
  const [name,type]=useState('')
  const [error,report]=useState('')
  const [busy,setBusy]=useState(false)
  useEffect(()=>{
    let active=true
    library().then(({maps})=>{
      if(!active)return
      setMaps(maps)
      if(initial.name)type(uniqueName(maps,initial.name))
      const current=maps.find(map=>map.id===state?.mapId)
      if(current)state.setName(current.name)
    }).catch(e=>{if(active)report(e.message)})
    return ()=>{active=false}
  },[])

  function edit(action,map){
    report('')
    select(map)
    type(map?.name??'')
    setMode(action)
  }
  function cancel(){
    if(busy)return
    if(initial.mode==='list'&&mode!=='list')edit('list')
    else close()
  }
  function canLeave(){
    return !state?.error||window.confirm('This map has unsaved changes. Leave without saving?')
  }
  function open(map){
    close()
    if(map.id!==state?.mapId)location.hash=mapLink(map.id)
  }
  function switchMap(map){
    if(map.id===state.mapId||canLeave())open(map)
  }
  async function submit(e){
    e.preventDefault()
    if(busy)return
    setBusy(true)
    report('')
    try{
      if(mode==='rename'||mode==='remove'){
        const directory=mode==='rename'?await renameMap(target.id,name):await deleteMap(target)
        if(mode==='remove'&&target.id===state.mapId){
          location.replace(directory.active?mapLink(directory.active):'#map')
          return
        }
        if(target.id===state.mapId)state.setName(name.trim())
        setMaps(directory.maps)
        edit('list')
      }else if(mode==='copy'||canLeave()){
        const map=await createMap(name,initial.graph??blank())
        open(map)
      }
    }catch(e){report(e.message)}
    finally{setBusy(false)}
  }

  if(!maps&&!error)return null
  return <Dialog key={mode} title={titles[mode]} close={cancel}>
    {error&&<p role="alert" className="mapListError">{error}</p>}
    {maps&&mode==='list'&&<MapList maps={maps} current={state.mapId} open={switchMap} edit={edit}/>}
    {maps&&mode!=='list'&&<form onSubmit={submit}>
      {mode==='remove'?<p className="mapDelete">Permanently delete <strong>{target.name}</strong> and all its bubbles, images and links? This can’t be undone.</p>:
        <label>Map name
          <input data-focus required maxLength={80} value={name} onChange={e=>type(e.target.value)}/>
        </label>}
      {mode==='import'&&<p>Your current map will stay as it is.</p>}
      {mode==='copy'&&<p>Changes to the copy won’t affect the original.</p>}
      <div className="mapActions">
        <button type="button" className="btn alt" disabled={busy} onClick={cancel}>Cancel</button>
        <button className={mode==='remove'?'btn danger':'btn'} disabled={busy||(mode!=='remove'&&!name.trim())}>
          {actions[mode]}
        </button>
      </div>
    </form>}
  </Dialog>
}

export function LastMap(){
  const [error,report]=useState('')
  const [empty,setEmpty]=useState(false)
  const [dialog,show]=useState(null)
  const file=useRef(null)
  async function restore(input){
    if(!input)return
    report('')
    try{show({mode:'import',...await loadMap(input)})}
    catch(e){report(e.message)}
  }
  useEffect(()=>{
    let active=true
    library().then(directory=>{
      if(!active)return
      if(directory.active)location.replace(mapLink(directory.active))
      else setEmpty(true)
    }).catch(e=>{if(active)report(e.message)})
    return ()=>{active=false}
  },[])
  if(!empty)return error?<div className="mapWelcome" role="alert">{error}</div>:<p>Opening your map…</p>
  return <div className="mapWelcome">
    <h2>My mind maps</h2>
    <p>Start a new map or open a saved backup.</p>
    {error&&<p role="alert">{error}</p>}
    <div className="mapActions">
      <button className="btn" onClick={()=>show({mode:'create'})}><Plus size={18}/>New map</button>
      <button className="btn alt" onClick={()=>file.current.click()}><Upload size={18}/>Import map</button>
    </div>
    <input hidden type="file" ref={file} accept=".json,application/json" aria-label="Import map file"
      onChange={e=>{restore(e.target.files[0]);e.target.value=''}}/>
    {dialog&&<MapLibrary initial={dialog} close={()=>show(null)}/>}
  </div>
}
