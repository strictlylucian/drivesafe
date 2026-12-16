import React,{useEffect,useRef,useState} from 'react'

export function Clock({seconds,onEnd}){
  const [left,set]=useState(seconds)
  const callback=useRef(onEnd)
  callback.current=onEnd
  useEffect(()=>{
    const deadline=Date.now()+seconds*1000
    const timer=setInterval(()=>{
      const remaining=Math.max(0,Math.ceil((deadline-Date.now())/1000))
      set(remaining)
      if(!remaining){clearInterval(timer);callback.current()}
    },250)
    return ()=>clearInterval(timer)
  },[seconds])
  return React.createElement('b',{role:'timer'},Math.floor(left/60)+':'+String(left%60).padStart(2,'0'))
}

export function useExamGuard(active,requestExit){
  useEffect(()=>{
    if(!active)return
    function warn(e){e.preventDefault();e.returnValue=true}
    function navigate(e){
      const link=e.target.closest('header a[href^="#"]')
      if(!link||e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
      if(requestExit){
        e.preventDefault()
        requestExit(link.getAttribute('href'))
      }else if(!confirm('Leave this attempt? Unfinished answers will be lost.'))e.preventDefault()
    }
    window.addEventListener('beforeunload',warn)
    document.addEventListener('click',navigate)
    return ()=>{window.removeEventListener('beforeunload',warn);document.removeEventListener('click',navigate)}
  },[active,requestExit])
}
