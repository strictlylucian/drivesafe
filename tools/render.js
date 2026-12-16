import {createDrive} from '../src/road/drive.js'
import {clips,video} from '../src/road/scenarios.js'

const scenes=[...clips,video]
const fps=25
const canvas=document.querySelector('canvas')
const menu=document.querySelector('select')
const button=document.querySelector('button')
const progress=document.querySelector('output')
scenes.forEach((clip,i)=>menu.add(new Option(clip===video?'Tutorial':clip.name,i)))

// Use a fixed simulation step, independent of GPU speed or wall-clock time.
// FFmpeg packages this Annex B stream without a second lossy encode.
async function render(clip){
  const drive=await createDrive(canvas,clip,1280)
  const packets=[]
  let failure
  const encoder=new VideoEncoder({
    output:chunk=>{
      const packet=new Uint8Array(chunk.byteLength)
      chunk.copyTo(packet)
      packets.push(packet)
    },
    error:error=>{failure=error}
  })
  try{
    encoder.configure({codec:'avc1.640028',width:1280,height:720,framerate:fps,bitrate:2600000,
      avc:{format:'annexb'},latencyMode:'realtime'})
    const count=clip.duration*fps
    for(let i=0;i<count;i++){
      if(failure)throw failure
      drive.draw(i/fps)
      const frame=new VideoFrame(canvas,{timestamp:i*1e6/fps,duration:1e6/fps})
      try{encoder.encode(frame,{keyFrame:i%(fps*2)===0})}
      finally{frame.close()}
      if(i%fps===0)progress.value=Math.floor(i/fps)+' / '+clip.duration+' seconds'
      if(encoder.encodeQueueSize>6)await new Promise(resolve=>setTimeout(resolve,2))
    }
    await encoder.flush()
    if(packets.length!==count)throw Error('Incomplete render')
    return new Blob(packets,{type:'application/octet-stream'})
  }finally{
    if(encoder.state!=='closed')encoder.close()
    drive.dispose()
  }
}

button.onclick=async()=>{
  const clip=scenes[Number(menu.value)]
  button.disabled=menu.disabled=true
  progress.value='Loading scene…'
  try{
    const data=await render(clip)
    const link=document.createElement('a')
    link.href=URL.createObjectURL(data)
    link.download=(clip===video?'tutorial':'drive-'+clip.id)+'.h264'
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),5000)
    progress.value='Rendered '+link.download
  }catch(error){
    progress.value='Render failed. '+error.message
    throw error
  }finally{button.disabled=menu.disabled=false}
}
