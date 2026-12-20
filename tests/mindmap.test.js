import test from 'node:test'
import assert from 'node:assert/strict'
import {addReference,availableBubbles,blank,connect,lanes,pageOf,positionFor,removeItem,root,starter,trail} from '../src/mindmap/graph.js'
import {readMap} from '../src/mindmap/files.js'

function bubble(id,parent=root){
  return {id,parent,kind:'bubble',label:id,position:{x:20,y:40},tone:'Sky',symbol:'Circle'}
}

function sample(){
  const items=[bubble('A'),bubble('B'),bubble('C'),bubble('D','C'),bubble('E','D')]
  let graph={...blank(),items}
  for(const [board,source,target] of [[root,'A','B'],[root,'B','C'],['C','C','D'],['D','E','D']]){
    graph=connect(graph,board,source,target)
  }
  return graph
}

test('opening C creates a separate view while preserving A → B → C and the outer position',()=>{
  const graph=sample()
  const view=pageOf(graph,'C')
  assert.deepEqual(view.nodes.map(n=>n.id),['C','D'])
  assert.deepEqual(view.nodes[0].position,{x:0,y:0})
  assert.deepEqual(view.links.map(l=>[l.source,l.target]),[['C','D']])
  assert.deepEqual(pageOf(graph,root).nodes.map(n=>n.id),['A','B','C'])
  assert.deepEqual(pageOf(graph,root).nodes[2].position,{x:20,y:40})
  assert.deepEqual(trail(graph,'E').map(n=>n.id),[root,'C','D','E'])
  assert.throws(()=>connect(graph,'C','A','D'))
})

test('arbitrary connections including loops do not change parentage or duplicate objects',()=>{
  const first=sample()
  let graph=connect(first,root,'C','A')
  for(let i=0;i<125;i++)graph=connect(graph,root,'B','C')
  graph=connect(graph,root,'C','B')
  graph=connect(graph,root,'B','B')
  assert.equal(graph.items,first.items)
  assert.equal(graph.links.length,132)
  assert.equal(new Set(graph.links.map(l=>l.id)).size,132)
  const offsets=lanes(graph.links)
  const samePair=graph.links.filter(l=>[l.source,l.target].sort().join('')==='BC')
  assert.equal(new Set(samePair.map(l=>offsets.get(l.id)*(l.source==='B'?1:-1))).size,samePair.length)
  assert.deepEqual(readMap(JSON.parse(JSON.stringify(graph))),graph)
})

test('branch deletion removes its own links and descendants without following arbitrary links',()=>{
  const graph=sample()
  const reduced=removeItem(graph,'C')
  assert.deepEqual(reduced.items.map(i=>i.id),['A','B'])
  assert.deepEqual(reduced.links.map(l=>[l.source,l.target]),[['A','B']])
  assert.equal(graph.items.length,5)
  assert.equal(graph.links.length,4)
})

test('map files preserve text and images, reject cycles of parents and invalid cross-page references',()=>{
  const graph=sample()
  graph.items.push({kind:'text',id:'t',parent:'C',label:'Note',position:{x:0,y:42}})
  graph.items.push({kind:'image',id:'i',parent:'C',label:'Picture',position:{x:3,y:5},image:'data:image/png;base64,AAAA'})
  assert.deepEqual(readMap(graph),graph)
  for(const bad of [null,{version:2},{items:[bubble('A')]},{items:[bubble('Q','Z'),bubble('Z','Q')]},
    {items:[bubble('T','T')]},{items:[bubble('F','missing')]},
    {items:[{...graph.items.at(-1),parent:root,image:'https://example.org/pic.png'}]},
    {links:[{...graph.links[0],target:'D'}]},{items:[{...bubble('X'),position:{x:Infinity,y:0}}]}]){
    assert.throws(()=>readMap(bad===null?bad:{...graph,...bad}))
  }
})

test('new items find a free spot even on a populated canvas',()=>{
  const {items}=starter()
  for(let i=0;i<40;i++){
    const position=positionFor(items,{x:0,y:0},i%2===0)
    assert.ok(items.every(n=>Math.abs(n.position.x-position.x)>=260||Math.abs(n.position.y-position.y)>=190))
    items.push({...bubble(String(i)),position})
  }
})

test('C can show a live shortcut to A without moving A or changing its contents',()=>{
  const original=sample()
  original.items.push(bubble('F','A'))
  const graph=addReference(original,'C','A',{x:340,y:200})
  const ref=graph.items.at(-1)
  assert.equal(ref.bubbleId,'A')
  assert.equal(ref.label,undefined)
  assert.deepEqual(pageOf(graph,root),pageOf(original,root))
  assert.deepEqual(pageOf(graph,'A'),pageOf(original,'A'))
  assert.deepEqual(trail(graph,'A').map(i=>i.id),[root,'A'])
  assert.equal(graph.links.at(-1).source,'C')
  assert.equal(graph.links.at(-1).target,ref.id)
  const renamed={...graph,items:graph.items.map(i=>i.id==='A'?{...i,label:'New name',tone:'Rose'}:i)}
  const shortcut=pageOf(renamed,'C').nodes.at(-1)
  assert.equal(shortcut.label,'New name')
  assert.equal(shortcut.tone,'Rose')
  assert.deepEqual(shortcut.position,{x:340,y:200})
  assert.deepEqual(removeItem(graph,ref.id),original)
  assert.deepEqual(readMap(JSON.parse(JSON.stringify(graph))),graph)
})

test('shortcuts can link back to ancestors and use a chosen source without forming ownership cycles',()=>{
  let graph=addReference(sample(),'D','C',{x:1,y:2},'E')
  assert.equal(graph.links.at(-1).source,'E')
  graph=addReference(graph,'C','E',{x:3,y:4})
  assert.deepEqual(availableBubbles(graph,'C').map(i=>i.id),['A','B'])
  for(const id of ['C','D','E','unknown'])assert.throws(()=>addReference(graph,'C',id,{x:0,y:0}))
  const restored=readMap(graph)
  const reduced=removeItem(restored,'D')
  assert.deepEqual(reduced.items.map(i=>i.id),['A','B','C'])
  assert.equal(reduced.links.length,2)
  assert.deepEqual(readMap(reduced),reduced)
})

test('removing a target cleans up every shortcut and local wire, including root shortcuts',()=>{
  const original=sample()
  let graph=addReference(original,root,'E',{x:12,y:50})
  const shortcut=graph.items.at(-1)
  graph=connect(graph,root,'A',shortcut.id)
  graph=addReference(graph,'B','E',{x:25,y:36})
  assert.deepEqual(removeItem(graph,'E'),removeItem(original,'E'))
  for(const bubbleId of ['missing','B',shortcut.id,'A']){
    const items=graph.items.map(i=>i.id===shortcut.id?{...i,bubbleId}:i)
    assert.throws(()=>readMap({...graph,items}))
  }
  assert.throws(()=>readMap({...graph,items:[...graph.items,{...shortcut,id:'duplicate'}]}))
})
