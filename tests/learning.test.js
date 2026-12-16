import test from 'node:test'
import assert from 'node:assert/strict'
import {all,signs,mock,topics,caseStudy} from '../src/data/bank.js'
import {questionOrder} from '../src/questionOrder.js'
import {reference} from '../src/data/references.js'
import {groups} from '../src/data/signNotes.js'
import {loadProgress,markAnswers} from '../src/attempt.js'

test('new and skipped questions get a modest advantage over previous answers',()=>{
  const [correct,wrong,skipped,fresh,legacy]=all
  const history=markAnswers(loadProgress(null),[correct,wrong,skipped],{
    [correct.id]:correct.choices[0],[wrong.id]:wrong.choices[1]
  })
  history.answers[legacy.id]=false
  const pool=[correct,wrong,skipped,fresh,legacy]
  // Ranks before weighting are 1, 1, 1.2, 1.4, 1 respectively.
  const draws=[1,1,1.2,1.4,1].map(x=>1-Math.exp(-x))
  assert.deepEqual(questionOrder(pool,history,()=>draws.shift()),[skipped,fresh,correct,wrong,legacy])
  const other=[.1,.9]
  assert.deepEqual(questionOrder([correct,fresh],history,()=>other.shift()),[correct,fresh])
  assert.deepEqual(pool,[correct,wrong,skipped,fresh,legacy])
})

test('weighted mock still samples each topic and keeps the case study together',()=>{
  const history=loadProgress(null)
  for(const q of all.slice(0,300))history.answers[q.id]=true
  const sizes=[]
  const attempt=mock(items=>items.reverse(),pool=>{
    sizes.push(pool.length)
    return questionOrder(pool,history,()=>.5)
  })
  assert.equal(sizes.length,2)
  assert.equal(new Set(attempt.map(q=>q.id)).size,50)
  assert.equal(attempt.filter(q=>q.image).length,5)
  assert.deepEqual(new Set(attempt.slice(0,47).map(q=>q.topic)),new Set(topics))
  assert.deepEqual(attempt.slice(-3),caseStudy)
  assert.ok(attempt.filter(q=>q.image).every(q=>!history.answers[q.id]))
})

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
