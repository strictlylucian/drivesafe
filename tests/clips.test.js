import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {openSync,readSync,closeSync,readFileSync} from 'node:fs'
import {clips,video} from '../src/road/scenarios.js'

// Inspect the MP4 header only. A fast-start file keeps the movie index
// ahead of the media payload so playback can begin while it downloads.
function header(name){
  const fd=openSync('public/clips/'+name+'.mp4','r')
  try{
    const bytes=Buffer.alloc(65536)
    return bytes.subarray(0,readSync(fd,bytes))
  }finally{closeSync(fd)}
}

test('all driving videos have a fast-start H.264 track with the expected frame count and duration',()=>{
  for(const clip of [...clips,video]){
    const name=clip===video?'tutorial':'drive-'+clip.id
    const bytes=header(name)
    const box=(type,from=0)=>{
      const index=bytes.indexOf(type,from)
      assert.ok(index>=4,name+' missing '+type)
      return index+4
    }
    assert.ok(box('moov')<box('mdat'),name)
    const movie=box('mvhd')
    assert.equal(bytes[movie],0,name)
    assert.equal(bytes.readUInt32BE(movie+16)/bytes.readUInt32BE(movie+12),clip.duration,name)
    assert.equal(bytes.readUInt32BE(box('stsz')+8),25*clip.duration,name)
    // One sample duration over the entire track keeps the flag clock in sync.
    const timing=box('stts'),scale=bytes.readUInt32BE(box('mdhd')+12)
    assert.equal(bytes.readUInt32BE(timing+4),1,name)
    assert.equal(bytes.readUInt32BE(timing+8),25*clip.duration,name)
    assert.equal(25*bytes.readUInt32BE(timing+12),scale,name)
    const sync=box('stss'),entries=bytes.readUInt32BE(sync+4)
    const keys=Array.from({length:entries},(_,i)=>bytes.readUInt32BE(sync+8+i*4))
    assert.equal(keys[0],1,name)
    keys.push(clip.duration*25+1)
    assert.ok(keys.slice(1).every((k,i)=>k>keys[i]&&k-keys[i]<=50),name+' slow seek')
    const avc=box('avc1',box('stsd'))
    assert.equal(bytes.readUInt16BE(avc+24),1280,name)
    assert.equal(bytes.readUInt16BE(avc+26),720,name)
  }
})

test('the player cache keys and size estimates match the deployed videos',()=>{
  const media=JSON.parse(readFileSync('src/road/clips.json','utf8'))
  assert.equal(Object.keys(media).length,clips.length+1)
  for(const key of ['tutorial',...clips.map(clip=>'drive-'+clip.id)]){
    const data=readFileSync('public/clips/'+key+'.mp4')
    assert.equal(media[key].bytes,data.length,key)
    assert.equal(media[key].hash,createHash('sha256').update(data).digest('hex').slice(0,16),key)
  }
})
