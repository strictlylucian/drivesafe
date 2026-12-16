// Prepare small, seekable H.264 files separately from the high-bitrate Eevee renders.
import {spawnSync} from 'node:child_process'
import {mkdirSync,renameSync,statSync} from 'node:fs'
import {join} from 'node:path'
import {clips,video} from '../../src/road/scenarios.js'

const [base,...selected]=process.argv.slice(2)
const ffmpeg=process.env.FFMPEG
if(!ffmpeg||!base)throw Error('Set FFMPEG and supply the production folder')
const web=join(base,'web')
mkdirSync(web,{recursive:true})
const sources=new Map([...clips,video].map(c=>[c===video?'tutorial':'drive-'+c.id,c.duration]))

function run(args){
  const task=spawnSync(ffmpeg,['-nostdin','-hide_banner','-nostats','-xerror',...args],{encoding:'utf8'})
  if(task.error)throw task.error
  if(task.status!==0)throw Error(task.stderr)
  return task.stderr
}
for(const key of selected.length?selected:sources.keys()){
  if(!sources.has(key))throw Error('Unknown clip '+key)
  const master=join(base,'clips',key+'.mp4')
  const result=join(web,key+'.mp4')
  const tmp=join(web,key+'.pending.mp4')
  run(['-i',master,'-an','-c:v','libx264','-preset','medium','-threads','4','-crf','21',
    '-maxrate','2550k','-bufsize','5100k','-g','50','-movflags','+faststart','-y',tmp])
  const info=run(['-threads','3','-i',master,'-threads','3','-i',tmp,'-lavfi',
    '[1:v]blackdetect=d=0.08:pic_th=0.995,freezedetect=n=-58dB:d=1.2[check];[0:v][check]ssim',
    '-f','null','-'])
  const similarity=Number(info.match(/All:([\d.]+)/)?.[1])
  const count=Number(info.match(/frame=\s*(\d+)/)?.[1])
  if(count!==25*sources.get(key)||!Number.isFinite(similarity)||/black_start|freeze_start/.test(info)){
    throw Error(key+' failed delivery checks '+info.slice(-1400))
  }
  renameSync(tmp,result)
  console.log(key,count,statSync(master).size,statSync(result).size,similarity)
}
