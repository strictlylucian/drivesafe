import {openDB} from 'idb'
import {starter} from './graph.js'
import {readMap} from './files.js'

const stores=['meta','items','links']
let database
function open(){
  if(!database)database=openDB('drivesafe-mind-map',1,{
    upgrade(db){
      db.createObjectStore('meta')
      for(const key of ['items','links'])db.createObjectStore(key,{keyPath:'id'})
    }
  })
  return database
}

// Queue read-after-write across route changes, even if the editor has unmounted.
let pending=Promise.resolve()
export async function load(){
  await pending
  const db=await open()
  const tx=db.transaction(stores)
  const [revision,items,links]=await Promise.all([
    tx.objectStore('meta').get('revision'),
    tx.objectStore('items').getAll(),tx.objectStore('links').getAll(),tx.done
  ])
  if(revision===undefined)return {graph:starter(window.innerWidth<=650),revision:0}
  return {graph:readMap({version:1,items,links}),revision}
}

function sync(store,before,after){
  const old=new Map(before.map(item=>[item.id,item]))
  const requests=[]
  for(const item of after){
    if(item!==old.get(item.id))requests.push(store.put(item))
    old.delete(item.id)
  }
  for(const id of old.keys())requests.push(store.delete(id))
  return requests
}

async function persist(snapshot,next){
  const db=await open()
  const tx=db.transaction(stores,'readwrite')
  const meta=tx.objectStore('meta')
  const revision=await meta.get('revision')
  if((revision??0)!==snapshot.revision){
    await tx.done
    throw Error('The map changed in another tab. Export this copy before reloading.')
  }
  const writes=[tx.done,meta.put(snapshot.revision+1,'revision')]
  for(const key of ['items','links']){
    const previous=snapshot.revision?snapshot.graph[key]:[]
    writes.push(...sync(tx.objectStore(key),previous,next[key]))
  }
  await Promise.all(writes)
  snapshot.graph=next
  snapshot.revision++
}

export function save(snapshot,next){
  const job=pending.then(()=>persist(snapshot,next))
  pending=job.catch(error=>console.error('Could not save mind map',error))
  return job
}
