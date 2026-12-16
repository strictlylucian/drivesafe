// Recreate after all 15 MP4s have passed the delivery checks.
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {clips} from '../src/road/scenarios.js'

const index={}
for(const key of ['tutorial',...clips.map(clip=>'drive-'+clip.id)]){
  const data=readFileSync('public/clips/'+key+'.mp4')
  index[key]={bytes:data.length,hash:createHash('sha256').update(data).digest('hex').slice(0,16)}
}
writeFileSync('src/road/clips.json',JSON.stringify(index,null,2)+'\n')
