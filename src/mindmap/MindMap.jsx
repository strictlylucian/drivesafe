import React,{useEffect,useMemo,useRef,useState} from 'react'
import {ReactFlow,Background,ConnectionMode} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import {root,blank,connect,pageOf,positionFor,removeItem,starter,addReference} from './graph.js'
import {mapLink,mapRoute} from './maps.js'
import MapLibrary,{LastMap} from './MapLibrary'
import {loadMap,loadImage} from './files.js'
import {useMap} from './useMap.js'
import {Actions,nodeTypes,edgeTypes,wires} from './Elements'
import {Dialog,Editor,Confirm,Help} from './Dialogs'
import {BottomBar,MapHeader} from './Toolbar'
import BubblePicker from './BubblePicker'
import './map.css'
import './items.css'

const origin=[.5,.5]
function fitOptions(){
  const small=window.innerHeight<=540
  const stacked=window.innerWidth<=1070
  const padding={top:small?10:stacked?34:50,bottom:small?62:stacked?188:112,left:20,right:20}
  return {padding,minZoom:.08,maxZoom:1}
}
function model(graph,board){
  const {nodes,links}=pageOf(graph,board)
  const counts=new Map()
  for(const item of graph.items)counts.set(item.parent,(counts.get(item.parent)??0)+1)
  return {links,nodes:nodes.map(item=>({
    id:item.id,type:'item',position:item.position,draggable:item.id!==board,
    data:{item,anchor:item.id===board,count:item.id===board?0:counts.get(item.bubbleId??item.id)}
  }))}
}

