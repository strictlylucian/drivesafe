import {openDB} from 'idb'
import {starter} from './graph.js'
import {readMap} from './files.js'
import {original,validateName} from './maps.js'

const collections=['items','links']
let database
function open(){
  if(!database)database=openDB('drivesafe-mind-map',1,{
    upgrade(db){
      db.createObjectStore('meta')
      for(const key of collections)db.createObjectStore(key,{keyPath:'id'})
    }
  })
  return database
}

// Leave the original records in place. Compound keys keep other maps independent,
// even if an import reuses every node and link ID in the original map.
const revisionKey=id=>id===original?'revision':['revision',id]
function records(tx,id,kind){
  if(id===original){
    const store=tx.objectStore(kind)
    return {all:()=>store.getAll(),put:item=>store.put(item),remove:key=>store.delete(key),clear:()=>store.clear()}
  }
  const store=tx.objectStore('meta')
  const range=IDBKeyRange.bound([kind,id],[kind,id,[]])
  return {
    all:()=>store.getAll(range),
    put:item=>store.put(item,[kind,id,item.id]),
    remove:key=>store.delete([kind,id,key]),
    clear:()=>store.delete(range)
  }
}

// Serialise saves and map changes across editor unmounts. The transaction also
// protects against a second tab changing the directory or the same map.
let pending=Promise.resolve()
function transaction(task){
  const job=pending.then(async()=>{
    const db=await open()
    const tx=db.transaction(['meta',...collections],'readwrite')
    const meta=tx.objectStore('meta')
    const work=async()=>{
      let directory=await meta.get('directory')
      if(directory===undefined){
        directory={active:original,maps:[{id:original,name:'Mind map'}]}
        await meta.put(directory,'directory')
      }
      return task({tx,meta,directory})
    }
    const [result]=await Promise.all([work(),tx.done])
    return result
  })
  // The caller receives the original error. Only the queue waits for settlement.
  pending=Promise.allSettled([job]).then(()=>undefined)
  return job
}

function find(directory,id){
  const map=directory.maps.find(entry=>entry.id===id)
  if(!map)throw Error('This map is unavailable in this browser.')
  return map
}

export function library(){
  return transaction(({directory})=>directory)
}

export function load(id){
  return transaction(async({tx,meta,directory})=>{
    const {name}=find(directory,id)
    const [revision,items,links]=await Promise.all([
      meta.get(revisionKey(id)),...collections.map(kind=>records(tx,id,kind).all())
    ])
    const example=id===original&&revision===undefined
    if(!example&&!revision)throw Error('Missing map revision.')
    const graph=example?starter(window.innerWidth<=650):readMap({version:1,items,links})
    if(directory.active!==id)await meta.put({...directory,active:id},'directory')
    return {id,name,graph,revision:example?0:revision}
  })
}

function sync(store,before,after){
  const old=new Map(before.map(item=>[item.id,item]))
  const requests=[]
  for(const item of after){
    if(item!==old.get(item.id))requests.push(store.put(item))
    old.delete(item.id)
  }
  for(const id of old.keys())requests.push(store.remove(id))
  return requests
}

export async function save(snapshot,next){
  const {id}=snapshot
  await transaction(async({tx,meta,directory})=>{
    find(directory,id)
    const revision=await meta.get(revisionKey(id))
    if((revision??0)!==snapshot.revision){
      throw Error('The map changed in another tab. Export this copy before reloading.')
    }
    const writes=[meta.put(snapshot.revision+1,revisionKey(id))]
    for(const kind of collections){
      const previous=snapshot.revision?snapshot.graph[kind]:[]
      writes.push(...sync(records(tx,id,kind),previous,next[kind]))
    }
    await Promise.all(writes)
  })
  snapshot.graph=next
  snapshot.revision++
}

export function createMap(name,graph){
  return transaction(async({tx,meta,directory})=>{
    const map={id:crypto.randomUUID(),name:validateName(directory.maps,name)}
    directory.maps.unshift(map)
    directory.active=map.id
    await Promise.all([
      meta.put(directory,'directory'),meta.put(1,revisionKey(map.id)),
      ...collections.flatMap(kind=>sync(records(tx,map.id,kind),[],graph[kind]))
    ])
    return map
  })
}

export function renameMap(id,name){
  return transaction(async({meta,directory})=>{
    const map=find(directory,id)
    map.name=validateName(directory.maps,name,id)
    await meta.put(directory,'directory')
    return directory
  })
}

export function deleteMap(entry){
  return transaction(async({tx,meta,directory})=>{
    const {id,name}=entry
    if(find(directory,id).name!==name)throw Error('This map has been renamed. Reopen Maps and try again.')
    directory.maps=directory.maps.filter(map=>map.id!==id)
    if(directory.active===id)directory.active=directory.maps[0]?.id??null
    await Promise.all([
      meta.put(directory,'directory'),meta.delete(revisionKey(id)),
      ...collections.map(kind=>records(tx,id,kind).clear())
    ])
    return directory
  })
}
