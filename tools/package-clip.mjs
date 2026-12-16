import {spawnSync} from 'node:child_process'
import {mkdirSync} from 'node:fs'
import {basename} from 'node:path'
import {clips} from '../src/road/scenarios.js'

const inputs=process.argv.slice(2)
if(!inputs.length)throw Error('Supply one or more .h264 files from tools/render.html')
const names=new Set(['tutorial',...clips.map(c=>'drive-'+c.id)])
mkdirSync('public/clips',{recursive:true})
for(const input of inputs){
  const name=basename(input,'.h264')
  if(!input.endsWith('.h264')||!names.has(name))throw Error('Unexpected clip name '+input)
  const output='public/clips/'+name+'.mp4'
  const result=spawnSync(process.env.FFMPEG??'ffmpeg',
    ['-v','error','-r','25','-i',input,'-c:v','copy','-movflags','+faststart','-y',output],
    {stdio:'inherit',windowsHide:true})
  if(result.error)throw result.error
  if(result.status!==0)throw Error('Could not package '+input)
  console.log(output)
}