function Board({state,board,views}){
  const {mapId,graph,change,example,error,retry}=state
  const [dialog,show]=useState(null)
  const [linking,link]=useState(false),[source,pick]=useState(null)
  const canvas=useRef(null),flow=useRef(null)
  const saved=useRef(views.get(board))
  const [zoom,setZoom]=useState(saved.current?.zoom??1)
  const base=useMemo(()=>model(graph,board),[graph,board])
  const [draft,setDraft]=useState(null)
  const nodes=draft?.base===base?draft.nodes:base.nodes
  const edges=useMemo(()=>wires(base.links,nodes),[base,nodes])
  const close=()=>show(null)
  function cancelLink(){link(false);pick(null)}
  function fit(){flow.current.fitView(fitOptions())}
  function fitNext(){requestAnimationFrame(()=>flow.current?.fitView(fitOptions()))}
  function edit(item){cancelLink();show({item})}
  function create(kind){
    edit(kind==='text'?{kind,label:''}:{kind,label:'',tone:'Sky',symbol:'Circle'})
  }
  async function image(file){
    try{
      const src=await loadImage(file)
      edit({kind:'image',image:src,label:file.name.replace(/\.[^.]+$/,'')})
    }catch(e){show({error:e.message})}
  }
  async function restore(file){
    try{show({library:{mode:'import',...await loadMap(file)}})}
    catch(e){show({error:e.message})}
  }
  function replace(next){
    views.clear()
    change(next)
    close()
    cancelLink()
    if(board!==root)location.hash=mapLink(mapId)
    else fitNext()
  }
  function addLink(from,to){
    change(connect(graph,board,from,to))
    cancelLink()
  }
  function activate(item){
    if(linking){
      if(source)addLink(source,item.id)
      else pick(item.id)
    }else if(item.kind==='reference'||(item.kind==='bubble'&&item.id!==board)){
      const target=item.bubbleId??item.id
      location.hash=mapLink(mapId,target)
      history.replaceState({mapId,mapFrom:board,mapTo:target},'')
    }
    else edit(item)
  }
  function dropNode(_,node){
    const {id,position}=node
    const item=node.data.item
    if(item.position.x===position.x&&item.position.y===position.y)return
    change({...graph,items:graph.items.map(n=>n.id===id?{...n,position}:n)})
  }
  function submit(item){
    if(item.id){
      const key=item.source?'links':'items'
      change({...graph,[key]:graph[key].map(n=>n.id!==item.id?n:
        item.source?item:{...item,position:n.position})})
    }else{
      const bounds=canvas.current.getBoundingClientRect()
      const centre=flow.current.screenToFlowPosition({x:bounds.left+bounds.width/2,y:bounds.top+bounds.height/2})
      const position=positionFor(base.nodes,centre,bounds.width<=650)
      if(item.kind==='reference')change(addReference(graph,board,item.bubbleId,position,source))
      else{
        const node={...item,position,id:crypto.randomUUID(),parent:board}
        const next={...graph,items:graph.items.concat(node)}
        change(board===root?next:connect(next,board,board,node.id))
      }
      const {x,y}=flow.current.flowToScreenPosition(position)
      if(!nodes.length||x<bounds.left+140||x>bounds.right-140||y<bounds.top+90||y>bounds.bottom-195)fitNext()
    }
    close()
  }
  function remove(item){
    change(item.source?{...graph,links:graph.links.filter(l=>l.id!==item.id)}:removeItem(graph,item.id))
    close()
  }

  useEffect(()=>{
    cancelLink()
  },[graph])
  useEffect(()=>{
    function keydown(e){
      if(dialog)return
      if(e.key==='Escape')cancelLink()
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){
        e.preventDefault()
        if(e.shiftKey)state.redo()
        else state.undo()
      }
    }
    function pasted(e){
      if(!dialog&&e.clipboardData.files.length){
        e.preventDefault()
        image(e.clipboardData.files[0])
      }
    }
    window.addEventListener('keydown',keydown)
    window.addEventListener('paste',pasted)
    return ()=>{window.removeEventListener('keydown',keydown);window.removeEventListener('paste',pasted)}
  },[dialog,state])

  return <section className="mapEditor" aria-label="Mind map editor">
    <MapHeader state={state} board={board} help={()=>show({help:true})} restore={restore}
      maps={()=>show({library:{mode:'list'}})}
      duplicate={()=>show({library:{mode:'copy',name:'Copy of '+state.name,graph}})}
      clear={()=>show({replace:blank()})}/>
    {error&&<div className="mapError" role="alert">Changes not saved. {error} <button onClick={retry}>Retry</button></div>}
    <div className={'mapCanvas'+(linking?' linking':'')} ref={canvas}
      onDragOver={e=>e.preventDefault()} onDrop={e=>{
        e.preventDefault()
        if(e.dataTransfer.files.length)image(e.dataTransfer.files[0])
      }}>
      <Actions.Provider value={{activate,edit,linking,source}}>
        <ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} edgeTypes={edgeTypes}
          nodeOrigin={origin} minZoom={.08} maxZoom={2.5} fitView={!saved.current}
          fitViewOptions={fitOptions()} defaultViewport={saved.current}
          onInit={instance=>{flow.current=instance;setZoom(instance.getZoom())}}
          onMoveEnd={(_,v)=>{views.set(board,v);setZoom(v.zoom)}}
          onNodesChange={changes=>setDraft(old=>({base,nodes:changes.applyTo(old?.base===base?old.nodes:base.nodes)}))}
          onNodeDragStop={dropNode} nodeDragThreshold={5} nodesFocusable={false}
          onEdgeClick={(_,edge)=>edit(edge.data.link)} onPaneClick={cancelLink}
          connectionMode={ConnectionMode.Loose} onConnect={c=>addLink(c.source,c.target)}
          nodesConnectable={!linking} deleteKeyCode={null} edgesReconnectable={false}
          elementsSelectable={false} zoomOnDoubleClick={false}>
          <Background gap={22} size={1.3} color="#cdd4dc"/>
        </ReactFlow>
      </Actions.Provider>
      {example&&board===root&&<div className="mapIntro mapFloat">
        <span>Open a bubble to explore it, or edit this example.</span>
        <button onClick={()=>replace(blank())}>Start blank</button>
      </div>}
      {!nodes.length&&<div className="emptyMap">
        <h2>Start with a bubble</h2>
        <p>Add an idea below or <button onClick={()=>replace(starter(window.innerWidth<=650))}>use the driving test example</button>.</p>
      </div>}
      {board!==root&&nodes.length===1&&<p className="mapHint">Add a bubble, text or an image to connect it here.</p>}
      <BottomBar create={create} image={image} existing={()=>show({picker:true})} linking={linking} source={source}
        toggle={()=>linking?cancelLink():link(true)} zoom={zoom} flow={flow} fit={fit}/>
    </div>
    {dialog?.library&&<MapLibrary state={state} initial={dialog.library} close={close}/>}
    {dialog?.picker&&<BubblePicker graph={graph} board={board} mapName={state.name} close={close}
      add={bubbleId=>submit({kind:'reference',bubbleId})}/>}
    {dialog?.item&&<Editor initial={dialog.item} board={board} graph={graph} close={close}
      submit={submit} remove={remove}/>}
    {dialog?.help&&<Help close={close}/>}
    {dialog?.replace&&<Confirm title="Start blank?"
      description="This will replace the entire map, including the contents of every bubble. Export a copy first if you want to keep it."
      action="Start blank" close={close} accept={()=>replace(dialog.replace)}/>}
    {dialog?.error&&<Dialog title="Couldn’t open file" close={close}><p role="alert">{dialog.error}</p></Dialog>}
  </section>
}

export default function MindMap({mode}){
  const route=mapRoute(mode)
  return route?<MapEditor key={route.id} mapId={route.id} board={route.board}/>:<LastMap/>
}

function MapEditor({mapId,board}){
  const state=useMap(mapId,board)
  const views=useRef(new Map())
  if(!state.graph)return <div className="mapWelcome">
    {state.error?<><p role="alert">{state.error}</p><a className="btn" href="#map">My mind maps</a></>:<p>Opening your map…</p>}
  </div>
  if(board!==root&&!state.graph.items.some(n=>n.id===board&&n.kind==='bubble')){
    return <div className="mapWelcome"><h2>Bubble unavailable</h2><p>This bubble isn’t in this browser’s map.</p>
      <a className="btn" href={mapLink(mapId)}>Back to mind map</a></div>
  }
  return <Board key={board} state={state} board={board} views={views.current}/>
}
