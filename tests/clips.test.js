import test from 'node:test'
import assert from 'node:assert/strict'
import {openSync,readSync,closeSync} from 'node:fs'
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
    const avc=box('avc1',box('stsd'))
    assert.equal(bytes.readUInt16BE(avc+24),1280,name)
    assert.equal(bytes.readUInt16BE(avc+26),720,name)
  }
})
