import test from 'node:test'
import assert from 'node:assert/strict'
import {mapLink,mapRoute,uniqueName,validateName} from '../src/mindmap/maps.js'
import {root,starter,trail} from '../src/mindmap/graph.js'
import {loadMap} from '../src/mindmap/files.js'

const maps=[{id:'a',name:'Theory'},{id:'b',name:'Theory (2)'}]

test('two copies of the same bubble have distinct map addresses',()=>{
  assert.equal(mapRoute(''),null)
  assert.notEqual(mapLink('a','test'),mapLink('b','test'))
  for(const id of ['a','b'])for(const board of [root,'test']){
    assert.deepEqual(mapRoute(mapLink(id,board).slice('#map/'.length)),{id,board})
  }
  assert.equal(trail(starter(),'theory','Road rules')[0].label,'Road rules')
})

test('map names trim whitespace and only allow matching names on the same map',()=>{
  assert.equal(validateName(maps,'  THEORY ','a'),'THEORY')
  assert.throws(()=>validateName(maps,' theory '),/already/)
  assert.throws(()=>validateName(maps,'   '),/name/)
  assert.throws(()=>validateName(maps,'x'.repeat(81)),/80/)
})

test('import and duplicate suggestions remain unique within the name limit',()=>{
  assert.equal(uniqueName(maps,'Theory'),'Theory (3)')
  const name='x'.repeat(80)
  const suggested=uniqueName([{name}],name)
  assert.equal(suggested.length,80)
  assert.notEqual(suggested,name)
})

test('a backup restores the name independently of the editable graph',async()=>{
  const data={...starter(),name:'Traffic signs'}
  const file={name:'backup.json',text:async()=>JSON.stringify(data)}
  const restored=await loadMap(file)
  assert.equal(restored.name,'Traffic signs')
  assert.deepEqual(restored.graph,starter())
  delete data.name
  assert.equal((await loadMap(file)).name,'backup')
})
