import React,{useEffect,useRef,useState} from 'react'
import {Flag,Play} from 'lucide-react'
import {video,pointsAt} from './scenarios'
import {routeFor} from './routes'
import media from './clips.json'
import './video.css'

export default function Video({clip=video,finish,review,demo=false}){
  const source=clip===video?'tutorial':'drive-'+clip.id
  const {wet,weather}=routeFor(clip)
  const player=useRef(null),blades=useRef(null),log=useRef([])
  const resume=useRef(0)
  const [taps,mark]=useState([])
  const [time,setTime]=useState(0)
  const [playing,setPlaying]=useState(false)
  const [waiting,wait]=useState(true)
  const [error,fail]=useState(false)
  const timed=Boolean(finish)

  function start(){
    const el=player.current
    el.play().catch(err=>{
      if(err.name==='AbortError')return
      if(err.name==='NotAllowedError'){
        setPlaying(false)
        wait(false)
        return
      }
      console.error('Video playback failed',err)
      fail(true)
    })
  }

  useEffect(()=>{
    const el=player.current
    el.src='clips/'+source+'.mp4?v='+media[source].hash
    if(timed||demo)start()
    return ()=>{
      el.pause()
      el.removeAttribute('src')
      el.load()
    }
  },[source,timed,demo])

  useEffect(()=>{
    const el=player.current
    let frame
    function update(){
      const t=el.currentTime
      if(!timed)setTime(Math.floor(t*10)/10)
      if(blades.current){
        const phase=t%(weather==='rain'?2.45:4.8)
        const angle=phase<1.26?88*Math.sin(phase*Math.PI/1.26)**2:0
        blades.current.style.setProperty('--sweep',angle+'deg')
      }
      if(!el.paused)frame=requestAnimationFrame(update)
    }
    function sync(){
      cancelAnimationFrame(frame)
      update()
    }
    const events=['playing','seeked','pause','ended']
    events.forEach(name=>el.addEventListener(name,sync))
    sync()
    return ()=>{
      cancelAnimationFrame(frame)
      events.forEach(name=>el.removeEventListener(name,sync))
    }
  },[weather,timed])

  function click(){
    const el=player.current
    if(error){
      fail(false)
      wait(true)
      resume.current=el.currentTime
      el.load()
      if(timed||demo)start()
    }else if(el.paused)start()
    else if(timed){
      if(el.seeking||el.ended||waiting)return
      log.current=[...log.current,el.currentTime]
      mark(log.current)
    }else el.pause()
  }
  function end(){
    if(finish)finish(log.current)
    else setTime(clip.duration)
  }
  const points=Math.max(...clip.events.map(([at,kind])=>pointsAt(at,kind,time)))
  const label=error?'Retry driving scene':waiting?'Loading driving scene':!playing?'Play driving scene':
    timed?'Mark developing hazard':'Pause driving scene'
  return <div className="scene">
    <button type="button" className="screen" disabled={waiting&&!error} onClick={click} aria-label={label}>
      <video ref={player} muted playsInline preload="auto"
        disablePictureInPicture disableRemotePlayback tabIndex={-1}
        onLoadedMetadata={()=>{if(resume.current)player.current.currentTime=resume.current}}
        onCanPlay={()=>wait(false)} onPlaying={()=>{wait(false);setPlaying(true)}}
        onPause={()=>setPlaying(false)} onWaiting={()=>wait(true)} onEnded={end}
        onError={()=>fail(true)}/>
      {wet&&<span className="wipers" aria-hidden="true" ref={blades}><i/><i/></span>}
      <span className="bonnet"/>
      {error?<span role="alert" className="loadScene">Couldn’t load this clip. Tap to retry.</span>:
        waiting?<span role="status" className="loadScene">Loading driving scene…</span>:
        !playing&&<span className="btn"><Play size={18}/>{time>=clip.duration?'Replay':'Play clip'}</span>}
      {(review||demo)&&points>0&&<b className="signal">{points} {points===1?'point':'points'} now</b>}
      {demo&&time<5&&<b className="signal">Watch the left pavement</b>}
    </button>
    <div className="strip">{(review?review.taps.filter(t=>t<=time):taps).map((t,i)=><Flag size={15} key={i} fill="currentColor"/>)}
    {!finish&&<small>{Math.floor(time)}s / {clip.duration}s</small>}</div>
    {!finish&&<input disabled={error} aria-label="Clip position" type="range" min="0" max={clip.duration} step=".1" value={Math.min(time,clip.duration)}
      onChange={e=>{player.current.currentTime=+e.target.value;setTime(+e.target.value)}}/>}
  </div>
}
