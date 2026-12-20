import React,{createContext,useContext} from 'react'
import {BaseEdge,Handle,MarkerType,Position,getBezierPath} from '@xyflow/react'
import {Circle,Car,Book,Signpost,Eye,Calendar,Flag,Star,Lightbulb,Target,Ellipsis,Link2} from 'lucide-react'
import {lanes} from './graph.js'

export const icons={Circle,Car,Book,Signpost,Eye,Calendar,Flag,Star,Lightbulb,Target}
export const Actions=createContext(null)

function Item({data,id}){
  const {item,anchor,count}=data
  const {activate,edit,linking,source}=useContext(Actions)
  const {kind,label,tone,symbol,image}=item
  const Icon=icons[symbol]
  const shortcut=kind==='reference'
  const bubble=kind==='bubble'||shortcut
  const action=linking?'Link':bubble&&!anchor?'Open':'Edit'
  return <div className={'mapItem '+(shortcut?'bubble shortcut':kind)+(anchor?' anchor':'')+(source===id?' from':'')} data-tone={tone}>
    <button type="button" className="itemBody" aria-label={action+' '+label}
      title={shortcut?'Open original bubble · '+label:label} onClick={()=>activate(item)}>
      {bubble&&<span className="itemIcon"><Icon size={23}/>{shortcut&&<span className="shortcutMark"><Link2 size={13}/></span>}</span>}
      {image&&<img draggable="false" src={image} alt=""/>}
      <span className="itemText">{label}</span>
    </button>
    {!linking&&<button type="button" className="itemEdit nodrag" aria-label={'Options for '+label}
      title={shortcut?'Remove shortcut':anchor?'Edit bubble':'Edit or delete'} onClick={()=>edit(item)}><Ellipsis size={18}/></button>}
    {count>0&&<span className="itemCount">{count} inside</span>}
    {Object.values(Position).map(position=>
      <Handle key={position} id={position} type="source" position={position} title="Drag to connect"/>)}
  </div>
}

function Wire({id,sourceX,sourceY,targetX,targetY,sourcePosition,targetPosition,data,markerEnd,style}){
  const {loop,lane,label}=data
  const left=sourcePosition==='left',top=sourcePosition==='top'
  const x=sourceX+(left?5:sourcePosition==='right'?-5:0)
  const y=sourceY+(top?5:sourcePosition==='bottom'?-5:0)
  const a=targetX+(targetPosition==='left'?4:targetPosition==='right'?-4:0)
  const b=targetY+(targetPosition==='top'?4:targetPosition==='bottom'?-4:0)
  const distance=Math.hypot(a-x,b-y)||1
  const curve=lane*64
  const cx=(x+a)/2-(b-y)*curve/distance
  const cy=(y+b)/2+(a-x)*curve/distance
  const size=82+lane*46
  const path=loop?`M${x} ${y} C${x+size} ${y},${a} ${b-size},${a} ${b}`:
    lane===0?getBezierPath({sourceX:x,sourceY:y,targetX:a,targetY:b,sourcePosition,targetPosition})[0]:
    `M${x} ${y} Q${cx} ${cy} ${a} ${b}`
  const lx=loop?(x+a)/2+size*.375:(x+a+cx*2)/4
  const ly=loop?(y+b)/2-size*.375:(y+b+cy*2)/4
  return <BaseEdge id={id} path={path} interactionWidth={24} style={style}
    markerEnd={markerEnd} label={label} labelX={lx} labelY={ly}
    labelBgPadding={[7,4]} labelBgBorderRadius={5}/>
}

export const nodeTypes={item:Item}
export const edgeTypes={wire:Wire}
const markerEnd={type:MarkerType.ArrowClosed,width:14,height:14,color:'#697985'}

export function wires(links,nodes){
  const byId=new Map(nodes.map(n=>[n.id,n]))
  const offsets=lanes(links)
  return links.map(link=>{
    const {source,target,id,label}=link
    const from=byId.get(source),to=byId.get(target)
    const dx=to.position.x-from.position.x,dy=to.position.y-from.position.y
    const loop=source===target
    const [sourceHandle,targetHandle]=loop?['right','top']:Math.abs(dy)>Math.abs(dx)*.76?
      dy>0?['bottom','top']:['top','bottom']:dx>0?['right','left']:['left','right']
    const name=from.data.item.label+' to '+to.data.item.label
    return {id,source,target,type:'wire',sourceHandle,targetHandle,markerEnd,
      ariaLabel:'Edit link from '+name,ariaRole:'button',
      domAttributes:{onKeyDown:e=>{
        if(e.key==='Enter'||e.key===' '){
          e.preventDefault()
          e.currentTarget.dispatchEvent(new MouseEvent('click',{bubbles:true}))
        }
      }},
      data:{loop,lane:offsets.get(id),label,name,link}}
  })
}
