import test from 'node:test'
import assert from 'node:assert/strict'
import {all,signs} from '../src/data/bank.js'
import {reference} from '../src/data/references.js'
import {groups} from '../src/data/signNotes.js'
import {loadProgress,markAnswers} from '../src/attempt.js'

test('every exercise has a hint and a numbered Highway Code reference',()=>{
  for(const q of all){
    assert.ok(q.hint.trim().length>20,q.id)
    assert.notEqual(q.hint,q.choices[0])
    assert.match(reference(q.referenceCodes[0]).label,/^(Rule H?|Annex )\d+$/)
    for(const key of q.referenceCodes){
      const source=reference(key)
      assert.ok(source.label&&source.path)
      assert.ok(!source.path.includes('undefined'))
    }
  }
  assert.ok(reference('274').path.endsWith('motorways-253-to-273#rule274'))
  assert.deepEqual(all.find(q=>q.q.includes('no shock')).referenceCodes,['A7','cpr'])
  assert.equal(reference('H3').path,'guidance/the-highway-code/introduction#ruleh3')
})

test('the five illustrated sections contain all signs and have practice questions',()=>{
  assert.deepEqual(groups.map(g=>signs.filter(s=>s.group===g.key).length),[48,54,29,25,12])
  for(const g of groups){
    assert.ok(all.some(q=>q.group===g.key))
    for(const q of all.filter(q=>q.group===g.key)){
      assert.equal(signs.find(s=>s.image===q.image).group,g.key)
      assert.equal(reference(q.referenceCodes[1]).path,'guidance/the-highway-code/traffic-signs#'+g.anchor)
    }
  }
})

test('earlier mistakes remain available without fabricating an answer',()=>{
  const old={answers:{[all[0].id]:false},saved:[all[0].id],clips:{1:4},runs:[],checks:[2]}
  const loaded=loadProgress(JSON.stringify(old))
  assert.deepEqual(loaded,{...old,lastChoices:{}})
})

test('wrong answers and timed omissions are stored until corrected',()=>{
  const [a,b,c]=all
  const initial=loadProgress(null)
  const first=markAnswers(initial,[a,b,c],{[a.id]:a.choices[2],[b.id]:b.choices[0]})
  assert.deepEqual(first.lastChoices,{[a.id]:a.choices[2],[c.id]:null})
  assert.equal(first.answers[c.id],false)
  const second=markAnswers(first,[a],{[a.id]:a.choices[3]})
  assert.equal(second.lastChoices[a.id],a.choices[3])
  const corrected=markAnswers(second,[a],{[a.id]:a.choices[0]})
  assert.deepEqual(corrected.lastChoices,{[c.id]:null})
  assert.equal(corrected.answers[a.id],true)
  assert.equal(corrected.answers[b.id],true)
  assert.deepEqual(initial.answers,{})
})
