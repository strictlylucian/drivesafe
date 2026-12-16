import React,{useEffect,useRef,useState} from 'react'
import {Flag,Play} from 'lucide-react'
import {video,pointsAt} from './scenarios'
import {createDrive} from './drive'
import './video.css'

export default function Video({clip=video,finish,review,demo=false}){
  const canvas=useRef(null),elapsed=useRef(0),log=useRef([])
  const [playing,play]=useState(Boolean(finish)||demo),[taps,mark]=useState([])
  const [time,setTime]=useState(0)
  const complete=useRef(finish)
  complete.current=finish
  useEffect(()=>{
    const drive=createDrive(canvas.current,clip)
    let last,frame
    function tick(now){
      if(last!==undefined)elapsed.current+=Math.min((now-last)/1000,.15)
      last=now
      const t=elapsed.current
      drive.draw(t)
      if(!complete.current)setTime(Math.floor(t*10)/10)
      if(t<clip.duration)frame=requestAnimationFrame(tick)
      else if(complete.current)complete.current(log.current)
      else play(false)
    }
    drive.draw(elapsed.current)
    if(playing)frame=requestAnimationFrame(tick)
    return ()=>{cancelAnimationFrame(frame);drive.dispose()}
  },[clip,playing])
  function click(){
    if(finish){
      log.current=[...log.current,elapsed.current]
      mark(log.current)
    }else{
      if(elapsed.current>=clip.duration)elapsed.current=0
      play(!playing)
    }
  }
  const points=Math.max(...clip.events.map(([at,kind])=>pointsAt(at,kind,time)))
  return <div className="scene">
    <button className="screen" onClick={click} aria-label={finish?'Mark developing hazard':playing?'Pause driving scene':'Play driving scene'}>
      <canvas ref={canvas}/>
      <span className="bonnet"/>
      {!playing&&<span className="btn"><Play size={18}/>{time>=clip.duration?'Replay':'Play clip'}</span>}
      {(review||demo)&&points>0&&<b className="signal">{points} {points===1?'point':'points'} now</b>}
      {demo&&time<5&&<b className="signal">Watch the left pavement</b>}
    </button>
    <div className="strip">{(review?review.taps.filter(t=>t<=time):taps).map((t,i)=><Flag size={15} key={i} fill="currentColor"/>)}
    {!finish&&<small>{Math.floor(time)}s / {clip.duration}s</small>}</div>
    {!finish&&<input aria-label="Clip position" type="range" min="0" max={clip.duration} step=".1" value={Math.min(time,clip.duration)}
      onChange={e=>{elapsed.current=+e.target.value;setTime(elapsed.current);if(!playing)play(true)}}/>}
  </div>
}
