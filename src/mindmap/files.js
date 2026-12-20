import {root,tones,symbols} from './graph.js'

const types=['image/jpeg','image/png','image/webp','image/gif','image/avif']
export const acceptImages=types.join(',')
const validId=id=>typeof id==='string'&&/^[\w-]+$/.test(id)&&id!==root
function check(condition){
  if(!condition)throw Error('This file isn’t a valid DriveSafe mind map.')
}

// Rebuild only recognised fields. No remote image URLs or markup are accepted.
export function readMap(data){
  check(data?.version===1&&Array.isArray(data.items)&&Array.isArray(data.links))
  const objects=new Map()
  const ids=new Set()
  const items=data.items.map(entry=>{
    check(entry&&validId(entry.id)&&!ids.has(entry.id))
    const {id,label,kind,parent,position,tone,symbol,image}=entry
    check(position&&[position.x,position.y].every(Number.isFinite))
    check(['text','image','bubble','reference'].includes(kind))
    const item={id,kind,parent,position:{x:position.x,y:position.y}}
    if(kind==='reference')item.bubbleId=entry.bubbleId
    else{
      check(typeof label==='string'&&label.trim())
      item.label=label
    }
    if(kind==='bubble'){
      check(tones.includes(tone)&&symbols.includes(symbol))
      Object.assign(item,{tone,symbol})
    }
    if(kind==='image'){
      check(typeof image==='string'&&types.some(t=>image.startsWith('data:'+t+';base64,')))
      item.image=image
    }
    objects.set(id,item)
    ids.add(id)
    return item
  })
  // Each parent chain must terminate at the root. Links can contain arbitrary cycles.
  const verified=new Set([root])
  const placements=new Set()
  for(const item of items){
    if(item.kind==='reference'){
      const original=objects.get(item.bubbleId)
      check(original?.kind==='bubble'&&original.parent!==item.parent&&original.id!==item.parent)
      const key=item.parent+':'+item.bubbleId
      check(!placements.has(key))
      placements.add(key)
    }
    const path=new Set()
    let parent=item.parent
    while(!verified.has(parent)){
      check(objects.get(parent)?.kind==='bubble'&&!path.has(parent))
      path.add(parent)
      parent=objects.get(parent).parent
    }
    for(const id of path)verified.add(id)
  }
  const links=data.links.map(entry=>{
    check(entry&&validId(entry.id)&&!ids.has(entry.id)&&typeof entry.label==='string')
    const {id,board,source,target,label}=entry
    check(board===root||objects.get(board)?.kind==='bubble')
    for(const key of [source,target]){
      check(objects.has(key)&&(key===board||objects.get(key).parent===board))
    }
    ids.add(id)
    return {id,board,source,target,label}
  })
  return {version:1,items,links}
}

export async function checkImage(src){
  const img=new Image()
  img.src=src
  await img.decode()
}

export async function loadMap(file){
  const data=JSON.parse(await file.text())
  const graph=readMap(data)
  for(const item of graph.items)if(item.kind==='image')await checkImage(item.image)
  const name=typeof data.name==='string'&&data.name.trim()?data.name.trim():file.name.replace(/\.json$/i,'')
  return {name,graph}
}

export async function loadImage(file){
  if(!types.includes(file.type))throw Error('Choose a PNG, JPEG, WebP, GIF or AVIF image.')
  const src=await new Promise((resolve,reject)=>{
    const reader=new FileReader()
    reader.onload=()=>resolve(reader.result)
    reader.onerror=()=>reject(reader.error)
    reader.readAsDataURL(file)
  })
  await checkImage(src)
  return src
}

export function downloadMap(graph,name){
  const file=new Blob([JSON.stringify({...graph,name})],{type:'application/json'})
  const href=URL.createObjectURL(file)
  const a=document.createElement('a')
  a.href=href
  a.download='drivesafe-'+name.replace(/[^\p{L}\p{N}_-]+/gu,'-').toLowerCase()+'.json'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(href),30000)
}
