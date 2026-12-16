import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {clips,scoreClip,video} from '../src/road/scenarios.js'
import {distance,position,pose,windowLength} from '../src/road/motion.js'
import {all,topics,mock,signs} from '../src/data/bank.js'
import {show,tell} from '../src/data/practical.js'
import {passesHazards} from '../src/assessment.js'

test('a full mock requires both pass marks, with no rounding or compensation',()=>{
  assert.equal(passesHazards(44,43),true)
  assert.equal(passesHazards(75,42),false)
  assert.equal(passesHazards(43,50),false)
  assert.equal(passesHazards(44),true)
  assert.equal(passesHazards(43),false)
})

test('all questions have a unique identity, four distinct choices and feedback',()=>{
  assert.equal(all.length,400)
  assert.equal(new Set(all.map(q=>q.id)).size,all.length)
  for(const q of all){
    assert.equal(q.choices.length,4,q.q)
    assert.equal(new Set(q.choices).size,4,q.q)
    assert.ok(q.reason && q.q && q.choices.every(c=>c.trim().length>0))
  }
  assert.equal(signs.length,168)
  signs.forEach(s=>assert.ok(existsSync('public/'+s.image)))
  assert.equal(tell.length,14)
  assert.equal(show.length,7)
})

test('multiple-choice format with three linked questions',()=>{
  const attempt=mock(list=>[...list].reverse())
  assert.equal(new Set(attempt.map(q=>q.id)).size,50)
  assert.equal(attempt.length,50)
  assert.equal(topics.length,14)
  assert.equal(new Set(attempt.slice(0,47).map(q=>q.topic)).size,14)
  assert.equal(attempt.filter(q=>q.video).length,3)
  assert.ok(attempt.slice(-3).every(q=>q.video))
  assert.equal(video.events[0][1],'walk')
})

test('14 clips, 15 hazards, one double and a maximum of 75',()=>{
  assert.equal(clips.length,14)
  assert.equal(clips.filter(c=>c.events.length===2).length,1)
  assert.equal(clips.flatMap(c=>c.events).length,15)
  const perfect=clips.map(c=>scoreClip(c,c.events.map(([at])=>at+.25)))
  assert.equal(perfect.reduce((sum,c)=>sum+c.score,0),75)
})

test('all five scoring bands and missed clicks for every hazard',()=>{
  for(const clip of clips)for(const [start,kind] of clip.events){
    const duration=windowLength(kind)
    assert.ok(start+duration<clip.duration)
    for(let i=0;i<5;i++){
      const click=start+(i+.5)*duration/5
      assert.equal(scoreClip(clip,[1,click,click+.1]).score,5-i)
    }
    assert.equal(scoreClip(clip,[start-.02,start+duration]).score,0)
  }
})

test('wrong clicks, repetitive clicking and bursts',()=>{
  const clip=clips[4]
  assert.equal(scoreClip(clip,[1,16.15,22.4,37.2]).score,10)
  assert.equal(scoreClip(clip,[16,17,18,19,20,21,37]).score,0)
  assert.equal(scoreClip(clip,[16,16.05,16.4,16.6,16.65,16.7,16.82]).score,0)
  assert.equal(scoreClip(clip,[]).score,0)
})

test('driver motion is continuous, non-reversing and within the route speed',()=>{
  for(const clip of [...clips,video]){
    for(let i=0;i<clip.duration*20;i++){
      const v=(distance(clip,(i+1)/20)-distance(clip,i/20))*20
      assert.ok(v>=-1e-6 && v<=clip.speed+1e-6,clip.name)
    }
  }
})

test('each event is visible ahead before the driver reacts and leaves stopping room',()=>{
  for(const clip of [...clips,video])for(const [at,kind] of clip.events){
    const d=position(clip,at)
    const view=d-distance(clip,at)
    assert.ok(view>20&&view<60,kind)
    const initial=pose(kind,0,clip.speed)
    assert.ok(Math.abs(initial.offset)>2.5)
    const change=pose(kind,.65,clip.speed)
    assert.ok(Math.abs(change.offset)<Math.abs(initial.offset)||change.travel>0,kind)
    for(let i=0;i<(clip.duration-at)*20;i++){
      const t=i/20
      const {offset,travel,angle}=pose(kind,t,clip.speed)
      assert.ok([offset,travel,angle].every(Number.isFinite))
      const gap=d+travel-distance(clip,at+t)
      if(Math.abs(offset+1.72)<2)assert.ok(gap>4,kind+' at '+t)
      if(kind==='bike')assert.ok(gap>10)
    }
  }
})
