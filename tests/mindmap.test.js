import test from 'node:test'
import assert from 'node:assert/strict'
import {blank,connect,lanes,pageOf,positionFor,removeItem,root,starter,trail} from '../src/mindmap/graph.js'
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
