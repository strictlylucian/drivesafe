import {writeFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {clips,video} from '../../src/road/scenarios.js'
import {conditions,routeFor} from '../../src/road/routes.js'

const folder=process.argv[2]
const shots=[...clips,video].flatMap(clip=>clip.events.map(([t,kind,description],j)=>{
  const stem=clip===video?'tutorial':'drive-'+clip.id
  const image=stem+(j?'-2':'')
  const file='Scenes/'+stem+'.blend'
  const preview='Previews/'+image+'.png'
  if(![file,preview].every(path=>existsSync(join(folder,path))))throw Error('Missing '+image)
  const number=clip===video?'Demo':String(clip.id+1).padStart(2,'0')+(clip.events.length>1?'AB'[j]:'')
  return {file,preview,number,name:clip===video?'Tutorial':clip.name,weather:conditions[routeFor(clip).weather],
    frame:1+t*25,description,image}
}))
const cards=shots.map(({file,preview,number,name,weather,frame,description})=>`
<article>
  <a href="${preview}"><img width="1280" height="720" src="${preview}" alt="${description}"></a>
  <h2><span>${number}</span>${name}</h2>
  <div><p>${weather} · Frame ${frame}</p><a href="${file}" download>Blend ↓</a></div>
</article>`).join('\n')
writeFileSync(join(folder,'Preview.html'),`<!doctype html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>DriveSafe · Eevee previews</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#f5f5f3;color:#161917;font-family:'Segoe UI',sans-serif}
main{margin:auto;max-width:1730px;padding:3vw}
header{display:flex;align-items:center;flex-wrap:wrap;gap:8px 20px;border-bottom:1px solid #ccc;padding-bottom:19px;margin-bottom:24px}
h1{font-size:clamp(22px,2.25vw,40px);letter-spacing:-.04em;margin:0}
small{font-size:.8em;color:#3a4d45}
header a{margin-left:auto;padding:10px 18px;background:#131816;color:#fff;border-radius:7px}
a{color:#056844;text-decoration:none;font-weight:600;font-size:14px}
a:hover{text-decoration:underline}
section{display:grid;grid-template-columns:repeat(4,1fr);gap:27px 20px}
img{display:block;width:100%;height:auto;border-radius:7px}
h2{font-size:clamp(17px,1.28vw,22px);line-height:1.3;margin:10px 0 5px;letter-spacing:-.025em}
span{color:#497064;margin-right:9px;font-size:.81em}
div{display:flex;align-items:baseline;justify-content:space-between;gap:6px}
p{margin:0;font-size:14px;color:#535b56}
footer{font-size:14px;line-height:1.5;margin:30px 0;color:#535b56}
@media(max-width:1120px){section{grid-template-columns:repeat(2,1fr)}}
@media(max-width:570px){section{grid-template-columns:1fr}header a{margin-left:0}main{padding:17px}}
</style></head><body><main><header><h1>DriveSafe · Eevee previews</h1>
<small>15 editable scenes &nbsp; / &nbsp; 25 fps &nbsp; / &nbsp; 1280 × 720</small>
<a href="DriveSafe-preview.mp4">▶ Watch the reel</a></header>
<section>${cards}</section>
<footer>Open a still for the full resolution. Each frame number marks the start of a hazard in Blender.
School road includes two hazards in the same file. The reel shows excerpts at half the frame rate.
<br>Original practice simulations. Independent of DVSA.</footer></main></body></html>`)
writeFileSync(join(folder,'reel.txt'),shots.flatMap(({image})=>Array.from({length:25},(_,i)=>
  "file 'Reel/"+image+"-"+String(i).padStart(3,'0')+".png'\nduration 0.08")).join('\n')+'\n')
